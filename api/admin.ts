import crypto from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { createClient } from '@supabase/supabase-js';

interface VercelRequest extends IncomingMessage {
  body?: Record<string, unknown> | string;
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
  const payload = Buffer.from(
    JSON.stringify({ exp, nonce: crypto.randomBytes(8).toString('hex') }),
  ).toString('base64url');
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

function parseBody(body: VercelRequest['body']): Record<string, unknown> {
  if (!body) return {};
  if (typeof body === 'string') {
    try {
      return JSON.parse(body) as Record<string, unknown>;
    } catch {
      return {};
    }
  }
  return body;
}

async function fetchLiveSerperBalance(): Promise<number | null> {
  const serperKey = (process.env.SERPER_API_KEY || '').trim();
  if (!serperKey) return null;
  try {
    const resp = await fetch('https://google.serper.dev/account', {
      headers: { 'X-API-KEY': serperKey },
    });
    if (!resp.ok) return null;
    const json = (await resp.json()) as { balance?: number };
    return typeof json.balance === 'number' ? json.balance : null;
  } catch {
    return null;
  }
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
    const rawSupaUrl = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim();
    const supaServiceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
    const supaLockClient =
      rawSupaUrl && supaServiceKey
        ? createClient(new URL(rawSupaUrl).origin, supaServiceKey, {
            auth: { persistSession: false, autoRefreshToken: false },
          })
        : null;

    let record: { count: number; resetAt: number } | undefined = failedAttempts.get(ip);
    if (supaLockClient) {
      try {
        const { data: dbRec } = await supaLockClient
          .from('admin_login_attempts')
          .select('fail_count, reset_at')
          .eq('ip', ip)
          .maybeSingle();
        if (dbRec) {
          record = {
            count: Number(dbRec.fail_count || 0),
            resetAt: new Date(dbRec.reset_at).getTime(),
          };
        }
      } catch {
        // Fall back to in-memory map if table not migrated yet
      }
    }

    if (record && record.resetAt > now && record.count >= MAX_ATTEMPTS) {
      const waitMins = Math.ceil((record.resetAt - now) / 60000);
      return res.status(429).json({
        error: `Too many failed attempts. Try again in ${waitMins} minute(s).`,
      });
    }

    const parsed = parseBody(req.body);
    const submitted = String(parsed.password || '');

    if (!submitted || !timingSafeMatch(submitted, adminPassword)) {
      const activeWindow = Boolean(record && record.resetAt > now);
      const nextCount = activeWindow && record ? record.count + 1 : 1;
      const nextResetAt = activeWindow && record ? record.resetAt : now + LOCKOUT_MS;
      failedAttempts.set(ip, { count: nextCount, resetAt: nextResetAt });

      if (supaLockClient) {
        try {
          await supaLockClient.from('admin_login_attempts').upsert(
            {
              ip,
              fail_count: nextCount,
              reset_at: new Date(nextResetAt).toISOString(),
            },
            { onConflict: 'ip' },
          );
        } catch {
          // Non-blocking
        }
      }
      return res.status(401).json({ error: 'Invalid admin password.' });
    }

    failedAttempts.delete(ip);
    if (supaLockClient) {
      try {
        await supaLockClient.from('admin_login_attempts').delete().eq('ip', ip);
      } catch {
        // Non-blocking
      }
    }
    const token = signSession(secret);
    res.setHeader('Set-Cookie', buildCookie(token, Math.floor(SESSION_TTL_MS / 1000)));
    return res.status(200).json({ ok: true });
  }

  // All other routes require a valid signed HttpOnly session cookie
  if (!verifySession(req.headers.cookie, secret)) {
    return res.status(401).json({ authenticated: false, error: 'Unauthorized' });
  }

  const rawSupabaseUrl = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim();
  const supabaseUrl = rawSupabaseUrl ? new URL(rawSupabaseUrl).origin : '';
  const serviceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();

  if (!supabaseUrl || !serviceKey) {
    return res.status(503).json({ error: 'Supabase is not configured.' });
  }

