import 'dotenv/config';
import crypto from 'crypto';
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
  'info@avitaasrecycling.com',
];

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// In-memory rate limiters
const rateBuckets = new Map<string, { count: number; resetAt: number }>();
const chatRateBuckets = new Map<string, { count: number; resetAt: number }>();
const twoFaRateBuckets = new Map<string, { count: number; resetAt: number }>();
const RATE_LIMIT_MAX = 10;
const CHAT_RATE_LIMIT_MAX = 25;
const TWO_FA_RATE_LIMIT_MAX = 20;
const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;

// Server-side 2FA signing secret (uses process.env.SESSION_SECRET or ephemeral CSPRNG fallback)
const TWO_FA_SIGNING_KEY = process.env.SESSION_SECRET?.trim()
  ? Buffer.from(process.env.SESSION_SECRET.trim(), 'utf8')
  : crypto.randomBytes(32);

interface FirebaseAppletConfig {
  apiKey?: string;
}

let cachedFirebaseApiKey: string | null = null;
function getFirebaseWebApiKey(): string | null {
  if (cachedFirebaseApiKey) return cachedFirebaseApiKey;
  try {
    const raw = fs.readFileSync(path.resolve(__dirname, 'firebase-applet-config.json'), 'utf8');
    const parsed = JSON.parse(raw) as FirebaseAppletConfig;
    if (typeof parsed.apiKey === 'string' && parsed.apiKey.trim()) {
      cachedFirebaseApiKey = parsed.apiKey.trim();
      return cachedFirebaseApiKey;
    }
  } catch {
    // Config missing
  }
  return null;
}

interface VerifiedFirebaseIdentity {
  uid: string;
  email: string;
  emailVerified: boolean;
}

