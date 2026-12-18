import { supabase } from './supabase';

export type LinkedInSignalTier =
  | 'explicit_demand'
  | 'existing_pain'
  | 'competitor_dissatisfaction'
  | 'general_discussion';

export type LinkedInRecencyTier = '0_24h' | '1_3d' | '4_7d' | '8_30d' | 'unknown';

export type LinkedInOpportunityStatus =
  | 'new'
  | 'drafted'
  | 'connection_pending'
  | 'interested'
  | 'needs_review'
  | 'demo_requested'
  | 'not_interested'
  | 'converted'
  | 'skipped';

export interface LinkedInStartupContext {
  productId: string | null;
  productName: string;
  oneLiner: string;
  targetAudience: string;
  websiteUrl: string;
  goal: string;
  destinationUrl: string;
  tone: string;
  styleRule: string;
}

export interface LinkedInOpportunity {
  id: string;
  author_name: string;
  author_handle: string | null;
  profile_url: string | null;
  post_url: string;
  post_title: string | null;
  post_excerpt: string | null;
  signal_tier: LinkedInSignalTier;
  recency_tier: LinkedInRecencyTier;
  published_label: string | null;
  draft_comment: string | null;
  draft_connection_note: string | null;
  draft_dm: string | null;
  status: LinkedInOpportunityStatus;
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

async function parseJsonResponse<T>(resp: Response): Promise<T> {
  const json = (await resp.json().catch(() => ({}))) as T & { error?: string };
  if (!resp.ok) {
    throw new Error(json.error || `Request failed (${resp.status})`);
  }
  return json;
}

export async function listLinkedInOpportunities(): Promise<{
  startup: LinkedInStartupContext;
  suggested_queries: string[];
  opportunities: LinkedInOpportunity[];
}> {
  const resp = await authedFetch('/api/linkedin-leads?action=list');
  return parseJsonResponse(resp);
}

export async function findLinkedInOpportunities(query?: string): Promise<{
  startup: LinkedInStartupContext;
  suggested_queries: string[];
  added_count?: number;
  skipped_irrelevant?: number;
  warning?: string;
  opportunities: LinkedInOpportunity[];
}> {
  const resp = await authedFetch('/api/linkedin-leads?action=find', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query: query || '' }),
  });
  return parseJsonResponse(resp);
}

export async function assistLinkedInPost(params: {
  post_url: string;
  post_text: string;
  author_name?: string;
}): Promise<LinkedInOpportunity | null> {
  const resp = await authedFetch('/api/linkedin-leads?action=assist', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  const json = await parseJsonResponse<{ opportunity?: LinkedInOpportunity }>(resp);
  return json.opportunity || null;
}

export async function redraftLinkedInOpportunity(id: string): Promise<LinkedInOpportunity | null> {
  const resp = await authedFetch('/api/linkedin-leads?action=draft', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id }),
  });
  const json = await parseJsonResponse<{ opportunity?: LinkedInOpportunity }>(resp);
  return json.opportunity || null;
}

export async function updateLinkedInOpportunity(params: {
  id: string;
  draft_comment?: string;
  draft_connection_note?: string;
  draft_dm?: string;
  status?: LinkedInOpportunityStatus;
}): Promise<LinkedInOpportunity | null> {
  const resp = await authedFetch('/api/linkedin-leads?action=update', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  const json = await parseJsonResponse<{ opportunity?: LinkedInOpportunity }>(resp);
  return json.opportunity || null;
}

export async function generateLinkedInPost(theme: string): Promise<{ post_text: string }> {
  const resp = await authedFetch('/api/linkedin-leads?action=content', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ theme }),
  });
  return parseJsonResponse(resp);
}

export async function clearLinkedInOpportunities(): Promise<void> {
  const resp = await authedFetch('/api/linkedin-leads?action=clear', {
    method: 'POST',
  });
  await parseJsonResponse(resp);
}
