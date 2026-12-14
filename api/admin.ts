import crypto from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';

interface VercelRequest extends IncomingMessage {
  body?: { password?: string; table?: string; id?: string } | string;
}

interface VercelResponse extends ServerResponse {
  status: (code: number) => VercelResponse;
  json: (body: unknown) => void;
}

const COOKIE_NAME = 'norva_admin_session';
const SESSION_TTL_MS = 1000 * 60 * 60 * 24; // 24 hours
const MAX_ATTEMPTS = 5;
const LOCKOUT_MS = 1000 * 60 * 15; // 15 minutes
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const failedAttempts = new Map<string, { count: number; resetAt: number }>();

function getClientIp(req: IncomingMessage): string {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.length > 0) {
    return fwd.split(',')[0].trim();
  }
  return req.socket?.remoteAddress || 'unknown';
}

function getSigningSecret(): string | null {
  const explicit = (process.env.ADMIN_SESSION_SECRET || '').trim();
  if (explicit) return explicit;
  const adminPw = (process.env.ADMIN_PASSWORD || '').trim();
  const supaKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  if (!adminPw) return null;
  return crypto.createHash('sha256').update(`${adminPw}:${supaKey}:norva-admin`).digest('hex');
}

function timingSafeMatch(a: string, b: string): boolean {
  const ha = crypto.createHash('sha256').update(a).digest();
  const hb = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(ha, hb);
}

function signSession(secret: string): string {
  const exp = Date.now() + SESSION_TTL_MS;
  const payload = Buffer.from(JSON.stringify({ exp, nonce: crypto.randomBytes(8).toString('hex') })).toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifySession(cookieHeader: string | undefined, secret: string): boolean {
  if (!cookieHeader) return false;
  const match = cookieHeader
    .split(';')
    .map((c) => c.trim())
    .find((c) => c.startsWith(`${COOKIE_NAME}=`));
  if (!match) return false;

  const token = match.slice(COOKIE_NAME.length + 1);
  const parts = token.split('.');
  if (parts.length !== 2) return false;

  const [payload, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', secret).update(payload).digest('base64url');
  if (!timingSafeMatch(sig, expectedSig)) return false;

  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    return typeof parsed.exp === 'number' && parsed.exp > Date.now();
  } catch {
    return false;
  }
}

function buildCookie(value: string, maxAgeSeconds: number): string {
  const isProd = process.env.NODE_ENV === 'production' || Boolean(process.env.VERCEL);
  const parts = [
    `${COOKIE_NAME}=${value}`,
    'HttpOnly',
    'SameSite=Strict',
    'Path=/',
    `Max-Age=${maxAgeSeconds}`,
  ];
  if (isProd) parts.push('Secure');
  return parts.join('; ');
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  res.setHeader('X-Content-Type-Options', 'nosniff');

  const adminPassword = (process.env.ADMIN_PASSWORD || '').trim();
  const secret = getSigningSecret();

  if (!adminPassword || !secret) {
    return res.status(503).json({
      error: 'Admin console is not configured. Set ADMIN_PASSWORD in environment variables.',
    });
  }

  const urlObj = new URL(req.url || '/api/admin', 'http://localhost');
  const action = urlObj.searchParams.get('action');

  // POST ?action=logout
  if (req.method === 'POST' && action === 'logout') {
    res.setHeader('Set-Cookie', buildCookie('', 0));
    return res.status(200).json({ ok: true });
  }

  // POST ?action=login
  if (req.method === 'POST' && action === 'login') {
    const ip = getClientIp(req);
    const now = Date.now();
    const record = failedAttempts.get(ip);

    if (record && record.resetAt > now && record.count >= MAX_ATTEMPTS) {
      const waitMins = Math.ceil((record.resetAt - now) / 60000);
      return res.status(429).json({
        error: `Too many failed attempts. Try again in ${waitMins} minute(s).`,
      });
    }

    const parsed = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};
    const submitted = String(parsed.password || '');

    if (!submitted || !timingSafeMatch(submitted, adminPassword)) {
      const nextCount = record && record.resetAt > now ? record.count + 1 : 1;
      failedAttempts.set(ip, {
        count: nextCount,
        resetAt: record && record.resetAt > now ? record.resetAt : now + LOCKOUT_MS,
      });
      return res.status(401).json({ error: 'Invalid admin password.' });
    }

    failedAttempts.delete(ip);
    const token = signSession(secret);
    res.setHeader('Set-Cookie', buildCookie(token, Math.floor(SESSION_TTL_MS / 1000)));
    return res.status(200).json({ ok: true });
  }

  // All other routes require a valid signed HttpOnly session cookie
  if (!verifySession(req.headers.cookie, secret)) {
    return res.status(401).json({ authenticated: false, error: 'Unauthorized' });
  }

  const rawSupabaseUrl = (process.env.SUPABASE_URL || '').trim();
  const supabaseUrl = rawSupabaseUrl ? new URL(rawSupabaseUrl).origin : '';
  const serviceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();

  if (!supabaseUrl || !serviceKey) {
    return res.status(503).json({ error: 'Supabase is not configured.' });
  }

  const headers = {
    apikey: serviceKey,
    Authorization: `Bearer ${serviceKey}`,
    'Content-Type': 'application/json',
  };

  if (req.method === 'GET') {
    const [waitlistRes, contactRes] = await Promise.all([
      fetch(`${supabaseUrl}/rest/v1/waitlist?select=*&order=created_at.desc&limit=500`, { headers }),
      fetch(`${supabaseUrl}/rest/v1/contact_messages?select=*&order=created_at.desc&limit=500`, {
        headers,
      }),
    ]);

    if (!waitlistRes.ok || !contactRes.ok) {
      return res.status(502).json({ error: 'Failed to load data from Supabase.' });
    }

    const waitlist = await waitlistRes.json();
    const contacts = await contactRes.json();
    return res.status(200).json({ authenticated: true, waitlist, contacts });
  }

  if (req.method === 'DELETE') {
    const parsed = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};
    const table = parsed.table;
    const id = String(parsed.id || '');

    if ((table !== 'waitlist' && table !== 'contact_messages') || !UUID_RE.test(id)) {
      return res.status(400).json({ error: 'Invalid table or ID.' });
    }

    const delRes = await fetch(`${supabaseUrl}/rest/v1/${table}?id=eq.${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers,
    });

    if (!delRes.ok) {
      return res.status(502).json({ error: 'Failed to delete record.' });
    }
    return res.status(200).json({ ok: true });
  }

  res.setHeader('Allow', 'GET, POST, DELETE');
  return res.status(405).json({ error: 'Method not allowed' });
}
