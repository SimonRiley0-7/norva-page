import type { IncomingMessage, ServerResponse } from 'node:http';
import { isSmtpConfigured, sendMail } from './_mailer.js';

interface VercelRequest extends IncomingMessage {
  body?: { email?: string; product_url?: string | null; goal?: string | null } | string;
}

interface VercelResponse extends ServerResponse {
  status: (code: number) => VercelResponse;
  json: (body: unknown) => void;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const rawSupabaseUrl = (process.env.SUPABASE_URL || '').trim();
  const supabaseUrl = rawSupabaseUrl ? new URL(rawSupabaseUrl).origin : '';
  const serviceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  const hasSupabase = Boolean(supabaseUrl && serviceKey);
  const hasSmtp = isSmtpConfigured();

  if (!hasSupabase && !hasSmtp) {
    return res.status(503).json({
      error:
        'Waitlist storage and SMTP are not configured yet. Please set SUPABASE_* or SMTP_* env vars.',
    });
  }

  const headers = hasSupabase
    ? {
        apikey: serviceKey!,
        Authorization: `Bearer ${serviceKey!}`,
        'Content-Type': 'application/json',
      }
    : undefined;

  if (req.method === 'GET') {
    if (!hasSupabase || !headers) {
      return res.status(200).json({ count: null });
    }
    const countRes = await fetch(`${supabaseUrl}/rest/v1/waitlist?select=id`, {
      method: 'HEAD',
      headers: { ...headers, Prefer: 'count=exact' },
    });
    const range = countRes.headers.get('content-range');
    const count = range ? Number(range.split('/')[1]) : null;
    return res.status(200).json({ count: Number.isFinite(count) ? count : null });
  }

  const parsed = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};
  const email = String(parsed.email || '').trim().toLowerCase();

  if (req.method === 'PATCH') {
    if (!EMAIL_RE.test(email)) {
      return res.status(400).json({ error: 'Valid email required.' });
    }

    if (hasSupabase && headers) {
      await fetch(`${supabaseUrl}/rest/v1/waitlist?email=eq.${encodeURIComponent(email)}`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify({
          product_url: parsed.product_url || null,
          goal: parsed.goal || null,
        }),
      });
    }

    if (hasSmtp) {
      await sendMail({
        subject: `[Norva Beta] Founder details added: ${email}`,
        replyTo: email,
        text: `Email: ${email}\nProduct URL: ${parsed.product_url || 'Not provided'}\nPrimary Goal: ${parsed.goal || 'Not specified'}`,
      }).catch((err) => console.error('Waitlist PATCH SMTP error:', err));
    }

    return res.status(200).json({ ok: true });
  }

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST, PATCH');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  if (!EMAIL_RE.test(email)) {
    return res.status(400).json({ error: 'Please enter a valid email address.' });
  }

  if (hasSupabase) {
    const vercelFwd = req.headers['x-vercel-forwarded-for'];
    const realIp = req.headers['x-real-ip'];
    const fwd = req.headers['x-forwarded-for'];
    const ip =
      (typeof vercelFwd === 'string' && vercelFwd ? vercelFwd.split(',')[0].trim() : '') ||
      (typeof realIp === 'string' && realIp ? realIp.trim() : '') ||
      (typeof fwd === 'string' && fwd ? fwd.split(',')[0].trim() : '') ||
      req.socket?.remoteAddress ||
      'unknown';
    try {
      const rlRes = await fetch(`${supabaseUrl}/rest/v1/rpc/check_rate_limit_atomic`, {
        method: 'POST',
        headers: {
          apikey: serviceKey!,
          Authorization: `Bearer ${serviceKey!}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ p_rate_key: `waitlist_ip:${ip}`, p_limit: 10, p_window_seconds: 3600 }),
      });
      if (rlRes.ok) {
        const rl = (await rlRes.json()) as { allowed?: boolean };
        if (rl.allowed === false) {
          return res.status(429).json({ error: 'Too many waitlist requests. Please try again later.' });
        }
      }
    } catch {
      // Non-blocking if rate limit RPC is unavailable
    }
  }

  const productUrl =
    typeof parsed.product_url === 'string' && parsed.product_url.trim()
      ? parsed.product_url.trim().slice(0, 300)
      : null;

  let totalCount: number | null = null;

  if (hasSupabase && headers) {
    const insertRes = await fetch(`${supabaseUrl}/rest/v1/waitlist`, {
      method: 'POST',
      headers: { ...headers, Prefer: 'resolution=ignore-duplicates,return=minimal' },
      body: JSON.stringify({
        email,
        source: 'norva-page',
        ...(productUrl ? { product_url: productUrl } : {}),
      }),
    });

    if (!insertRes.ok) {
      const detail = await insertRes.text().catch(() => '');
      return res.status(502).json({ error: 'Could not save your email right now.', detail });
    }

    const countRes = await fetch(`${supabaseUrl}/rest/v1/waitlist?select=id`, {
      method: 'HEAD',
      headers: { ...headers, Prefer: 'count=exact' },
    });
    const range = countRes.headers.get('content-range');
    const parsedCount = range ? Number(range.split('/')[1]) : null;
    totalCount = Number.isFinite(parsedCount) ? parsedCount : null;
  }

  if (hasSmtp) {
    try {
      await sendMail({
        subject: `[Norva Beta] New waitlist signup: ${email}`,
        replyTo: email,
        text: `New founder joined the Norva Private Beta waitlist:\n\nEmail: ${email}\nSaaS URL: ${productUrl || 'Not provided'}\nSource: norva-page`,
      });
    } catch (err) {
      console.error('Waitlist POST SMTP error:', err);
      if (!hasSupabase) {
        return res.status(502).json({ error: 'Could not deliver signup email right now.' });
      }
    }
  }

  return res.status(200).json({ ok: true, totalCount });
}
