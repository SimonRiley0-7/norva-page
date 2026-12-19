import crypto from 'node:crypto';
import type { SupabaseClient } from '@supabase/supabase-js';
import { isSmtpConfigured, sendMail } from './_mailer.js';

export type TrackedPlatform = 'x' | 'linkedin' | 'instagram' | 'reddit' | 'ai' | 'wallet';

export type TrackedActionType =
  | 'x_retrieve'
  | 'x_normal_reply'
  | 'x_url_reply'
  | 'linkedin_search'
  | 'instagram_search'
  | 'instagram_places'
  | 'instagram_serper'
  | 'reddit_action'
  | 'ai_draft'
  | 'admin_grant'
  | 'recharge';

export interface PricingRateRow {
  action_type: string;
  platform: TrackedPlatform;
  label: string;
  customer_price_paise: number;
  api_cost_paise: number;
  pricing_version: number;
}

const DEFAULT_RATES: Record<string, PricingRateRow> = {
  x_retrieve: {
    action_type: 'x_retrieve',
    platform: 'x',
    label: 'X post/message retrieved via search/read',
    customer_price_paise: 135,
    api_cost_paise: 45,
    pricing_version: 1,
  },
  x_normal_reply: {
    action_type: 'x_normal_reply',
    platform: 'x',
    label: 'X normal post or reply',
    customer_price_paise: 450,
    api_cost_paise: 135,
    pricing_version: 1,
  },
  x_url_reply: {
    action_type: 'x_url_reply',
    platform: 'x',
    label: 'X post or reply with URL',
    customer_price_paise: 4500,
    api_cost_paise: 1800,
    pricing_version: 1,
  },
  linkedin_search: {
    action_type: 'linkedin_search',
    platform: 'linkedin',
    label: 'LinkedIn Google search',
    customer_price_paise: 27,
    api_cost_paise: 9,
    pricing_version: 1,
  },
  instagram_search: {
    action_type: 'instagram_search',
    platform: 'instagram',
    label: 'Instagram qualified lead (₹0.40 / lead)',
    customer_price_paise: 40,
    api_cost_paise: 0,
    pricing_version: 1,
  },
  instagram_places: {
    action_type: 'instagram_places',
    platform: 'instagram',
    label: 'Instagram Places business lookup',
    customer_price_paise: 27,
    api_cost_paise: 9,
    pricing_version: 1,
  },
  instagram_serper: {
    action_type: 'instagram_serper',
    platform: 'instagram',
    label: 'Instagram handle search fallback',
    customer_price_paise: 27,
    api_cost_paise: 9,
    pricing_version: 1,
  },
  reddit_action: {
    action_type: 'reddit_action',
    platform: 'reddit',
    label: 'Reddit discovery / reply action',
    customer_price_paise: 0,
    api_cost_paise: 0,
    pricing_version: 1,
  },
  ai_draft: {
    action_type: 'ai_draft',
    platform: 'ai',
    label: 'AI analysis / reply drafting (stored text)',
    customer_price_paise: 0,
    api_cost_paise: 0,
    pricing_version: 1,
  },
};

export interface WalletRow {
  user_id: string;
  purchased_balance_paise: number;
  promo_balance_paise: number;
  promo_expires_at: string;
  total_recharged_paise: number;
  total_spent_paise: number;
  total_api_cost_paise: number;
  budget_cap_paise?: number | null;
  budget_cap_baseline_spent_paise?: number;
}

export interface InstagramBudgetState {
  wallet_balance_paise: number;
  budget_cap_paise: number | null;
  cap_spent_paise: number;
  cap_remaining_paise: number | null;
  effective_available_paise: number;
  leads_remaining: number;
  wallet_leads_remaining: number;
}