  const supabaseAdmin = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  // POST ?action=update_rate -> live-configurable pricing without redeploy
  if (req.method === 'POST' && action === 'update_rate') {
    const body = parseBody(req.body);
    const actionType = String(body.action_type || '').trim();
    const customerPrice = Math.max(0, Math.round(Number(body.customer_price_paise || 0)));
    const apiCost = Math.max(0, Math.round(Number(body.api_cost_paise || 0)));

    if (!actionType) {
      return res.status(400).json({ error: 'Missing action_type.' });
    }

    const { data: existing } = await supabaseAdmin
      .from('pricing_rates')
      .select('pricing_version')
      .eq('action_type', actionType)
      .maybeSingle();

    const nextVersion = (existing?.pricing_version || 1) + 1;
    const { data: updated, error } = await supabaseAdmin
      .from('pricing_rates')
      .update({
        customer_price_paise: customerPrice,
        api_cost_paise: apiCost,
        pricing_version: nextVersion,
        updated_at: new Date().toISOString(),
      })
      .eq('action_type', actionType)
      .select('*')
      .maybeSingle();

    if (error) return res.status(500).json({ error: error.message });
    return res.status(200).json({ rate: updated });
  }

  // POST ?action=adjust_wallet -> admin grants/adjusts purchased or promo credits for any user
  if (req.method === 'POST' && action === 'adjust_wallet') {
    const body = parseBody(req.body);
    const userId = String(body.user_id || '').trim();
    const bucket = body.bucket === 'promo' ? 'promo' : 'purchased';
    const amountPaise = Math.round(Number(body.amount_paise || 0));
    const note = typeof body.note === 'string' ? body.note.trim() : 'Admin wallet adjustment';

    if (!UUID_RE.test(userId) || amountPaise === 0) {
      return res.status(400).json({ error: 'Valid user_id and non-zero amount_paise required.' });
    }

    const { data: existing } = await supabaseAdmin
      .from('user_wallets')
      .select('*')
      .eq('user_id', userId)
      .maybeSingle();

    const purchased = existing?.purchased_balance_paise ?? 0;
    const promo = existing?.promo_balance_paise ?? 5000;
    const totalRecharged = existing?.total_recharged_paise ?? 0;

    const nextPurchased =
      bucket === 'purchased' ? Math.max(0, purchased + amountPaise) : purchased;
    const nextPromo = bucket === 'promo' ? Math.max(0, promo + amountPaise) : promo;

    const { data: wallet, error: wErr } = await supabaseAdmin
      .from('user_wallets')
      .upsert(
        {
          user_id: userId,
          purchased_balance_paise: nextPurchased,
          promo_balance_paise: nextPromo,
          promo_expires_at:
            bucket === 'promo' && amountPaise > 0
              ? new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString()
              : existing?.promo_expires_at ||
                new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString(),
          total_recharged_paise:
            bucket === 'purchased' && amountPaise > 0
              ? totalRecharged + amountPaise
              : totalRecharged,
        },
        { onConflict: 'user_id' },
      )
      .select('*')
      .maybeSingle();

    if (wErr) return res.status(500).json({ error: wErr.message });

    await supabaseAdmin.from('usage_ledger').insert({
      action_id: `admin_grant_${crypto.randomUUID()}`,
      user_id: userId,
      platform: 'wallet',
      action_type: bucket === 'purchased' && amountPaise > 0 ? 'recharge' : 'admin_grant',
      quantity: 1,
      api_cost_paise: 0,
      customer_charge_paise: 0,
      credit_source: bucket,
      pricing_version: 1,
      execution_status: 'succeeded',
      metadata: { amount_paise: amountPaise, bucket, note },
    });

    return res.status(200).json({ wallet });
  }

