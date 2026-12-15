import type {
  OnboardingData,
  OnboardingGoal,
  OnboardingPlatform,
  OnboardingTone,
} from '../components/onboarding/OnboardingWizard';
import type { StyleFingerprint } from './styleAnalyzer';
import { supabase } from './supabase';

export function getOnboardingStorageKey(userId: string) {
  return `norva_onboarding_${userId}`;
}

function readLocalWorkspace(userId: string): OnboardingData | null {
  try {
    const raw = localStorage.getItem(getOnboardingStorageKey(userId));
    return raw ? (JSON.parse(raw) as OnboardingData) : null;
  } catch {
    return null;
  }
}

function writeLocalWorkspace(userId: string, data: OnboardingData) {
  try {
    localStorage.setItem(getOnboardingStorageKey(userId), JSON.stringify(data));
  } catch {
    // Ignore storage quota errors
  }
}

/**
 * Loads the user's product, active campaign, style profile, and latest rule from Supabase.
 * Falls back gracefully to localStorage if tables haven't been created yet.
 */
export async function loadWorkspaceFromSupabase(
  userId: string,
): Promise<OnboardingData | null> {
  if (!supabase) return readLocalWorkspace(userId);

  try {
    const [prodRes, campRes, styleRes, ruleRes] = await Promise.all([
      supabase
        .from('products')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle(),
      supabase
        .from('campaigns')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle(),
      supabase
        .from('style_profiles')
        .select('*')
        .eq('user_id', userId)
        .maybeSingle(),
      supabase
        .from('style_rules')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle(),
    ]);

    if (prodRes.error || !prodRes.data) {
      return readLocalWorkspace(userId);
    }

    const prod = prodRes.data;
    const camp = campRes.data;
    const style = styleRes.data;
    const rule = ruleRes.data;

    const merged: OnboardingData = {
      productName: prod.name || 'Norva',
      productLogo: prod.logo_data_url || undefined,
      productUrl: prod.website_url || '',
      oneLiner: prod.one_liner || '',
      audience: prod.target_audience || '',
      goal: (camp?.goal as OnboardingGoal) || 'waitlist',
      customGoal: camp?.custom_goal || '',
      destinationUrl: camp?.destination_url || prod.website_url || '',
      platforms: (camp?.platforms as OnboardingPlatform[]) || ['reddit', 'x'],
      durationDays: camp?.duration_days || 14,
      customStartDate: camp?.custom_start_date || undefined,
      customEndDate: camp?.custom_end_date || undefined,
      pacing: (camp?.pacing_mode as 'conservative' | 'standard') || 'conservative',
      tone: (style?.tone_preset as OnboardingTone) || 'casual',
      redditConnected: Boolean(style?.reddit_connected),
      pastedSamples: style?.pasted_samples || '',
      uploadedFileName: style?.uploaded_file_name || '',
      styleFingerprint: (style?.extracted_fingerprint as StyleFingerprint | null) || undefined,
      styleRule: rule?.rule_text || '',
    };

    writeLocalWorkspace(userId, merged);
    return merged;
  } catch {
    return readLocalWorkspace(userId);
  }
}

/**
 * Persists onboarding setup into Supabase (`products`, `campaigns`, `style_profiles`, `style_rules`)
 * and mirrors to localStorage.
 */
export async function saveOnboardingToSupabase(
  userId: string,
  data: OnboardingData,
): Promise<{ ok: boolean; error?: string }> {
  writeLocalWorkspace(userId, data);

  if (!supabase) return { ok: true };

  try {
    // 1. Check if user already has a product; update latest or insert new
    const { data: existingProd } = await supabase
      .from('products')
      .select('id')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    let productId = existingProd?.id as string | undefined;

    if (productId) {
      const { error: updErr } = await supabase
        .from('products')
        .update({
          name: data.productName,
          logo_data_url: data.productLogo || null,
          website_url: data.productUrl || null,
          one_liner: data.oneLiner,
          target_audience: data.audience || null,
        })
        .eq('id', productId);
      if (updErr) return { ok: false, error: updErr.message };
    } else {
      const { data: insertedProd, error: insErr } = await supabase
        .from('products')
        .insert({
          user_id: userId,
          name: data.productName,
          logo_data_url: data.productLogo || null,
          website_url: data.productUrl || null,
          one_liner: data.oneLiner,
          target_audience: data.audience || null,
        })
        .select('id')
        .single();
      if (insErr) return { ok: false, error: insErr.message };
      productId = insertedProd.id;
    }

    // 2. Upsert active campaign for this product
    const { data: existingCamp } = await supabase
      .from('campaigns')
      .select('id')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    const campaignPayload = {
      user_id: userId,
      product_id: productId,
      goal: data.goal,
      custom_goal: data.goal === 'custom' ? data.customGoal || null : null,
      destination_url: data.destinationUrl || null,
      platforms: data.platforms,
      duration_days: data.durationDays,
      custom_start_date: data.customStartDate || null,
      custom_end_date: data.customEndDate || null,
      pacing_mode: 'auto',
      status: 'active',
    };

    if (existingCamp?.id) {
      const { error: campErr } = await supabase
        .from('campaigns')
        .update(campaignPayload)
        .eq('id', existingCamp.id);
      if (campErr) return { ok: false, error: campErr.message };
    } else {
      const { error: campErr } = await supabase.from('campaigns').insert(campaignPayload);
      if (campErr) return { ok: false, error: campErr.message };
    }

    // 3. Upsert style_profiles (unique per user_id)
    const { error: styleErr } = await supabase.from('style_profiles').upsert(
      {
        user_id: userId,
        tone_preset: data.tone,
        reddit_connected: data.redditConnected,
        pasted_samples: data.pastedSamples || null,
        uploaded_file_name: data.uploadedFileName || null,
        extracted_fingerprint: data.styleFingerprint || null,
      },
      { onConflict: 'user_id' },
    );
    if (styleErr) return { ok: false, error: styleErr.message };

    // 4. Insert initial style rule if provided
    if (data.styleRule.trim()) {
      await supabase.from('style_rules').insert({
        user_id: userId,
        rule_text: data.styleRule.trim(),
        source: 'onboarding',
      });
    }

    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Database save failed' };
  }
}

/**
 * Saves a "Teach Norva" feedback rule from the Approval Queue dialog.
 */
export async function saveStyleRuleToSupabase(
  userId: string,
  ruleText: string,
  threadRef?: string,
): Promise<{ ok: boolean; error?: string }> {
  const trimmed = ruleText.trim();
  if (!trimmed) return { ok: false, error: 'Rule cannot be empty' };
  if (!supabase) return { ok: true };

  try {
    const { error } = await supabase.from('style_rules').insert({
      user_id: userId,
      rule_text: trimmed,
      source: 'queue_feedback',
      thread_ref: threadRef || null,
    });
    if (error) return { ok: false, error: error.message };
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Failed to save rule' };
  }
}