export function computeInstagramBudget(wallet: WalletRow | null): InstagramBudgetState {
  const walletBalance = Math.max(0, wallet?.purchased_balance_paise ?? 0);
  const rawCap = wallet?.budget_cap_paise;
  const hasCap = typeof rawCap === 'number' && rawCap >= 0;
  const baseline = Math.max(0, wallet?.budget_cap_baseline_spent_paise ?? 0);
  const totalSpent = Math.max(0, wallet?.total_spent_paise ?? 0);
  const capSpent = hasCap ? Math.max(0, totalSpent - baseline) : 0;
  const capRemaining = hasCap ? Math.max(0, rawCap - capSpent) : null;
  const effectiveAvailable =
    capRemaining !== null ? Math.min(walletBalance, capRemaining) : walletBalance;

  return {
    wallet_balance_paise: walletBalance,
    budget_cap_paise: hasCap ? rawCap : null,
    cap_spent_paise: capSpent,
    cap_remaining_paise: capRemaining,
    effective_available_paise: effectiveAvailable,
    leads_remaining: Math.floor(effectiveAvailable / 40),
    wallet_leads_remaining: Math.floor(walletBalance / 40),
  };
}

export async function ensureUserWallet(
  supabaseAdmin: SupabaseClient,
  userId: string,
): Promise<WalletRow | null> {
  try {
    const { data: existing } = await supabaseAdmin
      .from('user_wallets')
      .select('*')
      .eq('user_id', userId)
      .maybeSingle();

    if (existing) return existing as WalletRow;

    const { data: created } = await supabaseAdmin
      .from('user_wallets')
      .insert({
        user_id: userId,
        purchased_balance_paise: 0,
        promo_balance_paise: 5000,
        promo_expires_at: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString(),
      })
      .select('*')
      .maybeSingle();

    return (created as WalletRow) || null;
  } catch {
    return null;
  }
}

export async function getActivePricingRate(
  supabaseAdmin: SupabaseClient,
  actionType: string,
): Promise<PricingRateRow> {
  try {
    const { data } = await supabaseAdmin
      .from('pricing_rates')
      .select('*')
      .eq('action_type', actionType)
      .maybeSingle();
    if (data) return data as PricingRateRow;
  } catch {
    // Fall back to defaults
  }
  return (
    DEFAULT_RATES[actionType] || {
      action_type: actionType,
      platform: 'ai',
      label: actionType,
      customer_price_paise: 0,
      api_cost_paise: 0,
      pricing_version: 1,
    }
  );
}

export async function hasSufficientCredits(
  supabaseAdmin: SupabaseClient,
  userId: string,
  actionType: TrackedActionType,
  quantity = 1,
): Promise<{ allowed: boolean; reason?: string }> {
  const wallet = await ensureUserWallet(supabaseAdmin, userId);
  if (!wallet) return { allowed: true }; // Graceful if schema not yet migrated

  const rate = await getActivePricingRate(supabaseAdmin, actionType);
  const needed = rate.customer_price_paise * Math.max(1, quantity);
  if (needed === 0) return { allowed: true };

  // PDF rule: no paid X URL actions on free trial credits alone
  if (actionType === 'x_url_reply' && wallet.purchased_balance_paise < needed) {
    return {
      allowed: false,
      reason: 'Paid X URL actions require purchased wallet credits (not allowed on free trial).',
    };
  }

  // Instagram Pilot packs are strictly paid-wallet + optional user budget cap
  if (actionType === 'instagram_search') {
    const budget = computeInstagramBudget(wallet);
    if (budget.wallet_balance_paise < needed) {
      return {
        allowed: false,
        reason: 'Your Instagram lead balance is exhausted (0 leads remaining). Top up on the Pricing page to continue.',
      };
    }
    if (budget.cap_remaining_paise !== null && budget.cap_remaining_paise < needed) {
      return {
        allowed: false,
        reason: `Your ₹${((budget.budget_cap_paise || 0) / 100).toFixed(2)} budget cap is exhausted (0 leads remaining under cap). Raise or clear your budget cap in the dashboard to continue.`,
      };
    }
    return { allowed: true };
  }

  const promoActive =
    wallet.promo_balance_paise > 0 && new Date(wallet.promo_expires_at).getTime() > Date.now();
  const available = wallet.purchased_balance_paise + (promoActive ? wallet.promo_balance_paise : 0);

  if (available < needed) {
    return {
      allowed: false,
      reason: `Insufficient wallet credits (need ₹${(needed / 100).toFixed(2)}, available ₹${(available / 100).toFixed(2)}).`,
    };
  }
  return { allowed: true };
}

