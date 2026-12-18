import { supabase } from './supabase';

export interface RedditAccountHealth {
  connected: boolean;
  username: string | null;
  karma: number;
  accountAgeDays: number;
  warmupStage: 'cold' | 'warming' | 'ready';
  helpfulCount: number;
  promoCount: number;
  helpfulNeededForNextPromo: number;
  promoAllowedNow: boolean;
  cooldownMinutes: number;
  cooldownRemainingMinutes: number;
  nextUnlockTarget: string;
}

export interface RedditOpportunity {
  id: string;
  subreddit: string;
  external_id: string;
  title: string;
  body: string;
  author: string;
  url: string;
  intent_type: string;
  intent_score: number;
  compliance_status: 'permitted' | 'non_commercial_only' | 'megathread_only' | 'blocked';
  compliance_reason: string | null;
  reply_kind: 'helpful_only' | 'disclosed_mention' | 'megathread_mention';
  karma_eligible: boolean;
  draft_reply: string | null;
  status: 'new' | 'drafted' | 'posted' | 'skipped';
  published_at: string | null;
}

export interface SubredditRuleSummary {
  subreddit: string;
  allows_self_promo: boolean;
  allows_links: boolean;
  allows_ai_content: boolean;
  megathread_only: boolean;
  strictness_tier: 'open' | 'moderate' | 'strict';
  min_karma_estimate: number;
  min_age_days_estimate: number;
  rules_summary: string;
  source_url: string;
}

async function getAccessToken(): Promise<string> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) throw new Error('Please sign in first.');
  return token;
}

export async function listRedditOpportunities(): Promise<{
  accountHealth: RedditAccountHealth;
  opportunities: RedditOpportunity[];
  rules: SubredditRuleSummary[];
}> {
  const token = await getAccessToken();
  const resp = await fetch('/api/reddit-discover?action=list', {
    headers: { Authorization: `Bearer ${token}` },
  });
  const data = await resp.json();
  if (!resp.ok) throw new Error(data.error || 'Failed to load opportunities.');
  return data;
}

export async function scanRedditOpportunities(params?: {
  subreddits?: string[];
  keywords?: string[];
}): Promise<{
  accountHealth: RedditAccountHealth;
  scannedSubreddits: string[];
  keywords: string[];
  foundCount: number;
  rules: SubredditRuleSummary[];
  opportunities: RedditOpportunity[];
}> {
  const token = await getAccessToken();
  const resp = await fetch('/api/reddit-discover?action=scan', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(params || {}),
  });
  const data = await resp.json();
  if (!resp.ok) throw new Error(data.error || 'Failed to scan Reddit.');
  return data;
}

export async function updateRedditOpportunity(params: {
  id: string;
  status?: 'new' | 'drafted' | 'posted' | 'skipped';
  draft_reply?: string;
}): Promise<RedditOpportunity> {
  const token = await getAccessToken();
  const resp = await fetch('/api/reddit-discover?action=update', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(params),
  });
  const data = await resp.json();
  if (!resp.ok) throw new Error(data.error || 'Failed to update opportunity.');
  return data.opportunity;
}

export async function postRedditOpportunity(params: {
  id: string;
  draft_reply?: string;
}): Promise<{ posted?: boolean; requiresAssistedOpen?: boolean; url: string; replyText?: string; message?: string }> {
  const token = await getAccessToken();
  const resp = await fetch('/api/reddit-discover?action=post', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(params),
  });
  const data = await resp.json();
  if (!resp.ok) throw new Error(data.message || data.error || 'Failed to post reply.');
  return data;
}
