import type { IncomingMessage, ServerResponse } from 'node:http';

interface VercelRequest extends IncomingMessage {
  body?: { email?: string } | string;
}

interface VercelResponse extends ServerResponse {
  status: (code: number) => VercelResponse;
  json: (body: unknown) => void;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const supabaseUrl = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceKey) {
    return res.status(503).json({
      error: 'Waitlist storage is not configured yet. Please set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.',
    });
  }

  const headers = {
    apikey: serviceKey,
    Authorization: `Bearer ${serviceKey}`,
    'Content-Type': 'application/json',
  };

  if (req.method === 'GET') {
    const countRes = await fetch(`${supabaseUrl}/rest/v1/waitlist?select=id`, {
      method: 'HEAD',
      headers: { ...headers, Prefer: 'count=exact' },
    });
    const range = countRes.headers.get('content-range');
    const count = range ? Number(range.split('/')[1]) : null;
    return res.status(200).json({ count: Number.isFinite(count) ? count : null });
  }

  if (req.method === 'PATCH') {
    const parsed = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};
    const email = String(parsed.email || '').trim().toLowerCase();
    if (!EMAIL_RE.test(email)) {
      return res.status(400).json({ error: 'Valid email required.' });
    }
    const patchRes = await fetch(
      `${supabaseUrl}/rest/v1/waitlist?email=eq.${encodeURIComponent(email)}`,
      {
        method: 'PATCH',
        headers,
        body: JSON.stringify({
          product_url: parsed.product_url || null,
          goal: parsed.goal || null,
        }),
      },
    );
    return res.status(patchRes.ok ? 200 : 502).json({ ok: patchRes.ok });
  }

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST, PATCH');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const parsed = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};
  const email = String(parsed.email || '').trim().toLowerCase();

  if (!EMAIL_RE.test(email)) {
    return res.status(400).json({ error: 'Please enter a valid email address.' });
  }

  const insertRes = await fetch(`${supabaseUrl}/rest/v1/waitlist`, {
    method: 'POST',
    headers: { ...headers, Prefer: 'resolution=ignore-duplicates,return=minimal' },
    body: JSON.stringify({ email, source: 'norva-page' }),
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
  const totalCount = range ? Number(range.split('/')[1]) : null;

  return res.status(200).json({
    ok: true,
    totalCount: Number.isFinite(totalCount) ? totalCount : null,
  });
}
