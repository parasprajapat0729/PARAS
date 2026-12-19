import type { IncomingMessage, ServerResponse } from 'http';
import nodemailer from 'nodemailer';

const DEFAULT_RECIPIENTS = ['info@avitaasrecycling.com'];
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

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

function getSmtpFromAddress(recipients: string[]): string {
  const explicitFrom = process.env.SMTP_FROM?.trim();
  if (explicitFrom && EMAIL_REGEX.test(explicitFrom)) {
    return explicitFrom;
  }
  const smtpUser = process.env.SMTP_USER?.trim();
  if (smtpUser && EMAIL_REGEX.test(smtpUser)) {
    return smtpUser;
  }
  return recipients[0] || DEFAULT_RECIPIENTS[0];
}

interface ServerlessReq extends IncomingMessage {
  body?: unknown;
}

interface ServerlessRes extends ServerResponse {
  status?: (code: number) => ServerlessRes;
  json?: (data: unknown) => void;
}

function sendJson(res: ServerlessRes, statusCode: number, data: unknown) {
  if (typeof res.status === 'function' && typeof res.json === 'function') {
    res.status(statusCode);
    res.json(data);
    return;
  }
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify(data));
}

async function readJsonBody(req: ServerlessReq): Promise<Record<string, unknown> | null> {
  if (req.body && typeof req.body === 'object') {
    return req.body as Record<string, unknown>;
  }
  if (typeof req.body === 'string') {
    try {
      const parsed = JSON.parse(req.body);
      return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : null;
    } catch {
      return null;
    }
  }
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    size += buf.length;
    if (size > 32 * 1024) {
      return null;
    }
    chunks.push(buf);
  }
  if (chunks.length === 0) return null;
  try {
    const parsed = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

export default async function handler(req: ServerlessReq, res: ServerlessRes) {
  if (req.method !== 'POST') {
    sendJson(res, 405, { ok: false, error: 'Method not allowed.' });
    return;
  }

  const forwarded = req.headers['x-forwarded-for'];
  const clientIp =
    (typeof forwarded === 'string'
      ? forwarded.split(',')[0].trim()
      : Array.isArray(forwarded)
      ? forwarded[0]
      : req.socket?.remoteAddress) || 'unknown';

  if (isRateLimited(clientIp)) {
    sendJson(res, 429, { ok: false, error: 'Too many requests. Please try again later.' });
    return;
  }

  const body = await readJsonBody(req);
  if (!body) {
    sendJson(res, 400, { ok: false, error: 'Invalid request payload.' });
    return;
  }

  const enquiryType = cleanHeaderValue(body.enquiryType, 40) || 'sell_waste';
  const allowedTypes = ['sell_waste', 'contact', 'career', 'supplier_offer'];
  if (!allowedTypes.includes(enquiryType)) {
    sendJson(res, 400, { ok: false, error: 'Invalid enquiry type.' });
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
    sendJson(res, 400, { ok: false, error: 'Missing or invalid required contact fields.' });
    return;
  }

  const recipients = getAllowedRecipients();
  const smtpUser = process.env.SMTP_USER?.trim();
  const smtpPass = process.env.SMTP_PASS?.trim();
  const resendKey = process.env.RESEND_API_KEY?.trim();
  const hasSmtp = Boolean(smtpUser && smtpPass);
  const hasResend = Boolean(resendKey && resendKey !== 'MY_RESEND_API_KEY');

  if (!hasSmtp && !hasResend) {
    sendJson(res, 200, { ok: true, emailSent: false, reason: 'email_not_configured' });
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

  if (hasSmtp && smtpUser && smtpPass) {
    try {
      const host = process.env.SMTP_HOST?.trim() || 'smtp.gmail.com';
      const port = Number(process.env.SMTP_PORT || 465);
      const transporter = nodemailer.createTransport({
        host,
        port,
        secure: port === 465,
        requireTLS: port === 587,
        connectionTimeout: 8000,
        greetingTimeout: 8000,
        socketTimeout: 10000,
        auth: { user: smtpUser, pass: smtpPass },
      });
      const fromAddress = getSmtpFromAddress(recipients);
      await transporter.sendMail({
        from: `"AVITAAS Recycling Hub" <${fromAddress}>`,
        to: recipients.join(', '),
        replyTo: submitterEmail,
        subject,
        text: plainText,
        html: htmlBody,
      });
      sendJson(res, 200, { ok: true, emailSent: true });
      return;
    } catch (err) {
      console.error('Vercel SMTP send failed:', err instanceof Error ? err.message : 'SMTP error');
    }
  }

  if (hasResend && resendKey) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
      const configuredFrom = process.env.RESEND_FROM?.trim() || process.env.SMTP_FROM?.trim();
      const fromAddress =
        configuredFrom && EMAIL_REGEX.test(configuredFrom)
          ? `AVITAAS Recycling Hub <${configuredFrom}>`
          : 'AVITAAS Recycling Hub <onboarding@resend.dev>';
      const resp = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendKey}`,
          'Content-Type': 'application/json',
        },
        signal: controller.signal,
        body: JSON.stringify({
          from: fromAddress,
          to: recipients,
          reply_to: submitterEmail,
          subject,
          text: plainText,
          html: htmlBody,
        }),
      });
      if (resp.ok) {
        sendJson(res, 200, { ok: true, emailSent: true });
        return;
      }
    } catch (err) {
      console.error('Vercel Resend send failed:', err instanceof Error ? err.message : 'Resend error');
    } finally {
      clearTimeout(timer);
    }
  }

  sendJson(res, 200, { ok: true, emailSent: false, reason: 'delivery_failed' });
}
