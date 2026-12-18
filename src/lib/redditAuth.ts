import { supabase } from './supabase';

export interface RedditConnectionStatus {
  configured: boolean;
  connected: boolean;
  username: string | null;
  avatarUrl: string | null;
  karma: number | null;
  accountAgeDays: number | null;
  connectedAt: string | null;
}

async function getAccessToken(): Promise<string | null> {
  if (!supabase) return null;
  const { data } = await supabase.auth.getSession();
  return data.session?.access_token ?? null;
}

export async function getRedditStatus(): Promise<RedditConnectionStatus> {
  const token = await getAccessToken();
  if (!token) {
    return {
      configured: false,
      connected: false,
      username: null,
      avatarUrl: null,
      karma: null,
      accountAgeDays: null,
      connectedAt: null,
    };
  }

  const resp = await fetch('/api/reddit-auth?action=status', {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!resp.ok) {
    throw new Error('Failed to check Reddit connection status.');
  }
  return (await resp.json()) as RedditConnectionStatus;
}

export async function startRedditConnect(step = 5): Promise<{ authUrl?: string; error?: string; message?: string }> {
  const token = await getAccessToken();
  if (!token) {
    return { error: 'UNAUTHENTICATED', message: 'Please sign in first.' };
  }

  const resp = await fetch('/api/reddit-auth?action=connect', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ returnTo: '/app', step }),
  });

  const data = (await resp.json()) as { authUrl?: string; error?: string; message?: string };
  if (!resp.ok) {
    return { error: data.error || 'CONNECT_FAILED', message: data.message || 'Could not start Reddit OAuth.' };
  }
  return data;
}

export async function analyzeRedditStyle(): Promise<{ username: string; samples: string[] }> {
  const token = await getAccessToken();
  if (!token) {
    throw new Error('Please sign in first.');
  }

  const resp = await fetch('/api/reddit-auth?action=analyze-style', {
    headers: { Authorization: `Bearer ${token}` },
  });
  const data = (await resp.json()) as { username?: string; samples?: string[]; error?: string; message?: string };
  if (!resp.ok) {
    throw new Error(data.message || data.error || 'Could not analyze Reddit style.');
  }
  return {
    username: data.username || '',
    samples: data.samples || [],
  };
}

export async function disconnectReddit(): Promise<void> {
  const token = await getAccessToken();
  if (!token) return;
  await fetch('/api/reddit-auth?action=disconnect', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
  });
}