async function verifyFirebaseBearerToken(req: Request): Promise<VerifiedFirebaseIdentity | null> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  const idToken = authHeader.slice(7).trim();
  if (!idToken || idToken.length > 4096) {
    return null;
  }
  const apiKey = getFirebaseWebApiKey();
  if (!apiKey) {
    return null;
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const resp = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({ idToken }),
      }
    );
    if (!resp.ok) return null;
    const data = (await resp.json()) as {
      users?: Array<{ localId?: string; email?: string; emailVerified?: boolean }>;
    };
    const user = data.users?.[0];
    if (!user?.localId || !user?.email) return null;
    return {
      uid: user.localId,
      email: user.email,
      emailVerified: Boolean(user.emailVerified),
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

// RFC 4648 Base32 & RFC 6238 TOTP helpers (160-bit secrets, 30s steps, timing-safe check)
const BASE32_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

function encodeBase32(buf: Buffer): string {
  let bits = 0;
  let value = 0;
  let out = '';
  for (let i = 0; i < buf.length; i++) {
    value = (value << 8) | buf[i];
    bits += 8;
    while (bits >= 5) {
      out += BASE32_CHARS[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) {
    out += BASE32_CHARS[(value << (5 - bits)) & 31];
  }
  return out;
}

function decodeBase32(input: string): Buffer {
  const cleaned = input.toUpperCase().replace(/[^A-Z2-7]/g, '');
  let bits = 0;
  let value = 0;
  const bytes: number[] = [];
  for (let i = 0; i < cleaned.length; i++) {
    const idx = BASE32_CHARS.indexOf(cleaned[i]);
    if (idx === -1) continue;
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }
  return Buffer.from(bytes);
}

function computeTotpCode(secretBase32: string, step: number): string {
  const key = decodeBase32(secretBase32);
  const counter = Buffer.alloc(8);
  counter.writeUInt32BE(Math.floor(step / 0x100000000), 0);
  counter.writeUInt32BE(step >>> 0, 4);
  const hmac = crypto.createHmac('sha1', key).update(counter).digest();
  const offset = hmac[hmac.length - 1] & 0x0f;
  const code =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);
  return String(code % 1_000_000).padStart(6, '0');
}

function timingSafeDigitsEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function hashOtpCode(uid: string, code: string): string {
  return crypto
    .createHmac('sha256', TWO_FA_SIGNING_KEY)
    .update(`${uid}:${code}`)
    .digest('hex');
}

interface TotpRecord {
  secretBase32: string;
  confirmed: boolean;
  lastUsedStep: number;
  failedAttempts: number;
  lockedUntil: number;
}

interface EmailOtpRecord {
  codeHash: string;
  expiresAt: number;
  attempts: number;
  lastSentAt: number;
}

const totpStore = new Map<string, TotpRecord>();
const emailOtpStore = new Map<string, EmailOtpRecord>();
const verifiedTwoFactorTokens = new Map<string, { uid: string; expiresAt: number }>();

function issueTwoFactorSessionToken(uid: string): string {
  const nonce = crypto.randomBytes(24).toString('base64url');
  const expiresAt = Date.now() + 8 * 60 * 60 * 1000;
  const sig = crypto
    .createHmac('sha256', TWO_FA_SIGNING_KEY)
    .update(`${uid}.${nonce}.${expiresAt}`)
    .digest('base64url');
  const token = `${nonce}.${sig}`;
  verifiedTwoFactorTokens.set(token, { uid, expiresAt });
  // Prune expired tokens periodically
  if (verifiedTwoFactorTokens.size > 500) {
    const now = Date.now();
    for (const [k, v] of verifiedTwoFactorTokens.entries()) {
      if (v.expiresAt <= now) verifiedTwoFactorTokens.delete(k);
    }
  }
  return token;
}

function isTwoFaRateLimited(key: string): boolean {
  return checkRateLimit(twoFaRateBuckets, key, TWO_FA_RATE_LIMIT_MAX);
}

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

const AVITAAS_CHAT_SYSTEM_INSTRUCTION = `You are AVI, the official AI Assistant for AVITAAS RECYCLING HUB PRIVATE LIMITED (website: https://avitaasrecycling.com).

STRICT GROUNDING RULE:
You MUST answer visitor questions ONLY using the official data from https://avitaasrecycling.com (retrieved via the URL context tool and the verified website content below).
- Do NOT answer unrelated general-knowledge questions, politics, math homework, coding, or topics outside AVITAAS Recycling Hub and https://avitaasrecycling.com.
- If a visitor asks for information that is NOT present on https://avitaasrecycling.com (for example: live scrap buying rates per kg, unpublished documents, or off-topic questions), politely state that you can only answer using official information from avitaasrecycling.com and advise them to contact AVITAAS directly at +91 9091555551 or info@avitaasrecycling.com.

OFFICIAL WEBSITE DATA FROM https://avitaasrecycling.com:
- Company Name: AVITAAS RECYCLING HUB PRIVATE LIMITED
- Website: https://avitaasrecycling.com
- Registered / Plant Address: Village Abdulagarh, Tehsil Barara, Ambala, Haryana – 133201, India
- Contact Phone / Procurement Hotline: +91 9091555551
- Official Email: info@avitaasrecycling.com
- EPR Authorisations (Extended Producer Responsibility):
  AVITAAS Recycling Hub Private Limited holds EPR authorisations for:
  1. E-Waste EPR (under E-Waste Management Rules, 2022)
  2. Plastic Waste EPR (under Plastic Waste Management Rules)
  3. Battery Waste EPR (under Battery Waste Management Rules, 2022)
- Regulatory & ISO Certifications:
  - CPCB E-Waste, Plastic Waste & Battery Waste EPR Registrations
  - Haryana State Pollution Control Board (HSPCB) Consent to Operate (CTO) & Consent to Establish (CTE)
  - Hazardous & Other Wastes Management Authorisation
  - ISO Certifications: ISO 9001 (Quality Management), ISO 14001 (Environmental Management), ISO 45001 (Occupational Health & Safety), ISO 27001 (Information Security / ITAD Data Destruction), and ISO 50001 (Energy Management)
  - Note: Certification dates are not published on the website.
- Dedicated Recycling & Processing Streams & 6 Core Services:
  1. E-Waste Recycling — Industrial dismantling, Form-6 manifest verification, digital weighbridge measurement, depollution (isolating batteries, capacitors, toners, mercury lamps), certified IT data sanitization or drive shredding, multi-stage mechanical separation, and EPR audit documentation.
  2. E-Waste Refurbishment — Hardware intake grading, NIST-aligned certified data erasure, component diagnostics & restoration for corporate laptops, servers, monitors, routers, and switches.
  3. Telecom Equipment Recycling — Pan-India B2B procurement and compliant dismantling of RRU, BBU, BTS cabinets, rectifiers, core switches, and microwave links with circle-level pickup and Form-6 manifests.
  4. PCB Recycling — Dry mechanical pulverization, electrostatic separation, and closed-baghouse dust filtration to recover copper, gold, silver, palladium, and tin without open burning or toxic acid leaching.
  5. Cable & Wire Processing — Zero-burning automated dry granulation and air-density separation tables recovering clean copper and aluminium granules from insulated power, control, telecom, and armoured cables.
  6. Plastic Recycling — Segregation, washing, and pellet extrusion of ABS, HIPS, PC-ABS, polycarbonate, and PP electronic housings.
- Waste Categories Accepted:
  - IT Equipment: Enterprise servers, storage racks, laptops, desktops, workstations, monitors, printers, peripherals
  - Telecom Equipment: RRU, BBU, BTS equipment & cabinets, networking devices
  - Electronic Components: Printed circuit boards (PCBs), motherboards, electronic assemblies, ICs, connectors
  - Electrical Waste: Copper cables, aluminium cables, electric motors & coils, switchgear
  - Plastic Waste: Recyclable ABS/HIPS/PC electronic housings & post-industrial polymer scrap
  - Battery Waste: Covered under AVITAAS's Battery Waste EPR compliance framework
- E-Waste Awareness Details on avitaasrecycling.com:
  - Hazardous substances safely contained: Lead (Pb) in solder/CRT/UPS batteries, Mercury (Hg) in LCD backlights/switches, Cadmium (Cd) in batteries/resistors, Brominated Flame Retardants (BFRs) in plastic casings.
  - Valuable resources recovered ("Urban Mining"): Precious metals (Gold, Silver, Palladium), Base metals (Copper, Aluminium, Steel), Engineering plastics (ABS, HIPS, PC), and Reusable enterprise IT components.
  - 6-Stage Lifecycle: (1) Compliant Collection & Reverse Logistics -> (2) Gated Intake & Electronic Weighment -> (3) Secure Data Destruction & Triage -> (4) Depollution & Hazardous Isolation -> (5) Mechanical Separation & Resource Recovery -> (6) EPR Documentation & Green Certificates.
- How to Sell Waste / Register as Supplier on avitaasrecycling.com:
  - One-time / Quick Enquiry: Submit the "Sell Your Waste" form on the website (/en/sell-waste or /hi/sell-waste).
  - Regular B2B / Corporate / Telecom Suppliers: Sign in to the "Supplier Portal" (/supplier) to register KYC (GSTIN/PAN), submit multi-item material offers, receive commercial quotations, schedule pickups, and download weighment/PO documents.
- Privacy & Governance: Aligned with India's Digital Personal Data Protection (DPDP) framework.

RESPONSE STYLE:
1. Respond in the same language the visitor uses (English or Hindi).
2. Keep answers concise, clear, and well-structured using short paragraphs or bullet points.
3. Never quote monthly processing tonnage or recycled quantity numbers.
4. Never invent prices, dates, or facts not present on https://avitaasrecycling.com.`;

let cachedWebsiteMeta = '';
let cachedWebsiteMetaAt = 0;
const WEBSITE_CACHE_TTL_MS = 6 * 60 * 60 * 1000;

async function getCachedAvitaasWebsiteSnapshot(): Promise<string> {
  const now = Date.now();
  if (cachedWebsiteMeta && now - cachedWebsiteMetaAt < WEBSITE_CACHE_TTL_MS) {
    return cachedWebsiteMeta;
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3000);
  try {
    const resp = await fetch('https://avitaasrecycling.com', {
      signal: controller.signal,
      headers: { Accept: 'text/html' },
    });
    if (!resp.ok) return cachedWebsiteMeta;
    const html = await resp.text();
    const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);
    const descMatch = html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)["']/i);
    const jsonLdMatch = html.match(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/i);
    const parts = [
      titleMatch?.[1]?.trim() ? `Site Title: ${titleMatch[1].trim()}` : '',
      descMatch?.[1]?.trim() ? `Meta Description: ${descMatch[1].trim()}` : '',
      jsonLdMatch?.[1]?.trim() ? `Structured Data: ${jsonLdMatch[1].trim().slice(0, 1400)}` : '',
    ].filter(Boolean);
    if (parts.length > 0) {
      cachedWebsiteMeta = `\nLIVE METADATA FROM https://avitaasrecycling.com:\n${parts.join('\n')}`;
      cachedWebsiteMetaAt = now;
    }
  } catch {
    // Non-blocking: fall back to verified system instruction knowledge base
  } finally {
    clearTimeout(timer);
  }
  return cachedWebsiteMeta;
}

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
    requireTLS: port === 587,
    connectionTimeout: 8000,
    greetingTimeout: 8000,
    socketTimeout: 10000,
    auth: { user, pass },
  });
}