export async function recordTrackedAction(
  supabaseAdmin: SupabaseClient,
  params: {
    userId: string;
    actionType: TrackedActionType;
    quantity?: number;
    executionStatus?: 'succeeded' | 'failed';
    actionId?: string;
    campaignId?: string | null;
    providerRequestId?: string | null;
    postOrConversationId?: string | null;
    overrideCustomerChargePaise?: number;
    metadata?: Record<string, unknown>;
  },
): Promise<void> {
  try {
    const qty = Math.max(0, Math.round(params.quantity ?? 1));
    const status = params.executionStatus || 'succeeded';
    const actionId = params.actionId || `${params.actionType}_${crypto.randomUUID()}`;

    // Idempotency guard: never charge or record the same action_id twice
    const { data: dup } = await supabaseAdmin
      .from('usage_ledger')
      .select('id')
      .eq('action_id', actionId)
      .maybeSingle();
    if (dup) return;

    const wallet = await ensureUserWallet(supabaseAdmin, params.userId);
    const rate = await getActivePricingRate(supabaseAdmin, params.actionType);

    const apiCostPaise = rate.api_cost_paise * qty;
    const customerChargePaise =
      status === 'succeeded'
        ? params.overrideCustomerChargePaise !== undefined
          ? params.overrideCustomerChargePaise
          : rate.customer_price_paise * qty
        : 0;

    let creditSource: 'promo' | 'purchased' | 'mixed' | 'none' = 'none';
    if (wallet && customerChargePaise > 0) {
      const promoActive =
        params.actionType !== 'instagram_search' &&
        wallet.promo_balance_paise > 0 &&
        new Date(wallet.promo_expires_at).getTime() > Date.now();
      const promoAvail = promoActive ? wallet.promo_balance_paise : 0;

      const fromPromo = Math.min(promoAvail, customerChargePaise);
      const remaining = customerChargePaise - fromPromo;
      const fromPurchased = Math.min(wallet.purchased_balance_paise, remaining);

      if (fromPromo > 0 && fromPurchased > 0) creditSource = 'mixed';
      else if (fromPromo > 0) creditSource = 'promo';
      else if (fromPurchased > 0) creditSource = 'purchased';

      await supabaseAdmin
        .from('user_wallets')
        .update({
          promo_balance_paise: Math.max(0, wallet.promo_balance_paise - fromPromo),
          purchased_balance_paise: Math.max(0, wallet.purchased_balance_paise - fromPurchased),
          total_spent_paise: wallet.total_spent_paise + customerChargePaise,
          total_api_cost_paise: wallet.total_api_cost_paise + apiCostPaise,
        })
        .eq('user_id', params.userId);
    } else if (wallet && apiCostPaise > 0) {
      // Failed action that still incurred provider API cost
      await supabaseAdmin
        .from('user_wallets')
        .update({
          total_api_cost_paise: wallet.total_api_cost_paise + apiCostPaise,
        })
        .eq('user_id', params.userId);
    }

    await supabaseAdmin.from('usage_ledger').insert({
      action_id: actionId,
      user_id: params.userId,
      campaign_id: params.campaignId || null,
      platform: rate.platform,
      action_type: params.actionType,
      quantity: qty,
      api_cost_paise: apiCostPaise,
      customer_charge_paise: customerChargePaise,
      credit_source: creditSource,
      pricing_version: rate.pricing_version,
      execution_status: status,
      provider_request_id: params.providerRequestId || null,
      post_or_conversation_id: params.postOrConversationId || null,
      metadata: params.metadata || {},
    });

    if (params.actionType === 'instagram_places' || params.actionType === 'instagram_serper') {
      void checkAndSendQuotaAlerts(supabaseAdmin, params.userId, params.actionType);
    }
  } catch {
    // Non-blocking if tracking tables are not yet created in Supabase
  }
}

