import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const rawUrl = (import.meta.env.VITE_SUPABASE_URL || '').trim();
const anonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim();

let normalizedUrl = '';
if (rawUrl) {
  try {
    normalizedUrl = new URL(rawUrl).origin;
  } catch {
    normalizedUrl = rawUrl;
  }
}

export const isSupabaseConfigured = Boolean(normalizedUrl && anonKey);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(normalizedUrl, anonKey)
  : null;
