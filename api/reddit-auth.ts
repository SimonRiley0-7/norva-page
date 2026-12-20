import crypto from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { createClient } from '@supabase/supabase-js';
import { decryptToken, encryptToken } from './_crypto.js';

interface VercelRequest extends IncomingMessage {
  body?: { returnTo?: string; step?: number } | string;
}

interface VercelResponse extends ServerResponse {
  status: (code: number) => VercelResponse;
  json: (body: unknown) => void;
}

const REDDIT_USER_AGENT = 'web:NorvaGrowth:v1.0.0 (by /u/norvagrowth)';
const REDDIT_SCOPES = ['identity', 'read', 'submit', 'history'];
const STATE_TTL_MS = 1000 * 60 * 15; // 15 minutes

function getSupabaseAdmin() {
  const rawUrl = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim();
  const key = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  if (!rawUrl || !key) return null;
  let url = rawUrl;
  try {
    url = new URL(rawUrl).origin;
  } catch {
    url = rawUrl;
  }
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function getRedditConfig(req: IncomingMessage) {
  const clientId = (process.env.REDDIT_CLIENT_ID || '').trim();
  const clientSecret = (process.env.REDDIT_CLIENT_SECRET || '').trim();
  const explicitRedirect = (process.env.REDDIT_REDIRECT_URI || '').trim();

  const protoHeader = req.headers['x-forwarded-proto'];
  const proto =
    typeof protoHeader === 'string' && protoHeader.length > 0
      ? protoHeader.split(',')[0].trim()
      : 'http';
  const host = req.headers['x-forwarded-host'] || req.headers.host || 'localhost:5174';
  const origin = `${proto}://${Array.isArray(host) ? host[0] : host}`;
  const redirectUri = explicitRedirect || `${origin}/api/reddit-auth`;

  return { clientId, clientSecret, redirectUri, origin };
}

function getStateSecret(): string {
  return (
    (process.env.REDDIT_STATE_SECRET || '').trim() ||
    (process.env.REDDIT_CLIENT_SECRET || '').trim() ||
    (process.env.ADMIN_SESSION_SECRET || '').trim() ||
    (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim()
  );
}

function signState(payload: Record<string, unknown>, secret: string): string {
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyState(token: string, secret: string): Record<string, unknown> | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', secret).update(encoded).digest('base64url');
  const ha = crypto.createHash('sha256').update(sig).digest();
  const hb = crypto.createHash('sha256').update(expectedSig).digest();
  if (!crypto.timingSafeEqual(ha, hb)) return null;

  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as Record<string, unknown>;
    if (typeof parsed.exp !== 'number' || parsed.exp < Date.now()) return null;
    if (typeof parsed.userId !== 'string' || !parsed.userId) return null;
    return parsed;
  } catch {
    return null;
  }
}

function getBearerToken(req: IncomingMessage): string | null {
  const auth = req.headers.authorization;
  if (!auth || !auth.toLowerCase().startsWith('bearer ')) return null;
  return auth.slice(7).trim() || null;
}

function redirect(res: ServerResponse, location: string) {
  res.statusCode = 302;
  res.setHeader('Location', location);
  res.end();
}

function parseBody(body: VercelRequest['body']): { returnTo?: string; step?: number } {
  if (!body) return {};
  if (typeof body === 'string') {
    try {
      return JSON.parse(body) as { returnTo?: string; step?: number };
    } catch {
      return {};
    }
  }
  return body;
}

async function exchangeRedditToken(params: {
  clientId: string;
  clientSecret: string;
  grantParams: Record<string, string>;
}) {
  const basic = Buffer.from(`${params.clientId}:${params.clientSecret}`).toString('base64');
  const body = new URLSearchParams(params.grantParams).toString();
  const resp = await fetch('https://www.reddit.com/api/v1/access_token', {
    method: 'POST',
    headers: {
      Authorization: `Basic ${basic}`,
      'Content-Type': 'application/x-www-form-urlencoded',
      'User-Agent': REDDIT_USER_AGENT,
    },
    body,
  });

  if (!resp.ok) {
    const text = await resp.text();
    throw new Error(`Reddit token exchange failed (${resp.status}): ${text}`);
  }

  return (await resp.json()) as {
    access_token?: string;
    refresh_token?: string;
    expires_in?: number;
    scope?: string;
    error?: string;
  };
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  res.setHeader('X-Content-Type-Options', 'nosniff');

  const url = new URL(req.url || '/api/reddit-auth', 'http://localhost');
  const action = url.searchParams.get('action') || '';
  const code = url.searchParams.get('code');
  const stateParam = url.searchParams.get('state');
  const oauthError = url.searchParams.get('error');

  const supabaseAdmin = getSupabaseAdmin();
  const { clientId, clientSecret, redirectUri, origin } = getRedditConfig(req);
  const configured = Boolean(clientId && clientSecret);

  // 1. OAuth Callback from Reddit (GET ?code=...&state=... or ?error=...)
  if (req.method === 'GET' && (code || oauthError) && stateParam) {
    const stateSecret = getStateSecret();
    const state = verifyState(stateParam, stateSecret);
    const returnTo = typeof state?.returnTo === 'string' && state.returnTo.startsWith('/') ? state.returnTo : '/app';
    const step = typeof state?.step === 'number' ? state.step : 5;

    if (oauthError) {
      return redirect(res, `${origin}${returnTo}?reddit=error&reason=${encodeURIComponent(oauthError)}&onboardingStep=${step}`);
    }

    if (!state || !code || !supabaseAdmin || !configured) {
      return redirect(res, `${origin}${returnTo}?reddit=error&reason=invalid_state&onboardingStep=${step}`);
    }

    try {
      const tokenData = await exchangeRedditToken({
        clientId,
        clientSecret,
        grantParams: {
          grant_type: 'authorization_code',
          code,
          redirect_uri: redirectUri,
        },
      });

      if (!tokenData.access_token || tokenData.error) {
        return redirect(
          res,
          `${origin}${returnTo}?reddit=error&reason=${encodeURIComponent(tokenData.error || 'token_missing')}&onboardingStep=${step}`,
        );
      }

      const meResp = await fetch('https://oauth.reddit.com/api/v1/me', {
        headers: {
          Authorization: `Bearer ${tokenData.access_token}`,
          'User-Agent': REDDIT_USER_AGENT,
        },
      });

      if (!meResp.ok) {
        return redirect(res, `${origin}${returnTo}?reddit=error&reason=profile_fetch_failed&onboardingStep=${step}`);
      }

      const me = (await meResp.json()) as {
        id?: string;
        name?: string;
        icon_img?: string;
        snoovatar_img?: string;
        total_karma?: number;
        created_utc?: number;
      };

      const username = me.name || '';
      const userId = String(state.userId);
      const expiresAt = tokenData.expires_in
        ? new Date(Date.now() + tokenData.expires_in * 1000).toISOString()
        : null;
      const scopes = tokenData.scope ? tokenData.scope.split(/\s+/).filter(Boolean) : REDDIT_SCOPES;
      const accountAgeDays = me.created_utc
        ? Math.max(0, Math.floor((Date.now() / 1000 - me.created_utc) / 86400))
        : null;
      const rawAvatar = me.snoovatar_img || me.icon_img || '';
      const avatarUrl = rawAvatar ? rawAvatar.split('?')[0] : null;

      await supabaseAdmin.from('connected_accounts').upsert(
        {
          user_id: userId,
          platform: 'reddit',
          platform_user_id: me.id || null,
          username,
          avatar_url: avatarUrl,
          karma: typeof me.total_karma === 'number' ? me.total_karma : null,
          account_age_days: accountAgeDays,
          scopes,
          status: 'connected',
          connected_at: new Date().toISOString(),
        },
        { onConflict: 'user_id,platform' },
      );

      await supabaseAdmin.from('platform_tokens').upsert(
        {
          user_id: userId,
          platform: 'reddit',
          access_token: encryptToken(tokenData.access_token),
          refresh_token: encryptToken(tokenData.refresh_token || null),
          expires_at: expiresAt,
          scopes,
          key_version: 1,
        },
        { onConflict: 'user_id,platform' },
      );

      await supabaseAdmin
        .from('style_profiles')
        .upsert(
          {
            user_id: userId,
            reddit_connected: true,
          },
          { onConflict: 'user_id' },
        );

      return redirect(
        res,
        `${origin}${returnTo}?reddit=connected&u=${encodeURIComponent(username)}&onboardingStep=${step}`,
      );
    } catch (err) {
      console.error('Reddit OAuth callback error:', err);
      return redirect(res, `${origin}${returnTo}?reddit=error&reason=callback_failed&onboardingStep=${step}`);
    }
  }

  // All other actions require authenticated Supabase user
  if (!supabaseAdmin) {
    return res.status(500).json({ error: 'Supabase service role is not configured.' });
  }

  const jwt = getBearerToken(req);
  if (!jwt) {
    return res.status(401).json({ error: 'Missing Authorization bearer token.' });
  }

  const { data: userData, error: userError } = await supabaseAdmin.auth.getUser(jwt);
  if (userError || !userData?.user) {
    return res.status(401).json({ error: 'Invalid or expired session.' });
  }
  const userId = userData.user.id;

  // 2. GET ?action=status
  if (req.method === 'GET' && action === 'status') {
    const { data } = await supabaseAdmin
      .from('connected_accounts')
      .select('username, avatar_url, karma, account_age_days, status, connected_at, scopes')
      .eq('user_id', userId)
      .eq('platform', 'reddit')
      .maybeSingle();

    return res.status(200).json({
      configured,
      connected: data?.status === 'connected',
      username: data?.username || null,
      avatarUrl: data?.avatar_url || null,
      karma: data?.karma ?? null,
      accountAgeDays: data?.account_age_days ?? null,
      connectedAt: data?.connected_at || null,
    });
  }

  // 3. POST ?action=connect -> returns { authUrl }
  if (req.method === 'POST' && action === 'connect') {
    if (!configured) {
      return res.status(400).json({
        error: 'REDDIT_NOT_CONFIGURED',
        message: 'Add REDDIT_CLIENT_ID and REDDIT_CLIENT_SECRET to .env to enable live Reddit OAuth.',
      });
    }

    const body = parseBody(req.body);
    const returnTo = typeof body.returnTo === 'string' && body.returnTo.startsWith('/') ? body.returnTo : '/app';
    const step = typeof body.step === 'number' ? body.step : 5;

    const state = signState(
      {
        userId,
        returnTo,
        step,
        exp: Date.now() + STATE_TTL_MS,
        nonce: crypto.randomBytes(8).toString('hex'),
      },
      getStateSecret(),
    );

    const authParams = new URLSearchParams({
      client_id: clientId,
      response_type: 'code',
      state,
      redirect_uri: redirectUri,
      duration: 'permanent',
      scope: REDDIT_SCOPES.join(' '),
    });

    return res.status(200).json({
      authUrl: `https://www.reddit.com/api/v1/authorize?${authParams.toString()}`,
    });
  }

  // 4. GET ?action=analyze-style -> fetches user's recent Reddit comments for Voice DNA
  if (req.method === 'GET' && action === 'analyze-style') {
    if (!configured) {
      return res.status(400).json({
        error: 'REDDIT_NOT_CONFIGURED',
        message: 'Reddit OAuth is not configured yet.',
      });
    }

    const [{ data: account }, { data: tokenRow }] = await Promise.all([
      supabaseAdmin
        .from('connected_accounts')
        .select('username, status')
        .eq('user_id', userId)
        .eq('platform', 'reddit')
        .maybeSingle(),
      supabaseAdmin
        .from('platform_tokens')
        .select('access_token, refresh_token, expires_at')
        .eq('user_id', userId)
        .eq('platform', 'reddit')
        .maybeSingle(),
    ]);

    if (!account || account.status !== 'connected' || !account.username || !tokenRow?.access_token) {
      return res.status(404).json({ error: 'NOT_CONNECTED', message: 'Connect your Reddit account first.' });
    }

    let accessToken = decryptToken(tokenRow.access_token) || '';
    const decryptedRefresh = decryptToken(tokenRow.refresh_token);
    if (!accessToken) {
      return res.status(401).json({ error: 'TOKEN_DECRYPT_FAILED', message: 'Reconnect your Reddit account.' });
    }
    const isExpired =
      tokenRow.expires_at && new Date(tokenRow.expires_at).getTime() - 60_000 < Date.now();

    if (isExpired && decryptedRefresh) {
      const refreshed = await exchangeRedditToken({
        clientId,
        clientSecret,
        grantParams: {
          grant_type: 'refresh_token',
          refresh_token: decryptedRefresh,
        },
      });
      if (refreshed.access_token) {
        accessToken = refreshed.access_token;
        await supabaseAdmin
          .from('platform_tokens')
          .update({
            access_token: encryptToken(accessToken),
            expires_at: refreshed.expires_in
              ? new Date(Date.now() + refreshed.expires_in * 1000).toISOString()
              : null,
            key_version: 1,
          })
          .eq('user_id', userId)
          .eq('platform', 'reddit');
      }
    }

    const commentsResp = await fetch(
      `https://oauth.reddit.com/user/${encodeURIComponent(account.username)}/comments?limit=25&sort=new`,
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'User-Agent': REDDIT_USER_AGENT,
        },
      },
    );

    if (!commentsResp.ok) {
      return res.status(502).json({ error: 'Could not fetch recent Reddit comments.' });
    }

    const json = (await commentsResp.json()) as {
      data?: { children?: Array<{ data?: { body?: string } }> };
    };
    const samples = (json.data?.children || [])
      .map((c) => c.data?.body?.trim() || '')
      .filter((text) => text.length >= 12 && text !== '[deleted]' && text !== '[removed]')
      .slice(0, 25);

    return res.status(200).json({
      username: account.username,
      samples,
    });
  }

  // 5. POST ?action=disconnect
  if (req.method === 'POST' && action === 'disconnect') {
    await Promise.all([
      supabaseAdmin
        .from('platform_tokens')
        .delete()
        .eq('user_id', userId)
        .eq('platform', 'reddit'),
      supabaseAdmin
        .from('connected_accounts')
        .update({ status: 'disconnected' })
        .eq('user_id', userId)
        .eq('platform', 'reddit'),
      supabaseAdmin
        .from('style_profiles')
        .update({ reddit_connected: false })
        .eq('user_id', userId),
    ]);

    return res.status(200).json({ disconnected: true });
  }

  return res.status(405).json({ error: 'Method or action not supported.' });
}