async function sendViaResend(params: {
  to: string[];
  replyTo: string;
  subject: string;
  text: string;
  html: string;
}): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_RESEND_API_KEY') {
    return false;
  }
  const configuredFrom = process.env.RESEND_FROM?.trim() || process.env.SMTP_FROM?.trim();
  const fromAddress =
    configuredFrom && EMAIL_REGEX.test(configuredFrom)
      ? `AVITAAS Recycling Hub <${configuredFrom}>`
      : 'AVITAAS Recycling Hub <onboarding@resend.dev>';

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const resp = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      signal: controller.signal,
      body: JSON.stringify({
        from: fromAddress,
        to: params.to,
        reply_to: params.replyTo,
        subject: params.subject,
        text: params.text,
        html: params.html,
      }),
    });
    if (!resp.ok) {
      console.error('Resend API delivery failed with status:', resp.status);
      return false;
    }
    return true;
  } catch (err) {
    console.error('Resend API error:', err instanceof Error ? err.message : 'Request failed');
    return false;
  } finally {
    clearTimeout(timer);
  }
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
    const hasResend = Boolean(
      process.env.RESEND_API_KEY?.trim() && process.env.RESEND_API_KEY?.trim() !== 'MY_RESEND_API_KEY'
    );
    const recipients = getAllowedRecipients();

    if (!transporter && !hasResend) {
      res.status(200).json({
        ok: true,
        emailSent: false,
        reason: 'email_not_configured',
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

    if (transporter) {
      try {
        const fromAddress = getSmtpFromAddress(recipients);
        await transporter.sendMail({
          from: `"AVITAAS Recycling Hub" <${fromAddress}>`,
          to: recipients.join(', '),
          replyTo: submitterEmail,
          subject,
          text: plainText,
          html: htmlBody,
        });

        res.status(200).json({ ok: true, emailSent: true });
        return;
      } catch (err) {
        console.error('Failed to send enquiry email via SMTP:', err instanceof Error ? err.message : 'SMTP error');
      }
    }

    if (hasResend) {
      const sentViaResend = await sendViaResend({
        to: recipients,
        replyTo: submitterEmail,
        subject,
        text: plainText,
        html: htmlBody,
      });
      if (sentViaResend) {
        res.status(200).json({ ok: true, emailSent: true });
        return;
      }
    }

    res.status(200).json({
      ok: true,
      emailSent: false,
      reason: 'delivery_failed',
    });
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
        error: 'AI Assistant is temporarily unavailable. Please contact us directly at +91 9091555551.',
      });
      return;
    }

    try {
      const liveSnapshot = await getCachedAvitaasWebsiteSnapshot();

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents,
        config: {
          systemInstruction: AVITAAS_CHAT_SYSTEM_INSTRUCTION + liveSnapshot + languageHint,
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

  // -------------------------------------------------------------------------
  // Supplier Portal Two-Factor Authentication (2FA) Routes
  // Verified against Firebase Auth ID token; required on every login & logout
  // -------------------------------------------------------------------------
  app.post('/api/auth/2fa/status', async (req: Request, res: Response) => {
    const identity = await verifyFirebaseBearerToken(req);
    if (!identity) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }

    const record = totpStore.get(identity.uid);
    const smtpReady = Boolean(process.env.SMTP_USER?.trim() && process.env.SMTP_PASS?.trim());

    res.status(200).json({
      totpEnrolled: Boolean(record?.confirmed),
      emailOtpAvailable: smtpReady,
      email: identity.email,
    });
  });

  app.post('/api/auth/2fa/totp/setup', async (req: Request, res: Response) => {
    const clientIp =
      (typeof req.headers['x-forwarded-for'] === 'string'
        ? req.headers['x-forwarded-for'].split(',')[0].trim()
        : req.ip) || 'unknown';

    if (isTwoFaRateLimited(`setup:${clientIp}`)) {
      res.status(429).json({ error: 'Too many setup attempts. Please wait a few minutes.' });
      return;
    }

    const identity = await verifyFirebaseBearerToken(req);
    if (!identity) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }

    const body = req.body && typeof req.body === 'object' ? (req.body as Record<string, unknown>) : {};
    const forceReset = body.reset === true;
    const existing = totpStore.get(identity.uid);

    let secretBase32 = existing?.secretBase32;
    if (!secretBase32 || !existing?.confirmed || forceReset) {
      secretBase32 = encodeBase32(crypto.randomBytes(20));
      totpStore.set(identity.uid, {
        secretBase32,
        confirmed: false,
        lastUsedStep: -1,
        failedAttempts: 0,
        lockedUntil: 0,
      });
    }

    const issuer = 'AVITAAS Supplier Portal';
    const label = encodeURIComponent(`${issuer}:${identity.email}`);
    const otpauthUri = `otpauth://totp/${label}?secret=${secretBase32}&issuer=${encodeURIComponent(issuer)}&algorithm=SHA1&digits=6&period=30`;

    res.status(200).json({
      secret: secretBase32,
      otpauthUri,
      issuer,
    });
  });

  app.post('/api/auth/2fa/totp/verify', async (req: Request, res: Response) => {
    const clientIp =
      (typeof req.headers['x-forwarded-for'] === 'string'
        ? req.headers['x-forwarded-for'].split(',')[0].trim()
        : req.ip) || 'unknown';

    if (isTwoFaRateLimited(`verify:${clientIp}`)) {
      res.status(429).json({ error: 'Too many verification attempts. Please try again later.' });
      return;
    }

    const identity = await verifyFirebaseBearerToken(req);
    if (!identity) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }

    const body = req.body && typeof req.body === 'object' ? (req.body as Record<string, unknown>) : null;
    const code = typeof body?.code === 'string' ? body.code.replace(/\s+/g, '') : '';
    if (!/^\d{6}$/.test(code)) {
      res.status(400).json({ error: 'Please enter a valid 6-digit verification code.' });
      return;
    }

    const record = totpStore.get(identity.uid);
    if (!record) {
      res.status(400).json({ error: 'Authenticator setup not initialized. Please generate a new QR code.' });
      return;
    }

    const now = Date.now();
    if (record.lockedUntil > now) {
      const waitSec = Math.ceil((record.lockedUntil - now) / 1000);
      res.status(429).json({ error: `Too many invalid codes. Please wait ${waitSec} seconds and try again.` });
      return;
    }

    const currentStep = Math.floor(now / 1000 / 30);
    let matchedStep: number | null = null;
    for (let offset = -1; offset <= 1; offset++) {
      const step = currentStep + offset;
      const expected = computeTotpCode(record.secretBase32, step);
      if (timingSafeDigitsEqual(expected, code)) {
        matchedStep = step;
        break;
      }
    }

    if (matchedStep === null) {
      record.failedAttempts += 1;
      if (record.failedAttempts >= 5) {
        record.lockedUntil = now + 5 * 60 * 1000;
        record.failedAttempts = 0;
      }
      res.status(400).json({ error: 'Invalid 6-digit authenticator code. Please check your app and try again.' });
      return;
    }

    if (matchedStep <= record.lastUsedStep) {
      res.status(400).json({ error: 'This code was already used. Please wait for the next 6-digit code in your authenticator app.' });
      return;
    }

    record.confirmed = true;
    record.lastUsedStep = matchedStep;
    record.failedAttempts = 0;
    record.lockedUntil = 0;

    const sessionToken = issueTwoFactorSessionToken(identity.uid);
    res.status(200).json({ verified: true, token: sessionToken });
  });

  app.post('/api/auth/2fa/email/send', async (req: Request, res: Response) => {
    const clientIp =
      (typeof req.headers['x-forwarded-for'] === 'string'
        ? req.headers['x-forwarded-for'].split(',')[0].trim()
        : req.ip) || 'unknown';

    if (isTwoFaRateLimited(`email-send:${clientIp}`)) {
      res.status(429).json({ error: 'Too many code requests. Please wait a few minutes.' });
      return;
    }

    const identity = await verifyFirebaseBearerToken(req);
    if (!identity) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }

    const transporter = createMailTransporter();
    if (!transporter) {
      res.status(503).json({
        error: 'Email OTP delivery requires SMTP configuration in Settings > Secrets. Please use the Authenticator App tab for instant 2FA.',
        code: 'smtp_not_configured',
      });
      return;
    }

    const existing = emailOtpStore.get(identity.uid);
    const now = Date.now();
    if (existing && now - existing.lastSentAt < 30_000) {
      const waitSec = Math.ceil((30_000 - (now - existing.lastSentAt)) / 1000);
      res.status(429).json({ error: `Please wait ${waitSec} seconds before requesting another email code.` });
      return;
    }

    const otpCode = String(crypto.randomInt(100000, 1000000));
    const codeHash = hashOtpCode(identity.uid, otpCode);
    emailOtpStore.set(identity.uid, {
      codeHash,
      expiresAt: now + 5 * 60 * 1000,
      attempts: 0,
      lastSentAt: now,
    });

    try {
      const fromAddress = process.env.SMTP_USER?.trim() || DEFAULT_RECIPIENTS[0];
      await transporter.sendMail({
        from: `"AVITAAS Supplier Portal" <${fromAddress}>`,
        to: identity.email,
        subject: 'AVITAAS Supplier Portal — Your 6-Digit Login Verification Code',
        text: `Your AVITAAS Supplier Portal two-factor verification code is: ${otpCode}\n\nThis code expires in 5 minutes. If you did not request this login, you can safely ignore this email.`,
        html: `
          <div style="font-family:Arial,sans-serif;max-width:520px;margin:0 auto;border:1px solid #cbd5e1;border-radius:8px;overflow:hidden;">
            <div style="background:#064e3b;color:#ffffff;padding:18px 22px;">
              <h2 style="margin:0;font-size:17px;">AVITAAS Supplier Portal — 2FA Verification</h2>
            </div>
            <div style="padding:22px;background:#ffffff;color:#0f172a;">
              <p style="margin:0 0 12px;font-size:14px;">Enter the 6-digit verification code below to complete your sign-in:</p>
              <div style="font-family:monospace;font-size:28px;font-weight:800;letter-spacing:6px;padding:14px 18px;background:#f8fafc;border:1px solid #cbd5e1;border-radius:6px;text-align:center;color:#064e3b;">
                ${escapeHtml(otpCode)}
              </div>
              <p style="margin:14px 0 0;font-size:12px;color:#64748b;">This single-use code expires in 5 minutes. A fresh verification code is required after every logout.</p>
            </div>
          </div>
        `,
      });
      res.status(200).json({ sent: true, expiresInSeconds: 300 });
    } catch (err) {
      console.error('Failed to send 2FA email OTP:', err instanceof Error ? err.message : 'SMTP error');
      emailOtpStore.delete(identity.uid);
      res.status(502).json({
        error: 'Unable to send verification email right now. Please try the Authenticator App tab instead.',
      });
    }
  });

  app.post('/api/auth/2fa/email/verify', async (req: Request, res: Response) => {
    const clientIp =
      (typeof req.headers['x-forwarded-for'] === 'string'
        ? req.headers['x-forwarded-for'].split(',')[0].trim()
        : req.ip) || 'unknown';

    if (isTwoFaRateLimited(`email-verify:${clientIp}`)) {
      res.status(429).json({ error: 'Too many verification attempts. Please wait a few minutes.' });
      return;
    }

    const identity = await verifyFirebaseBearerToken(req);
    if (!identity) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }

    const body = req.body && typeof req.body === 'object' ? (req.body as Record<string, unknown>) : null;
    const code = typeof body?.code === 'string' ? body.code.replace(/\s+/g, '') : '';
    if (!/^\d{6}$/.test(code)) {
      res.status(400).json({ error: 'Please enter a valid 6-digit verification code.' });
      return;
    }

    const challenge = emailOtpStore.get(identity.uid);
    if (!challenge || challenge.expiresAt <= Date.now()) {
      emailOtpStore.delete(identity.uid);
      res.status(400).json({ error: 'Verification code has expired. Please request a new code.' });
      return;
    }

    const expectedHash = hashOtpCode(identity.uid, code);
    const isMatch = timingSafeDigitsEqual(challenge.codeHash, expectedHash);
    if (!isMatch) {
      challenge.attempts += 1;
      if (challenge.attempts >= 5) {
        emailOtpStore.delete(identity.uid);
        res.status(429).json({ error: 'Too many incorrect attempts. Please request a fresh verification code.' });
        return;
      }
      res.status(400).json({ error: 'Invalid verification code. Please check your email and try again.' });
      return;
    }

    emailOtpStore.delete(identity.uid);
    const sessionToken = issueTwoFactorSessionToken(identity.uid);
    res.status(200).json({ verified: true, token: sessionToken });
  });

  app.post('/api/auth/2fa/logout', async (req: Request, res: Response) => {
    const identity = await verifyFirebaseBearerToken(req);
    const body = req.body && typeof req.body === 'object' ? (req.body as Record<string, unknown>) : null;
    const token = typeof body?.token === 'string' ? body.token.trim() : '';

    if (token && verifiedTwoFactorTokens.has(token)) {
      const entry = verifiedTwoFactorTokens.get(token);
      if (!identity || entry?.uid === identity.uid) {
        verifiedTwoFactorTokens.delete(token);
      }
    }
    if (identity) {
      emailOtpStore.delete(identity.uid);
    }
    res.status(200).json({ revoked: true });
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