async function sendAlertOnce(
  supabaseAdmin: SupabaseClient,
  userId: string,
  alertKey: string,
  subject: string,
  text: string,
): Promise<void> {
  if (!isSmtpConfigured()) return;

  const { data: already } = await supabaseAdmin
    .from('usage_ledger')
    .select('id')
    .eq('action_id', alertKey)
    .maybeSingle();
  if (already) return;

  const alertTo = (process.env.QUOTA_ALERT_TO || 'shivamwadatkar16@gmail.com').trim();
  await sendMail({
    to: alertTo,
    fromEmail: 'hello@meetnorva.com',
    replyTo: 'hello@meetnorva.com',
    subject,
    text,
  });

  await supabaseAdmin.from('usage_ledger').insert({
    action_id: alertKey,
    user_id: userId,
    platform: 'instagram',
    action_type: 'quota_alert',
    quantity: 0,
    api_cost_paise: 0,
    customer_charge_paise: 0,
    credit_source: 'none',
    pricing_version: 1,
    execution_status: 'succeeded',
    metadata: { alert_key: alertKey, to: alertTo },
  });
}

async function checkAndSendQuotaAlerts(
  supabaseAdmin: SupabaseClient,
  userId: string,
  actionType: 'instagram_places' | 'instagram_serper',
): Promise<void> {
  try {
    const now = new Date();
    const monthKey = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}`;

    if (actionType === 'instagram_places') {
      const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)).toISOString();
      const { data: rows } = await supabaseAdmin
        .from('usage_ledger')
        .select('quantity')
        .eq('action_type', 'instagram_places')
        .gte('created_at', monthStart);

      const used = (rows || []).reduce((sum, r) => sum + Number(r.quantity || 0), 0);
      const remaining = Math.max(0, 1000 - used);
      const threshold =
        used >= 1000 ? '100pct' : used >= 950 ? '95pct' : used >= 800 ? '80pct' : null;

      if (threshold) {
        await sendAlertOnce(
          supabaseAdmin,
          userId,
          `quota_alert_places_${monthKey}_${threshold}`,
          `[Norva Alert] Google Places Enterprise free quota: ${remaining} / 1,000 left (${monthKey})`,
          [
            `Hi Shivam,`,
            ``,
            `Your Google Places API Enterprise monthly free tier is running low:`,
            `- Used this month (${monthKey}): ${used} calls`,
            `- Free calls remaining: ${remaining} / 1,000`,
            ``,
            `After 1,000 calls/month, Google Places Enterprise bills per request.`,
            `View live usage: https://www.meetnorva.com/admin/instagram`,
          ].join('\n'),
        );
      }
    }

    if (actionType === 'instagram_serper') {
      const serperKey = (process.env.SERPER_API_KEY || '').trim();
      if (!serperKey) return;
      const resp = await fetch('https://google.serper.dev/account', {
        headers: { 'X-API-KEY': serperKey },
      });
      if (!resp.ok) return;
      const data = (await resp.json()) as { balance?: number; credits?: number };
      const balance = Number(data.balance ?? data.credits ?? 0);
      const threshold =
        balance <= 0 ? '0' : balance <= 100 ? '100' : balance <= 500 ? '500' : null;

      if (threshold) {
        await sendAlertOnce(
          supabaseAdmin,
          userId,
          `quota_alert_serper_${monthKey}_${threshold}`,
          `[Norva Alert] Serper API credits low: ${balance} searches remaining`,
          [
            `Hi Shivam,`,
            ``,
            `Your Serper API credit balance is running low:`,
            `- Credits remaining: ${balance} searches`,
            ``,
            `Top up Serper or check your Admin console: https://www.meetnorva.com/admin/instagram`,
          ].join('\n'),
        );
      }
    }
  } catch {
    // Never block user search on alert failure
  }
}
