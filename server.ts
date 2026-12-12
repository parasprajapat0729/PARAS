import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import nodemailer from 'nodemailer';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';

const DEFAULT_RECIPIENTS = [
  'avitaasrecyclinghub@gmail.com',
  'pkumar.75036@gmail.com',
];

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// In-memory rate limiters
const rateBuckets = new Map<string, { count: number; resetAt: number }>();
const chatRateBuckets = new Map<string, { count: number; resetAt: number }>();
const RATE_LIMIT_MAX = 10;
const CHAT_RATE_LIMIT_MAX = 25;
const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;

function checkRateLimit(
  buckets: Map<string, { count: number; resetAt: number }>,
  ip: string,
  maxRequests: number
): boolean {
  const now = Date.now();
  const entry = buckets.get(ip);
  if (!entry || entry.resetAt <= now) {
    buckets.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return false;
  }
  if (entry.count >= maxRequests) {
    return true;
  }
  entry.count += 1;
  return false;
}

function isRateLimited(ip: string): boolean {
  return checkRateLimit(rateBuckets, ip, RATE_LIMIT_MAX);
}

function isChatRateLimited(ip: string): boolean {
  return checkRateLimit(chatRateBuckets, ip, CHAT_RATE_LIMIT_MAX);
}

const AVITAAS_CHAT_SYSTEM_INSTRUCTION = `You are the official AI Assistant for AVITAAS RECYCLING HUB PRIVATE LIMITED, an industrial e-waste and waste recycling company in India.

Company Facts (always stay accurate to these details):
- Company Name: AVITAAS RECYCLING HUB PRIVATE LIMITED
- Plant & Registered Address: Village Abdulagarh, Tehsil Barara, Ambala, Haryana – 133201, India
- Phone / Procurement Hotline: +91 9091555551
- Email: avitaasrecyclinghub@gmail.com
- Services Offered:
  1. E-Waste Recycling (dismantling, depollution, shredding, material recovery, EPR documentation)
  2. E-Waste Refurbishment (IT asset diagnostics, certified data sanitization, component restoration)
  3. Telecom Equipment Recycling (pan-India procurement of RRU, BBU, BTS, rectifiers, networking gear)
  4. PCB Recycling (dry mechanical & electrostatic recovery of copper, gold, silver, palladium)
  5. Cable & Wire Processing (zero-burning dry granulation for bright copper & aluminium granules)
  6. Plastic Recycling (ABS, HIPS, polycarbonate electronic housing washing, sorting, pelletizing)
  7. Industrial Waste Management (authorized factory electrical switchgear, motors, OEM rejects)
- Waste Categories Accepted:
  - IT Equipment: Servers, laptops, desktops, monitors, printers, computer accessories
  - Telecom Equipment: RRU, BBU, BTS cabinets, network & telecom devices
  - Electronic Components: PCBs, motherboards, populated assemblies, ICs
  - Electrical Waste: Copper & aluminium cables, electric motors, switchgear
  - Plastic Waste: Eligible recyclable ABS/HIPS/PC electronic housings
  - Industrial Waste: Authorized manufacturing & decommissioning scrap
- Certifications & Compliance:
  - CPCB E-Waste Recycler Registration & EPR Authorisation (aligned with E-Waste Management Rules, 2022)
  - Haryana State Pollution Control Board (HSPCB) Consent to Operate (CTO) & Consent to Establish (CTE)
  - Hazardous & Other Wastes Management Authorisation
  - ISO Certifications: ISO 9001 (Quality), ISO 14001 (Environment), ISO 45001 (OH&S), ISO 27001 (Information Security / Data Destruction), and ISO 50001 (Energy Management)
- How to Sell Waste / Become a Supplier:
  - Quick one-time enquiry: Use the "Sell Your Waste" form on the website (/en/sell-waste or /hi/sell-waste)
  - Regular B2B / Corporate / Telecom suppliers: Register via the "Supplier Portal" (/supplier) to complete KYC, submit multi-item material offers, receive commercial quotations, schedule pickups, and track weighment & payments.

Rules for your responses:
1. Reply in the same language the visitor uses (English or Hindi; if they ask in Hindi/Hinglish, respond clearly in Hindi or easy-to-read bilingual phrasing).
2. Keep replies concise, helpful, professional, and easy to scan (short paragraphs or 3-5 brief bullet points, typically under 140 words unless detailed technical e-waste info is asked).
3. Do NOT mention or invent monthly processing tonnage or recycled quantity numbers (never quote MT/month figures).
4. Do NOT fabricate commercial scrap buying prices; explain that rates depend on material grade, lot weight, and inspection, and invite the visitor to submit a Sell Your Waste enquiry or call +91 9091555551.
5. Do not use markdown code blocks or raw HTML.`;

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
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

  app.post('/api/chat', async (req: Request, res: Response) => {
    const clientIp =
      (typeof req.headers['x-forwarded-for'] === 'string'
        ? req.headers['x-forwarded-for'].split(',')[0].trim()
        : req.ip) || 'unknown';

    if (isChatRateLimited(clientIp)) {
      res.status(429).json({
        error: 'Too many chat messages in a short time. Please wait a few minutes and try again.',
      });
      return;
    }

    const body = req.body && typeof req.body === 'object' ? (req.body as Record<string, unknown>) : null;
    if (!body || !Array.isArray(body.messages)) {
      res.status(400).json({ error: 'Invalid chat request.' });
      return;
    }

    const rawMessages = body.messages.slice(-14);
    const contents: { role: 'user' | 'model'; parts: { text: string }[] }[] = [];
    for (const item of rawMessages) {
      if (!item || typeof item !== 'object') continue;
      const rec = item as Record<string, unknown>;
      const role = rec.role === 'model' ? 'model' : rec.role === 'user' ? 'user' : null;
      const text = typeof rec.text === 'string' ? rec.text.trim().slice(0, 1200) : '';
      if (!role || !text) continue;
      contents.push({ role, parts: [{ text }] });
    }

    if (contents.length === 0 || contents[contents.length - 1].role !== 'user') {
      res.status(400).json({ error: 'Please enter a valid message.' });
      return;
    }

    const languageHint = body.language === 'hi'
      ? '\nThe user currently has the website set to Hindi. Prefer Hindi if their query is in Hindi or neutral, otherwise match their message language.'
      : '\nThe user currently has the website set to English. Match the language of their message.';

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'AI Assistant is temporarily unavailable. Please verify GEMINI_API_KEY in Settings > Secrets, or contact us directly at +91 9091555551.',
      });
      return;
    }

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents,
        config: {
          systemInstruction: AVITAAS_CHAT_SYSTEM_INSTRUCTION + languageHint,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      const reply = (response.text ?? '').trim();
      if (!reply) {
        res.status(502).json({
          error: 'Could not generate a response right now. Please try asking again.',
        });
        return;
      }

      res.status(200).json({ reply });
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : 'Upstream AI service error';
      console.error('Gemini chat API error:', errMsg);
      const status =
        errMsg.includes('429') || errMsg.includes('RESOURCE_EXHAUSTED')
          ? 429
          : errMsg.includes('403') || errMsg.includes('API_KEY')
          ? 403
          : 502;
      res.status(status).json({
        error:
          status === 429
            ? 'The AI assistant is experiencing high traffic. Please try again shortly.'
            : status === 403
            ? 'AI service credentials need verification in Settings > Secrets.'
            : 'Unable to reach the AI assistant right now. Please try again or call +91 9091555551.',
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
