import type { IncomingMessage, ServerResponse } from 'node:http';
import { isSmtpConfigured, sendMail } from './_mailer';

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

  if (!isSmtpConfigured()) {
    return res.status(503).json({
      error: 'Email service is not configured yet. Please email hello@meetnorva.com directly.',
    });
  }

  const parsed = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};
  const name = String(parsed.name || '').trim();
  const email = String(parsed.email || '').trim();
  const message = String(parsed.message || '').trim();

  if (!name || !EMAIL_RE.test(email) || !message) {
    return res.status(400).json({ error: 'Please fill out your name, valid email, and message.' });
  }

  try {
    await sendMail({
      subject: `[Norva Contact] Message from ${name}`,
      replyTo: email,
      text: `Name: ${name}\nEmail: ${email}\n\nMessage:\n${message}`,
    });
    return res.status(200).json({ ok: true });
  } catch (err) {
    console.error('Contact SMTP error:', err);
    return res.status(502).json({ error: 'Failed to send message. Please try again.' });
  }
}