  // GET /api/admin -> full financials, per-user usage, ledger, pricing & waitlist/contacts
  if (req.method === 'GET') {
    const daysParam = urlObj.searchParams.get('days') || '30';
    const sinceIso =
      daysParam === 'all'
        ? null
        : new Date(Date.now() - Math.max(1, Number(daysParam) || 30) * 86400 * 1000).toISOString();

    let ledgerQuery = supabaseAdmin
      .from('usage_ledger')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(500);
    if (sinceIso) ledgerQuery = ledgerQuery.gte('created_at', sinceIso);

    let visitsQuery = supabaseAdmin
      .from('website_visits')
      .select('visitor_hash, referrer_source, path, created_at')
      .order('created_at', { ascending: false })
      .limit(5000);
    if (sinceIso) visitsQuery = visitsQuery.gte('created_at', sinceIso);

    const [
      waitlistRes,
      contactRes,
      profilesRes,
      walletsRes,
      pricingRes,
      ledgerRes,
      igLeadsRes,
      visitsRes,
      serperBalance,
    ] = await Promise.all([
      supabaseAdmin.from('waitlist').select('*').order('created_at', { ascending: false }).limit(500),
      supabaseAdmin
        .from('contact_messages')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(500),
      supabaseAdmin.from('profiles').select('id, full_name, email, created_at').limit(500),
      supabaseAdmin.from('user_wallets').select('*').limit(500),
      supabaseAdmin.from('pricing_rates').select('*').order('platform', { ascending: true }),
      ledgerQuery,
      supabaseAdmin.from('instagram_leads').select('user_id, status').limit(2000),
      visitsQuery,
      fetchLiveSerperBalance(),
    ]);

    if (waitlistRes.error || contactRes.error) {
      return res.status(502).json({ error: 'Failed to load data from Supabase.' });
    }

    const profiles = (profilesRes.data || []) as Array<{
      id: string;
      full_name: string | null;
      email: string | null;
      created_at: string;
    }>;
    const wallets = (walletsRes.data || []) as Array<{
      user_id: string;
      purchased_balance_paise: number;
      promo_balance_paise: number;
      promo_expires_at: string;
      total_recharged_paise: number;
      total_spent_paise: number;
      total_api_cost_paise: number;
      updated_at: string;
    }>;
    const ledgerRows = (ledgerRes.data || []) as Array<{
      id: string;
      action_id: string;
      user_id: string;
      campaign_id: string | null;
      platform: string;
      action_type: string;
      quantity: number;
      api_cost_paise: number;
      customer_charge_paise: number;
      credit_source: string;
      pricing_version: number;
      execution_status: string;
      provider_request_id: string | null;
      post_or_conversation_id: string | null;
      metadata: Record<string, unknown>;
      created_at: string;
    }>;
    const igRows = (igLeadsRes.data || []) as Array<{ user_id: string; status: string }>;

    const profileMap = new Map(profiles.map((p) => [p.id, p]));
    const walletMap = new Map(wallets.map((w) => [w.user_id, w]));

    const igCounts = new Map<string, { total: number; sent: number }>();
    for (const row of igRows) {
      const cur = igCounts.get(row.user_id) || { total: 0, sent: 0 };
      cur.total += 1;
      if (row.status === 'sent') cur.sent += 1;
      igCounts.set(row.user_id, cur);
    }

    let consumedCreditsPaise = 0;
    let actualApiCostPaise = 0;
    let trialExpensesPaise = 0;
    let failedActionsCount = 0;
    let totalCreditsUsedCount = 0;
    let placesCallsCount = 0;
    let igSearchesCount = 0;
    let igMissingHandles = 0;
    let igRejectedCount = 0;

    const platformAgg = new Map<
      string,
      {
        platform: string;
        charged_paise: number;
        api_cost_paise: number;
        actions_count: number;
        quantity_total: number;
      }
    >();

    const userAgg = new Map<
      string,
      {
        charged_paise: number;
        api_cost_paise: number;
        actions_count: number;
        instagram_calls: number;
        linkedin_calls: number;
        ai_calls: number;
        last_active_at: string | null;
      }
    >();

    for (const row of ledgerRows) {
      if (row.platform === 'wallet') continue;

      if (row.execution_status === 'failed') failedActionsCount += 1;
      consumedCreditsPaise += row.customer_charge_paise;
      actualApiCostPaise += row.api_cost_paise;
      if (row.credit_source === 'promo') trialExpensesPaise += row.api_cost_paise;
      if (row.execution_status === 'succeeded' && row.customer_charge_paise > 0) {
        totalCreditsUsedCount += row.quantity;
      }
      if (row.action_type === 'instagram_places') {
        placesCallsCount += row.quantity;
      }
      if (
        (row.action_type === 'instagram_search' ||
          (row.action_type === 'instagram_places' && row.customer_charge_paise > 0)) &&
        row.execution_status === 'succeeded'
      ) {
        igSearchesCount += row.action_type === 'instagram_search' ? row.quantity : 1;
        igMissingHandles += Number(row.metadata?.missing_handles || 0);
        igRejectedCount +=
          Number(row.metadata?.duplicates_rejected || 0) +
          Number(row.metadata?.irrelevant_rejected || 0);
      }

      const pCur = platformAgg.get(row.platform) || {
        platform: row.platform,
        charged_paise: 0,
        api_cost_paise: 0,
        actions_count: 0,
        quantity_total: 0,
      };
      pCur.charged_paise += row.customer_charge_paise;
      pCur.api_cost_paise += row.api_cost_paise;
      pCur.actions_count += 1;
      pCur.quantity_total += row.quantity;
      platformAgg.set(row.platform, pCur);

      const uCur = userAgg.get(row.user_id) || {
        charged_paise: 0,
        api_cost_paise: 0,
        actions_count: 0,
        instagram_calls: 0,
        linkedin_calls: 0,
        ai_calls: 0,
        last_active_at: null,
      };
      uCur.charged_paise += row.customer_charge_paise;
      uCur.api_cost_paise += row.api_cost_paise;
      uCur.actions_count += 1;
      if (row.platform === 'instagram') uCur.instagram_calls += row.quantity;
      if (row.platform === 'linkedin') uCur.linkedin_calls += row.quantity;
      if (row.platform === 'ai') uCur.ai_calls += row.quantity;
      if (!uCur.last_active_at || row.created_at > uCur.last_active_at) {
        uCur.last_active_at = row.created_at;
      }
      userAgg.set(row.user_id, uCur);
    }

    const totalPurchasedRemainingPaise = wallets.reduce(
      (sum, w) => sum + w.purchased_balance_paise,
      0,
    );
    const totalPromoRemainingPaise =
      wallets.length > 0
        ? wallets.reduce((sum, w) => sum + w.promo_balance_paise, 0)
        : profiles.length * 5000;
    const apiContributionPaise = consumedCreditsPaise - actualApiCostPaise;
    const marginPct =
      consumedCreditsPaise > 0
        ? Number(((apiContributionPaise / consumedCreditsPaise) * 100).toFixed(2))
        : 0;

    const allUserIds = new Set<string>([
      ...profiles.map((p) => p.id),
      ...wallets.map((w) => w.user_id),
      ...userAgg.keys(),
    ]);

    const users = [...allUserIds].map((uid) => {
      const p = profileMap.get(uid);
      const w = walletMap.get(uid);
      const u = userAgg.get(uid);
      const ig = igCounts.get(uid) || { total: 0, sent: 0 };
      const charged = u?.charged_paise ?? 0;
      const apiCost = u?.api_cost_paise ?? 0;

      return {
        user_id: uid,
        email: p?.email || uid.slice(0, 8),
        full_name: p?.full_name || 'Founder',
        purchased_balance_paise: w?.purchased_balance_paise ?? 0,
        promo_balance_paise: w?.promo_balance_paise ?? 0,
        promo_expires_at: w?.promo_expires_at || null,
        total_recharged_paise: w?.total_recharged_paise ?? 0,
        budget_cap_paise: (w as { budget_cap_paise?: number | null } | undefined)?.budget_cap_paise ?? null,
        charged_paise: charged,
        api_cost_paise: apiCost,
        contribution_paise: charged - apiCost,
        actions_count: u?.actions_count ?? 0,
        instagram_calls: u?.instagram_calls ?? 0,
        instagram_leads_saved: ig.total,
        instagram_dms_sent: ig.sent,
        linkedin_calls: u?.linkedin_calls ?? 0,
        ai_calls: u?.ai_calls ?? 0,
        last_active_at: u?.last_active_at || p?.created_at || null,
      };
    });

    const platformBreakdown = [...platformAgg.values()].map((p) => ({
      ...p,
      contribution_paise: p.charged_paise - p.api_cost_paise,
      margin_pct:
        p.charged_paise > 0
          ? Number((((p.charged_paise - p.api_cost_paise) / p.charged_paise) * 100).toFixed(2))
          : 0,
    }));

    const enrichedLedger = ledgerRows.slice(0, 250).map((row) => {
      const p = profileMap.get(row.user_id);
      return {
        ...row,
        user_email: p?.email || row.user_id.slice(0, 8),
        user_name: p?.full_name || 'Founder',
      };
    });

    const totalRechargedPaise = wallets.reduce((sum, w) => sum + w.total_recharged_paise, 0);
    const totalIgLeads = igRows.length;
    const deliveredLeadsCount = igSearchesCount > 0 ? igSearchesCount : totalIgLeads;
    const discoveryEfficiency =
      igSearchesCount > 0 ? Number((totalIgLeads / igSearchesCount).toFixed(2)) : 0;
    const costPerLeadCustomerPaise =
      deliveredLeadsCount > 0 ? Math.round(consumedCreditsPaise / deliveredLeadsCount) : 0;
    const costPerLeadInternalPaise =
      deliveredLeadsCount > 0 ? Math.round(actualApiCostPaise / deliveredLeadsCount) : 0;

    const visitRows = (visitsRes.data || []) as Array<{
      visitor_hash: string;
      referrer_source: string;
      path: string;
      created_at: string;
    }>;
    const seenVisitorsBySource = new Map<string, string>();
    for (const v of visitRows) {
      if (!seenVisitorsBySource.has(v.visitor_hash)) {
        seenVisitorsBySource.set(v.visitor_hash, v.referrer_source || 'direct');
      }
    }
    const sourceCounts = new Map<string, number>();
    for (const src of seenVisitorsBySource.values()) {
      sourceCounts.set(src, (sourceCounts.get(src) || 0) + 1);
    }
    const visitSources = [...sourceCounts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([source, count]) => ({ source, count }));

    return res.status(200).json({
      authenticated: true,
      waitlist: waitlistRes.data || [],
      contacts: contactRes.data || [],
      website_visits: (visitsRes.data || []).slice(0, 200),
      summary: {
        unique_website_visits: seenVisitorsBySource.size,
        visit_sources: visitSources,
        total_recharged_paise: totalRechargedPaise,
        consumed_credits_paise: consumedCreditsPaise,
        actual_api_cost_paise: actualApiCostPaise,
        api_contribution_paise: apiContributionPaise,
        margin_pct: marginPct,
        total_purchased_remaining_paise: totalPurchasedRemainingPaise,
        total_promo_remaining_paise: totalPromoRemainingPaise,
        trial_expenses_paise: trialExpensesPaise,
        failed_actions_count: failedActionsCount,
        total_actions: ledgerRows.filter((r) => r.platform !== 'wallet').length,
        total_credits_used: totalCreditsUsedCount,
        places_calls_count: placesCallsCount,
        live_serper_balance: serperBalance,
        live_serper_used: serperBalance !== null ? Math.max(0, 2500 - serperBalance) : null,
        ig_searches_count: igSearchesCount,
        ig_total_leads: totalIgLeads,
        ig_missing_handles: igMissingHandles,
        ig_rejected_count: igRejectedCount,
        discovery_efficiency: discoveryEfficiency,
        cost_per_lead_customer_paise: costPerLeadCustomerPaise,
        cost_per_lead_internal_paise: costPerLeadInternalPaise,
      },
      platform_breakdown: platformBreakdown,
      users,
      ledger: enrichedLedger,
      pricing: pricingRes.data || [],
    });
  }

  if (req.method === 'DELETE') {
    const parsed = parseBody(req.body);
    const table = parsed.table;
    const id = String(parsed.id || '');

    if ((table !== 'waitlist' && table !== 'contact_messages') || !UUID_RE.test(id)) {
      return res.status(400).json({ error: 'Invalid table or ID.' });
    }

    const { error: delErr } = await supabaseAdmin.from(table).delete().eq('id', id);
    if (delErr) return res.status(502).json({ error: 'Failed to delete record.' });
    return res.status(200).json({ ok: true });
  }

  res.setHeader('Allow', 'GET, POST, DELETE');
  return res.status(405).json({ error: 'Method not allowed' });
}
