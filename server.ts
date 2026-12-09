import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import nodemailer from 'nodemailer';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';

const DEFAULT_RECIPIENTS = [
  'avitaasrecyclinghub@gmail.com',
  'pkumar.75036@gmail.com',
];

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// In-memory rate limiter (10 notification requests per 15 min per IP)
const rateBuckets = new Map<string, { count: number; resetAt: number }>();
const RATE_LIMIT_MAX = 10;
const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const entry = rateBuckets.get(ip);
  if (!entry || entry.resetAt <= now) {
    rateBuckets.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return false;
  }
  if (entry.count >= RATE_LIMIT_MAX) {
    return true;
  }
  entry.count += 1;
  return false;
}

function cleanHeaderValue(value: unknown, maxLen = 180): string {
  if (typeof value !== 'string') return '';
  return value.replace(/[\r\n\t]+/g, ' ').trim().slice(0, maxLen);
}

function cleanTextValue(value: unknown, maxLen = 1500): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getAllowedRecipients(): string[] {
  const raw = process.env.ENQUIRY_NOTIFY_EMAILS;
  if (!raw || !raw.trim()) {
    return DEFAULT_RECIPIENTS;
  }
  const parsed = raw
    .split(',')
    .map((e) => e.trim())
    .filter((e) => EMAIL_REGEX.test(e));
  return parsed.length > 0 ? parsed : DEFAULT_RECIPIENTS;
}

function createMailTransporter() {
  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASS?.trim();
  if (!user || !pass) {
    return null;
  }
  const host = process.env.SMTP_HOST?.trim() || 'smtp.gmail.com';
  const port = Number(process.env.SMTP_PORT || 465);
  return nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
  });
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '32kb' }));

  app.post('/api/enquiries/notify', async (req: Request, res: Response) => {
    const clientIp =
      (typeof req.headers['x-forwarded-for'] === 'string'
        ? req.headers['x-forwarded-for'].split(',')[0].trim()
        : req.ip) || 'unknown';

    if (isRateLimited(clientIp)) {
      res.status(429).json({ ok: false, error: 'Too many requests. Please try again later.' });
      return;
    }

    const body = req.body && typeof req.body === 'object' ? (req.body as Record<string, unknown>) : null;
    if (!body) {
      res.status(400).json({ ok: false, error: 'Invalid request payload.' });
      return;
    }

    const enquiryType = cleanHeaderValue(body.enquiryType, 40) || 'sell_waste';
    const allowedTypes = ['sell_waste', 'contact', 'career', 'supplier_offer'];
    if (!allowedTypes.includes(enquiryType)) {
      res.status(400).json({ ok: false, error: 'Invalid enquiry type.' });
      return;
    }

    const referenceId = cleanHeaderValue(body.referenceId, 80) || 'N/A';
    const companyName = cleanHeaderValue(body.companyName, 200) || 'Not specified';
    const contactName = cleanHeaderValue(body.contactName, 120);
    const submitterEmail = cleanHeaderValue(body.email, 200);
    const phone = cleanHeaderValue(body.phone, 30);
    const state = cleanHeaderValue(body.state, 80);
    const city = cleanHeaderValue(body.city, 80);
    const category = cleanHeaderValue(body.category, 120);
    const estimatedQuantity = cleanHeaderValue(body.estimatedQuantity, 50);
    const unit = cleanHeaderValue(body.unit, 25);
    const message = cleanTextValue(body.message, 1800);

    if (contactName.length < 2 || !EMAIL_REGEX.test(submitterEmail) || phone.length < 8 || message.length < 3) {
      res.status(400).json({ ok: false, error: 'Missing or invalid required contact fields.' });
      return;
    }

    const transporter = createMailTransporter();
    const recipients = getAllowedRecipients();

    if (!transporter) {
      res.status(200).json({
        ok: true,
        emailSent: false,
        reason: 'smtp_not_configured',
      });
      return;
    }

    const typeLabelMap: Record<string, string> = {
      sell_waste: 'Sell Material Enquiry',
      supplier_offer: 'Supplier Portal Material Offer',
      contact: 'Website Contact Enquiry',
      career: 'Career Application',
    };
    const typeLabel = typeLabelMap[enquiryType] || 'Website Enquiry';

    const subject = `[AVITAAS] ${typeLabel}${category ? ` - ${category}` : ''} (${referenceId})`;

    const rows: [string, string][] = [
      ['Reference ID', referenceId],
      ['Enquiry Type', typeLabel],
      ['Company / Organization', companyName],
      ['Contact Person', contactName],
      ['Email', submitterEmail],
      ['Phone / Mobile', phone],
      ...(city || state ? ([['Location', [city, state].filter(Boolean).join(', ')]] as [string, string][]) : []),
      ...(category ? ([['Material Category', category]] as [string, string][]) : []),
      ...(estimatedQuantity
        ? ([['Approx. Quantity', `${estimatedQuantity}${unit ? ` ${unit}` : ''}`]] as [string, string][])
        : []),
    ];

    const plainText = [
      `AVITAAS RECYCLING HUB PRIVATE LIMITED — ${typeLabel}`,
      '------------------------------------------------------------',
      ...rows.map(([k, v]) => `${k}: ${v}`),
      '',
      'Details / Message:',
      message,
      '',
      'Submitted via AVITAAS Website / Supplier Portal.',
    ].join('\n');

    const htmlRows = rows
      .map(
        ([k, v]) =>
          `<tr><td style="padding:8px 12px;border-bottom:1px solid #e2e8f0;font-weight:600;color:#334155;width:180px;">${escapeHtml(k)}</td><td style="padding:8px 12px;border-bottom:1px solid #e2e8f0;color:#0f172a;">${escapeHtml(v)}</td></tr>`
      )
      .join('');

    const htmlBody = `
      <div style="font-family:Arial,sans-serif;max-width:640px;margin:0 auto;border:1px solid #cbd5e1;border-radius:8px;overflow:hidden;">
        <div style="background:#064e3b;color:#ffffff;padding:18px 22px;">
          <h2 style="margin:0;font-size:18px;">AVITAAS Recycling Hub — ${escapeHtml(typeLabel)}</h2>
          <p style="margin:4px 0 0;font-size:12px;color:#a7f3d0;">Reference: ${escapeHtml(referenceId)}</p>
        </div>
        <div style="padding:18px 22px;background:#ffffff;">
          <table style="width:100%;border-collapse:collapse;font-size:13px;">${htmlRows}</table>
          <div style="margin-top:16px;padding:12px 14px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:6px;">
            <p style="margin:0 0 6px;font-size:12px;font-weight:700;color:#334155;">Material Details / Message</p>
            <p style="margin:0;font-size:13px;color:#0f172a;white-space:pre-line;">${escapeHtml(message)}</p>
          </div>
        </div>
      </div>
    `;

    try {
      const fromAddress = process.env.SMTP_USER?.trim() || recipients[0];
      await transporter.sendMail({
        from: `"AVITAAS Recycling Hub" <${fromAddress}>`,
        to: recipients.join(', '),
        replyTo: submitterEmail,
        subject,
        text: plainText,
        html: htmlBody,
      });

      res.status(200).json({ ok: true, emailSent: true });
    } catch (err) {
      console.error('Failed to send enquiry email notification:', err instanceof Error ? err.message : 'SMTP error');
      res.status(200).json({
        ok: true,
        emailSent: false,
        reason: 'smtp_delivery_failed',
      });
    }
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req: Request, res: Response) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`AVITAAS server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
