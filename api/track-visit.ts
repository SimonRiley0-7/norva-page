import crypto from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';

interface VercelRequest extends IncomingMessage {
  body?: { path?: string; referrer?: string; search?: string } | string;
}

interface VercelResponse extends ServerResponse {
  status: (code: number) => VercelResponse;
  json: (body: unknown) => void;
}

const BOT_UA_RE =
  /\b(bot|crawler|spider|slurp|linkedinbot|twitterbot|facebookexternalhit|slackbot|whatsapp|discordbot|telegrambot|preview|headless|lighthouse|pingdom|uptimerobot|curl|wget|python-requests)\b/i;

function getClientIp(req: IncomingMessage): string {
  const vercelFwd = req.headers['x-vercel-forwarded-for'];
  if (typeof vercelFwd === 'string' && vercelFwd.length > 0) {
    return vercelFwd.split(',')[0].trim();
  }
  const realIp = req.headers['x-real-ip'];
  if (typeof realIp === 'string' && realIp.length > 0) {
    return realIp.trim();
  }
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.length > 0) {
    return fwd.split(',')[0].trim();
  }
  return req.socket?.remoteAddress || 'unknown';
}

function resolveReferrerSource(referrer: string, search: string): string {
  if (search) {
    try {
      const params = new URLSearchParams(search.startsWith('?') ? search : `?${search}`);
      const utm = (params.get('utm_source') || params.get('ref') || '').trim().toLowerCase();
      if (utm) return utm.slice(0, 60);
    } catch {
      // Ignore malformed search string
    }
  }
  if (referrer) {
    try {
      const host = new URL(referrer).hostname.replace(/^www\./, '').toLowerCase();
      if (host && !host.includes('meetnorva.com') && !host.includes('localhost')) {
        if (host.includes('lnkd.in') || host.includes('linkedin.')) return 'linkedin';
        if (host === 't.co' || host.includes('twitter.') || host.includes('x.com')) return 'x';
        if (host.includes('reddit.')) return 'reddit';
        if (host.includes('google.')) return 'google';
        return host.slice(0, 60);
      }
    } catch {
      // Ignore malformed referrer URL
    }
  }
  return 'direct';
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const hostHeader = String(req.headers.host || req.headers.origin || '').toLowerCase();
  if (/\b(localhost|127\.0\.0\.1|::1)\b/.test(hostHeader)) {
    return res.status(200).json({ ok: true, ignored: 'localhost' });
  }

  const ua = String(req.headers['user-agent'] || '');
  if (!ua || BOT_UA_RE.test(ua)) {
    return res.status(200).json({ ok: true, ignored: 'bot' });
  }

  const cookieHeader = String(req.headers.cookie || '');
  if (cookieHeader.includes('norva_admin_session=')) {
    return res.status(200).json({ ok: true, ignored: 'admin_session' });
  }

  const rawSupabaseUrl = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim();
  const serviceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  if (!rawSupabaseUrl || !serviceKey) {
    return res.status(200).json({ ok: true, ignored: 'unconfigured' });
  }

  let supabaseUrl = '';
  try {
    supabaseUrl = new URL(rawSupabaseUrl).origin;
  } catch {
    return res.status(200).json({ ok: true });
  }

  let parsed: { path?: string; referrer?: string; search?: string } = {};
  if (typeof req.body === 'string') {
    try {
      parsed = JSON.parse(req.body || '{}') as typeof parsed;
    } catch {
      parsed = {};
    }
  } else if (req.body) {
    parsed = req.body;
  }

  const path = String(parsed.path || '/').split('?')[0].slice(0, 120) || '/';
  if (path.startsWith('/admin')) {
    return res.status(200).json({ ok: true, ignored: 'admin' });
  }

  const ip = getClientIp(req);
  if (ip === '127.0.0.1' || ip === '::1' || ip === '::ffff:127.0.0.1') {
    return res.status(200).json({ ok: true, ignored: 'loopback' });
  }
  const visitorHash = crypto
    .createHash('sha256')
    .update(`${ip}|${ua}`)
    .digest('hex')
    .slice(0, 32);

  const referrerSource = resolveReferrerSource(
    String(parsed.referrer || ''),
    String(parsed.search || ''),
  );

  try {
    await fetch(`${supabaseUrl}/rest/v1/website_visits`, {
      method: 'POST',
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
        'Content-Type': 'application/json',
        Prefer: 'resolution=ignore-duplicates,return=minimal',
      },
      body: JSON.stringify({
        visitor_hash: visitorHash,
        path,
        referrer_source: referrerSource,
      }),
    });
  } catch {
    // Non-blocking
  }

  return res.status(200).json({ ok: true });
}
