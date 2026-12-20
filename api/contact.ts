import type { IncomingMessage, ServerResponse } from 'node:http';
import { isSmtpConfigured, sendMail } from './_mailer.js';

interface VercelRequest extends IncomingMessage {
  body?: { name?: string; email?: string; message?: string } | string;
}

interface VercelResponse extends ServerResponse {
  status: (code: number) => VercelResponse;
  json: (body: unknown) => void;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const rawSupabaseUrl = (process.env.SUPABASE_URL || '').trim();
  const supabaseUrl = rawSupabaseUrl ? new URL(rawSupabaseUrl).origin : '';
  const serviceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  const hasSupabase = Boolean(supabaseUrl && serviceKey);
  const hasSmtp = isSmtpConfigured();

  if (!hasSupabase && !hasSmtp) {
    return res.status(503).json({
      error: 'Contact service is not configured yet. Please email hello@meetnorva.com directly.',
    });
  }

  const parsed = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};
  const name = String(parsed.name || '').replace(/[\r\n]+/g, ' ').trim().slice(0, 120);
  const email = String(parsed.email || '').trim().slice(0, 254);
  const message = String(parsed.message || '').trim().slice(0, 4000);

  if (!name || !EMAIL_RE.test(email) || !message) {
    return res.status(400).json({ error: 'Please fill out your name, valid email, and message.' });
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
        body: JSON.stringify({ p_rate_key: `contact_ip:${ip}`, p_limit: 5, p_window_seconds: 3600 }),
      });
      if (rlRes.ok) {
        const rl = (await rlRes.json()) as { allowed?: boolean };
        if (rl.allowed === false) {
          return res.status(429).json({ error: 'Too many contact requests. Please try again later.' });
        }
      }
    } catch {
      // Non-blocking if rate limit RPC is unavailable
    }
  }

  if (hasSupabase) {
    const dbRes = await fetch(`${supabaseUrl}/rest/v1/contact_messages`, {
      method: 'POST',
      headers: {
        apikey: serviceKey!,
        Authorization: `Bearer ${serviceKey!}`,
        'Content-Type': 'application/json',
        Prefer: 'return=minimal',
      },
      body: JSON.stringify({ name, email, message }),
    });

    if (!dbRes.ok && !hasSmtp) {
      return res.status(502).json({ error: 'Could not save your message right now.' });
    }
  }

  if (hasSmtp) {
    try {
      await sendMail({
        subject: `[Norva Contact] Message from ${name}`,
        replyTo: email,
        text: `Name: ${name}\nEmail: ${email}\n\nMessage:\n${message}`,
      });
    } catch (err) {
      console.error('Contact SMTP error:', err);
      if (!hasSupabase) {
        return res.status(502).json({ error: 'Failed to send message. Please try again.' });
      }
    }
  }

  return res.status(200).json({ ok: true });
}
