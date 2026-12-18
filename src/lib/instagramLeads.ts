import { supabase } from './supabase';

export type InstagramLeadStatus =
  | 'new'
  | 'drafted'
  | 'sent'
  | 'replied'
  | 'interested'
  | 'signed_up'
  | 'onboarded'
  | 'not_interested'
  | 'skipped';

export interface InstagramCustomerSummary {
  price_per_search_paise: number;
  searches_used: number;
  searches_remaining: number;
  wallet_searches_remaining?: number;
  credit_used_paise: number;
  credit_remaining_paise: number;
  wallet_balance_paise?: number;
  budget_cap_paise?: number | null;
  cap_spent_paise?: number;
  cap_remaining_paise?: number | null;
  total_leads: number;
  drafted: number;
  sent: number;
  replied: number;
  interested: number;
  signed_up: number;
  onboarded: number;
  not_interested: number;
}

export interface WalletTransaction {
  id: string;
  action_id: string;
  platform: string;
  action_type: string;
  quantity: number;
  customer_charge_paise: number;
  credit_source: string;
  execution_status: string;
  metadata?: Record<string, unknown>;
  created_at: string;
}

export interface UserWalletState {
  wallet_balance_paise: number;
  budget_cap_paise: number | null;
  cap_spent_paise: number;
  cap_remaining_paise: number | null;
  effective_available_paise: number;
  leads_remaining: number;
  wallet_leads_remaining: number;
  total_recharged_paise: number;
  total_spent_paise: number;
  instagram_leads_used: number;
  instagram_spent_paise: number;
  transactions: WalletTransaction[];
}

export interface InstagramLead {
  id: string;
  name: string;
  handle: string;
  instagram_url: string;
  category: string | null;
  city: string | null;
  bio: string | null;
  contact: string | null;
  draft_dm: string | null;
  status: InstagramLeadStatus;
  stage_timestamps?: Record<string, string>;
  outcome_verified?: boolean;
  source_query: string | null;
  created_at: string;
}

async function getAccessToken(forceRefresh = false): Promise<string> {
  if (!supabase) throw new Error('Supabase is not configured.');
  if (forceRefresh) {
    const { data: refreshed } = await supabase.auth.refreshSession();
    if (refreshed.session?.access_token) return refreshed.session.access_token;
  }
  const { data } = await supabase.auth.getSession();
  const session = data.session;
  if (!session) throw new Error('Please sign in first.');

  const isExpiring =
    typeof session.expires_at === 'number' && session.expires_at * 1000 - 60_000 < Date.now();
  if (isExpiring) {
    const { data: refreshed } = await supabase.auth.refreshSession();
    if (refreshed.session?.access_token) return refreshed.session.access_token;
  }
  return session.access_token;
}

async function authedFetch(url: string, init?: RequestInit): Promise<Response> {
  let token = await getAccessToken(false);
  let resp = await fetch(url, {
    ...init,
    headers: {
      ...(init?.headers || {}),
      Authorization: `Bearer ${token}`,
    },
  });
  if (resp.status === 401) {
    token = await getAccessToken(true);
    resp = await fetch(url, {
      ...init,
      headers: {
        ...(init?.headers || {}),
        Authorization: `Bearer ${token}`,
      },
    });
  }
  return resp;
}

export async function listInstagramLeads(): Promise<{
  leads: InstagramLead[];
  summary?: InstagramCustomerSummary;
}> {
  const resp = await authedFetch('/api/instagram-leads?action=list');
  const data = await resp.json();
  if (!resp.ok) throw new Error(data.error || 'Failed to load Instagram leads.');
  return { leads: data.leads || [], summary: data.summary };
}

export async function findInstagramLeads(params: {
  niche: string;
  city: string;
}): Promise<{
  source: string;
  filteredOut: number;
  foundCount: number;
  leads: InstagramLead[];
  summary?: InstagramCustomerSummary;
}> {
  const resp = await authedFetch('/api/instagram-leads?action=find', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  const data = await resp.json();
  if (!resp.ok) throw new Error(data.error || 'Failed to find Instagram leads.');
  return data;
}

export async function regenerateInstagramDraft(id: string): Promise<InstagramLead> {
  const resp = await authedFetch('/api/instagram-leads?action=draft', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id }),
  });
  const data = await resp.json();
  if (!resp.ok) throw new Error(data.error || 'Failed to draft DM.');
  return data.lead;
}

export async function updateInstagramLead(params: {
  id: string;
  draft_dm?: string;
  status?: InstagramLeadStatus;
  verified?: boolean;
}): Promise<InstagramLead> {
  const resp = await authedFetch('/api/instagram-leads?action=update', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  const data = await resp.json();
  if (!resp.ok) throw new Error(data.error || 'Failed to update lead.');
  return data.lead;
}

export async function clearInstagramLeads(): Promise<void> {
  const resp = await authedFetch('/api/instagram-leads?action=clear', {
    method: 'POST',
  });
  if (!resp.ok) {
    const data = await resp.json();
    throw new Error(data.error || 'Failed to clear leads.');
  }
}

export async function getUserWallet(): Promise<UserWalletState> {
  const resp = await authedFetch('/api/razorpay?action=wallet');
  const data = await resp.json();
  if (!resp.ok) throw new Error(data.error || 'Failed to load wallet.');
  return data.wallet;
}

export async function setUserBudgetCap(budgetCapInr: number | null): Promise<UserWalletState> {
  const resp = await authedFetch('/api/razorpay?action=set-cap', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ budget_cap_inr: budgetCapInr }),
  });
  const data = await resp.json();
  if (!resp.ok) throw new Error(data.error || 'Failed to update budget cap.');
  return data.wallet;
}

export async function createRazorpayOrder(amountInr: number): Promise<{
  order_id: string;
  amount_paise: number;
  currency: string;
  key_id: string;
  pack_inr: number;
  leads: number;
}> {
  const resp = await authedFetch('/api/razorpay?action=create-order', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ amount_inr: amountInr }),
  });
  const data = await resp.json();
  if (!resp.ok) throw new Error(data.error || 'Failed to initialize Razorpay order.');
  return data;
}

export async function verifyRazorpayPayment(params: {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}): Promise<{
  verified: boolean;
  credited_paise?: number;
  leads_credited?: number;
  wallet: UserWalletState;
}> {
  const resp = await authedFetch('/api/razorpay?action=verify-payment', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  const data = await resp.json();
  if (!resp.ok) throw new Error(data.error || 'Payment verification failed.');
  return data;
}
