-- Run this in Supabase Dashboard -> SQL Editor

CREATE TABLE IF NOT EXISTS public.waitlist (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL UNIQUE,
  product_url text,
  goal text,
  source text DEFAULT 'norva-page',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.contact_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  email text NOT NULL,
  message text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- User profiles for /login and /app first-time name onboarding
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text,
  email text,
  auth_provider text,
  onboarding_completed boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Keep waitlist & contact messages private: only server-side service_role can read/write
ALTER TABLE public.waitlist ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contact_messages ENABLE ROW LEVEL SECURITY;

-- Users can only read/insert/update their own profile
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  CREATE POLICY "Users can view own profile" ON public.profiles
    FOR SELECT USING (auth.uid() = id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE POLICY "Users can insert own profile" ON public.profiles
    FOR INSERT WITH CHECK (auth.uid() = id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE POLICY "Users can update own profile" ON public.profiles
    FOR UPDATE USING (auth.uid() = id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- =====================================================================
-- NORVA WORKSPACE TABLES (Products, Campaigns, Style DNA & Feedback)
-- =====================================================================

CREATE TABLE IF NOT EXISTS public.products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  logo_data_url text,
  website_url text,
  one_liner text NOT NULL,
  target_audience text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.campaigns (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  goal text NOT NULL CHECK (goal IN ('waitlist', 'downloads', 'custom')),
  custom_goal text,
  destination_url text,
  platforms text[] NOT NULL DEFAULT ARRAY['reddit', 'x'],
  duration_days integer NOT NULL DEFAULT 14,
  custom_start_date date,
  custom_end_date date,
  pacing_mode text NOT NULL DEFAULT 'auto',
  status text NOT NULL DEFAULT 'active',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.style_profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  tone_preset text NOT NULL DEFAULT 'casual',
  reddit_connected boolean NOT NULL DEFAULT false,
  pasted_samples text,
  uploaded_file_name text,
  extracted_fingerprint jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.style_profiles ADD COLUMN IF NOT EXISTS extracted_fingerprint jsonb;

CREATE TABLE IF NOT EXISTS public.style_rules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  rule_text text NOT NULL,
  source text NOT NULL DEFAULT 'manual',
  thread_ref text,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.style_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.style_rules ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  CREATE POLICY "Users manage own products" ON public.products
    FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE POLICY "Users manage own campaigns" ON public.campaigns
    FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE POLICY "Users manage own style_profiles" ON public.style_profiles
    FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE POLICY "Users manage own style_rules" ON public.style_rules
    FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_products_updated_at ON public.products;
CREATE TRIGGER trg_products_updated_at
  BEFORE UPDATE ON public.products
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_campaigns_updated_at ON public.campaigns;
CREATE TRIGGER trg_campaigns_updated_at
  BEFORE UPDATE ON public.campaigns
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_style_profiles_updated_at ON public.style_profiles;
CREATE TRIGGER trg_style_profiles_updated_at
  BEFORE UPDATE ON public.style_profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE INDEX IF NOT EXISTS idx_products_user_id ON public.products (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_campaigns_user_id ON public.campaigns (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_style_rules_user_id ON public.style_rules (user_id, created_at DESC);

-- =====================================================================
-- CONNECTED PLATFORM ACCOUNTS & SERVER-SIDE OAUTH TOKENS
-- =====================================================================

CREATE TABLE IF NOT EXISTS public.connected_accounts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  platform text NOT NULL CHECK (platform IN ('reddit', 'x', 'linkedin')),
  platform_user_id text,
  username text,
  avatar_url text,
  karma integer,
  account_age_days integer,
  scopes text[],
  status text NOT NULL DEFAULT 'connected' CHECK (status IN ('connected', 'disconnected', 'error')),
  warmup_stage text NOT NULL DEFAULT 'cold' CHECK (warmup_stage IN ('cold', 'warming', 'ready')),
  helpful_comments_count integer NOT NULL DEFAULT 0,
  promo_comments_count integer NOT NULL DEFAULT 0,
  cooldown_minutes integer NOT NULL DEFAULT 90,
  last_posted_at timestamptz,
  connected_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, platform)
);

ALTER TABLE public.connected_accounts ADD COLUMN IF NOT EXISTS warmup_stage text NOT NULL DEFAULT 'cold';
ALTER TABLE public.connected_accounts ADD COLUMN IF NOT EXISTS helpful_comments_count integer NOT NULL DEFAULT 0;
ALTER TABLE public.connected_accounts ADD COLUMN IF NOT EXISTS promo_comments_count integer NOT NULL DEFAULT 0;
ALTER TABLE public.connected_accounts ADD COLUMN IF NOT EXISTS cooldown_minutes integer NOT NULL DEFAULT 90;
ALTER TABLE public.connected_accounts ADD COLUMN IF NOT EXISTS last_posted_at timestamptz;

-- Sensitive OAuth tokens: RLS enabled with NO client policies (service_role only)
CREATE TABLE IF NOT EXISTS public.platform_tokens (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  platform text NOT NULL CHECK (platform IN ('reddit', 'x', 'linkedin')),
  access_token text NOT NULL,
  refresh_token text,
  expires_at timestamptz,
  scopes text[],
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, platform)
);

ALTER TABLE public.connected_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.platform_tokens ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  CREATE POLICY "Users view own connected_accounts" ON public.connected_accounts
    FOR SELECT USING (auth.uid() = user_id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE POLICY "Users update own connected_accounts" ON public.connected_accounts
    FOR UPDATE USING (auth.uid() = user_id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE POLICY "Users delete own connected_accounts" ON public.connected_accounts
    FOR DELETE USING (auth.uid() = user_id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DROP TRIGGER IF EXISTS trg_connected_accounts_updated_at ON public.connected_accounts;
CREATE TRIGGER trg_connected_accounts_updated_at
  BEFORE UPDATE ON public.connected_accounts
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_platform_tokens_updated_at ON public.platform_tokens;
CREATE TRIGGER trg_platform_tokens_updated_at
  BEFORE UPDATE ON public.platform_tokens
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE INDEX IF NOT EXISTS idx_connected_accounts_user_id ON public.connected_accounts (user_id, platform);

-- =====================================================================
-- REDDIT RULES ENGINE & OPPORTUNITY DISCOVERY
-- =====================================================================

CREATE TABLE IF NOT EXISTS public.subreddit_rules (
  subreddit text PRIMARY KEY,
  allows_self_promo boolean NOT NULL DEFAULT false,
  allows_links boolean NOT NULL DEFAULT false,
  allows_ai_content boolean NOT NULL DEFAULT true,
  megathread_only boolean NOT NULL DEFAULT false,
  strictness_tier text NOT NULL DEFAULT 'moderate' CHECK (strictness_tier IN ('open', 'moderate', 'strict')),
  min_karma_estimate integer NOT NULL DEFAULT 0,
  min_age_days_estimate integer NOT NULL DEFAULT 0,
  rules_summary text,
  rules_json jsonb,
  source_url text,
  last_checked_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.subreddit_rules ADD COLUMN IF NOT EXISTS strictness_tier text NOT NULL DEFAULT 'moderate';
ALTER TABLE public.subreddit_rules ADD COLUMN IF NOT EXISTS min_karma_estimate integer NOT NULL DEFAULT 0;
ALTER TABLE public.subreddit_rules ADD COLUMN IF NOT EXISTS min_age_days_estimate integer NOT NULL DEFAULT 0;

CREATE TABLE IF NOT EXISTS public.opportunities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  campaign_id uuid REFERENCES public.campaigns(id) ON DELETE SET NULL,
  platform text NOT NULL DEFAULT 'reddit' CHECK (platform IN ('reddit', 'x', 'linkedin', 'instagram')),
  external_id text NOT NULL,
  subreddit text,
  title text NOT NULL,
  body text,
  author text,
  url text NOT NULL,
  intent_type text NOT NULL DEFAULT 'relevant_discussion',
  intent_score integer NOT NULL DEFAULT 50,
  compliance_status text NOT NULL DEFAULT 'permitted' CHECK (compliance_status IN ('permitted', 'non_commercial_only', 'megathread_only', 'blocked')),
  compliance_reason text,
  reply_kind text NOT NULL DEFAULT 'helpful_only' CHECK (reply_kind IN ('helpful_only', 'disclosed_mention', 'megathread_mention')),
  karma_eligible boolean NOT NULL DEFAULT true,
  draft_reply text,
  status text NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'drafted', 'posted', 'skipped')),
  published_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, platform, external_id)
);

ALTER TABLE public.opportunities ADD COLUMN IF NOT EXISTS reply_kind text NOT NULL DEFAULT 'helpful_only';
ALTER TABLE public.opportunities ADD COLUMN IF NOT EXISTS karma_eligible boolean NOT NULL DEFAULT true;

ALTER TABLE public.subreddit_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.opportunities ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  CREATE POLICY "Authenticated users can read subreddit_rules" ON public.subreddit_rules
    FOR SELECT USING (auth.role() = 'authenticated');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE POLICY "Users manage own opportunities" ON public.opportunities
    FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DROP TRIGGER IF EXISTS trg_opportunities_updated_at ON public.opportunities;
CREATE TRIGGER trg_opportunities_updated_at
  BEFORE UPDATE ON public.opportunities
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE INDEX IF NOT EXISTS idx_opportunities_user_status ON public.opportunities (user_id, platform, status, intent_score DESC);

-- =====================================================================
-- INSTAGRAM PUBLIC BUSINESS LEADS & 1-CLICK ASSISTED DM WORKFLOW
-- =====================================================================

CREATE TABLE IF NOT EXISTS public.instagram_leads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  product_id uuid REFERENCES public.products(id) ON DELETE SET NULL,
  name text NOT NULL,
  handle text NOT NULL,
  instagram_url text NOT NULL,
  category text,
  city text,
  bio text,
  contact text,
  draft_dm text,
  status text NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'drafted', 'sent', 'skipped')),
  source_query text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, handle)
);

ALTER TABLE public.instagram_leads ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  CREATE POLICY "Users manage own instagram_leads" ON public.instagram_leads
    FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DROP TRIGGER IF EXISTS trg_instagram_leads_updated_at ON public.instagram_leads;
CREATE TRIGGER trg_instagram_leads_updated_at
  BEFORE UPDATE ON public.instagram_leads
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE INDEX IF NOT EXISTS idx_instagram_leads_user_status ON public.instagram_leads (user_id, status, created_at DESC);

-- =====================================================================
-- LINKEDIN GROWTH WORKFLOW (DISCOVER, QUALIFY, ASSISTED ENGAGE & CRM)
-- =====================================================================

CREATE TABLE IF NOT EXISTS public.linkedin_opportunities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  product_id uuid REFERENCES public.products(id) ON DELETE SET NULL,
  author_name text NOT NULL,
  author_handle text,
  profile_url text,
  post_url text NOT NULL,
  post_title text,
  post_excerpt text,
  signal_tier text NOT NULL DEFAULT 'existing_pain' CHECK (
    signal_tier IN (
      'explicit_demand',
      'existing_pain',
      'competitor_dissatisfaction',
      'general_discussion'
    )
  ),
  recency_tier text NOT NULL DEFAULT 'unknown' CHECK (
    recency_tier IN ('0_24h', '1_3d', '4_7d', '8_30d', 'unknown')
  ),
  published_label text DEFAULT 'Needs date check',
  draft_comment text,
  draft_connection_note text,
  draft_dm text,
  status text NOT NULL DEFAULT 'drafted' CHECK (
    status IN (
      'new',
      'drafted',
      'connection_pending',
      'interested',
      'needs_review',
      'demo_requested',
      'not_interested',
      'converted',
      'skipped'
    )
  ),
  source_query text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, post_url)
);

ALTER TABLE public.linkedin_opportunities ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  CREATE POLICY "Users manage own linkedin_opportunities" ON public.linkedin_opportunities
    FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DROP TRIGGER IF EXISTS trg_linkedin_opportunities_updated_at ON public.linkedin_opportunities;
CREATE TRIGGER trg_linkedin_opportunities_updated_at
  BEFORE UPDATE ON public.linkedin_opportunities
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE INDEX IF NOT EXISTS idx_linkedin_opportunities_user_status
  ON public.linkedin_opportunities (user_id, status, created_at DESC);

-- =====================================================================
-- NORVA TRACKING, WALLET, PRICING & FINANCIAL LEDGER (FIXED-PRECISION PAISE)
-- =====================================================================

CREATE TABLE IF NOT EXISTS public.pricing_rates (
  action_type text PRIMARY KEY,
  platform text NOT NULL CHECK (platform IN ('x', 'linkedin', 'instagram', 'reddit', 'ai')),
  label text NOT NULL,
  customer_price_paise integer NOT NULL DEFAULT 0 CHECK (customer_price_paise >= 0),
  api_cost_paise integer NOT NULL DEFAULT 0 CHECK (api_cost_paise >= 0),
  pricing_version integer NOT NULL DEFAULT 1,
  updated_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO public.pricing_rates (action_type, platform, label, customer_price_paise, api_cost_paise, pricing_version)
VALUES
  ('x_retrieve', 'x', 'X post/message retrieved via search/read', 135, 45, 1),
  ('x_normal_reply', 'x', 'X normal post or reply', 450, 135, 1),
  ('x_url_reply', 'x', 'X post or reply with URL', 4500, 1800, 1),
  ('linkedin_search', 'linkedin', 'LinkedIn Google search', 27, 9, 1),
  ('instagram_places', 'instagram', 'Instagram Places business lookup', 27, 9, 1),
  ('instagram_serper', 'instagram', 'Instagram handle search fallback', 27, 9, 1),
  ('reddit_action', 'reddit', 'Reddit discovery / reply action', 0, 0, 1),
  ('ai_draft', 'ai', 'AI analysis / reply drafting (stored text)', 0, 0, 1)
ON CONFLICT (action_type) DO NOTHING;

CREATE TABLE IF NOT EXISTS public.user_wallets (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  purchased_balance_paise integer NOT NULL DEFAULT 0 CHECK (purchased_balance_paise >= 0),
  promo_balance_paise integer NOT NULL DEFAULT 5000 CHECK (promo_balance_paise >= 0),
  promo_expires_at timestamptz NOT NULL DEFAULT (now() + interval '3 days'),
  total_recharged_paise integer NOT NULL DEFAULT 0,
  total_spent_paise integer NOT NULL DEFAULT 0,
  total_api_cost_paise integer NOT NULL DEFAULT 0,
  budget_cap_paise integer DEFAULT NULL CHECK (budget_cap_paise IS NULL OR budget_cap_paise >= 0),
  budget_cap_baseline_spent_paise integer NOT NULL DEFAULT 0 CHECK (budget_cap_baseline_spent_paise >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.user_wallets
  ADD COLUMN IF NOT EXISTS budget_cap_paise integer DEFAULT NULL CHECK (budget_cap_paise IS NULL OR budget_cap_paise >= 0);

ALTER TABLE public.user_wallets
  ADD COLUMN IF NOT EXISTS budget_cap_baseline_spent_paise integer NOT NULL DEFAULT 0 CHECK (budget_cap_baseline_spent_paise >= 0);

CREATE TABLE IF NOT EXISTS public.usage_ledger (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  action_id text NOT NULL UNIQUE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  campaign_id uuid REFERENCES public.campaigns(id) ON DELETE SET NULL,
  platform text NOT NULL CHECK (platform IN ('x', 'linkedin', 'instagram', 'reddit', 'ai', 'wallet')),
  action_type text NOT NULL,
  quantity integer NOT NULL DEFAULT 1 CHECK (quantity >= 0),
  api_cost_paise integer NOT NULL DEFAULT 0 CHECK (api_cost_paise >= 0),
  customer_charge_paise integer NOT NULL DEFAULT 0 CHECK (customer_charge_paise >= 0),
  credit_source text NOT NULL DEFAULT 'promo' CHECK (credit_source IN ('promo', 'purchased', 'mixed', 'none')),
  pricing_version integer NOT NULL DEFAULT 1,
  execution_status text NOT NULL DEFAULT 'succeeded' CHECK (execution_status IN ('pending', 'succeeded', 'failed', 'reversed')),
  provider_request_id text,
  post_or_conversation_id text,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Strict RLS: pricing_rates (contains internal api_cost_paise) is service_role/admin ONLY
ALTER TABLE public.pricing_rates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_wallets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.usage_ledger ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  CREATE POLICY "Users can view own wallet" ON public.user_wallets
    FOR SELECT USING (auth.uid() = user_id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE POLICY "Users can view own usage_ledger" ON public.usage_ledger
    FOR SELECT USING (auth.uid() = user_id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DROP TRIGGER IF EXISTS trg_user_wallets_updated_at ON public.user_wallets;
CREATE TRIGGER trg_user_wallets_updated_at
  BEFORE UPDATE ON public.user_wallets
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE INDEX IF NOT EXISTS idx_usage_ledger_user_created ON public.usage_ledger (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_usage_ledger_platform_created ON public.usage_ledger (platform, created_at DESC);

-- =====================================================================
-- SHARED PLACES CACHE (SAVES ALL 20 BUSINESSES + RESOLVED IG HANDLES)
-- =====================================================================

CREATE TABLE IF NOT EXISTS public.places_cache (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  cache_key text NOT NULL,
  name text NOT NULL,
  address text,
  category text,
  city text,
  instagram_url text,
  handle text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (cache_key, name)
);

ALTER TABLE public.places_cache ENABLE ROW LEVEL SECURITY;

CREATE INDEX IF NOT EXISTS idx_places_cache_key ON public.places_cache (cache_key, created_at ASC);

-- =====================================================================
-- INSTAGRAM ₹100 PILOT TRACKING (₹0.40/SEARCH, LEAD STAGES, QUALITY)
-- =====================================================================

INSERT INTO public.pricing_rates (action_type, platform, label, customer_price_paise, api_cost_paise, pricing_version)
VALUES
  ('instagram_search', 'instagram', 'Instagram customer search (₹0.40 / search)', 40, 0, 1)
ON CONFLICT (action_type) DO NOTHING;

ALTER TABLE public.instagram_leads
  DROP CONSTRAINT IF EXISTS instagram_leads_status_check;

ALTER TABLE public.instagram_leads
  ADD CONSTRAINT instagram_leads_status_check CHECK (
    status IN (
      'new',
      'drafted',
      'sent',
      'replied',
      'interested',
      'signed_up',
      'onboarded',
      'not_interested',
      'skipped'
    )
  );

ALTER TABLE public.instagram_leads
  ADD COLUMN IF NOT EXISTS stage_timestamps jsonb NOT NULL DEFAULT '{}'::jsonb;

ALTER TABLE public.instagram_leads
  ADD COLUMN IF NOT EXISTS outcome_verified boolean NOT NULL DEFAULT false;

-- =====================================================================
-- HARDENING: ATOMIC WALLET RPCs, RATE LIMITS, ADMIN LOCKOUT & TOKEN KEY VERSION
-- =====================================================================

ALTER TABLE public.platform_tokens
  ADD COLUMN IF NOT EXISTS key_version integer NOT NULL DEFAULT 1;

CREATE TABLE IF NOT EXISTS public.admin_login_attempts (
  ip text PRIMARY KEY,
  fail_count integer NOT NULL DEFAULT 0,
  reset_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.admin_login_attempts ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.user_rate_limits (
  rate_key text PRIMARY KEY,
  window_start timestamptz NOT NULL DEFAULT now(),
  hit_count integer NOT NULL DEFAULT 0
);

ALTER TABLE public.user_rate_limits ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.check_rate_limit_atomic(
  p_rate_key text,
  p_limit integer,
  p_window_seconds integer
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_now timestamptz := now();
  v_row public.user_rate_limits%ROWTYPE;
  v_retry integer;
BEGIN
  INSERT INTO public.user_rate_limits (rate_key, window_start, hit_count)
  VALUES (p_rate_key, v_now, 0)
  ON CONFLICT (rate_key) DO NOTHING;

  SELECT * INTO v_row
  FROM public.user_rate_limits
  WHERE rate_key = p_rate_key
  FOR UPDATE;

  IF v_row.window_start + make_interval(secs => p_window_seconds) <= v_now THEN
    UPDATE public.user_rate_limits
    SET window_start = v_now, hit_count = 1
    WHERE rate_key = p_rate_key;

    RETURN jsonb_build_object('allowed', true, 'remaining', GREATEST(0, p_limit - 1), 'retry_after_seconds', 0);
  END IF;

  IF v_row.hit_count >= p_limit THEN
    v_retry := GREATEST(1, CEIL(EXTRACT(EPOCH FROM (v_row.window_start + make_interval(secs => p_window_seconds) - v_now)))::integer);
    RETURN jsonb_build_object('allowed', false, 'remaining', 0, 'retry_after_seconds', v_retry);
  END IF;

  UPDATE public.user_rate_limits
  SET hit_count = v_row.hit_count + 1
  WHERE rate_key = p_rate_key;

  RETURN jsonb_build_object('allowed', true, 'remaining', GREATEST(0, p_limit - (v_row.hit_count + 1)), 'retry_after_seconds', 0);
END;
$$;

CREATE OR REPLACE FUNCTION public.debit_wallet_atomic(
  p_action_id text,
  p_user_id uuid,
  p_campaign_id uuid,
  p_platform text,
  p_action_type text,
  p_quantity integer,
  p_api_cost_paise integer,
  p_customer_charge_paise integer,
  p_pricing_version integer,
  p_execution_status text,
  p_provider_request_id text,
  p_post_or_conversation_id text,
  p_metadata jsonb DEFAULT '{}'::jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_wallet public.user_wallets%ROWTYPE;
  v_promo_avail integer := 0;
  v_from_promo integer := 0;
  v_from_purchased integer := 0;
  v_remaining integer := 0;
  v_credit_source text := 'none';
BEGIN
  IF p_quantity < 0 OR p_api_cost_paise < 0 OR p_customer_charge_paise < 0 THEN
    RAISE EXCEPTION 'Invalid negative debit argument';
  END IF;

  IF EXISTS (SELECT 1 FROM public.usage_ledger WHERE action_id = p_action_id) THEN
    RETURN jsonb_build_object('ok', true, 'duplicate', true);
  END IF;

  INSERT INTO public.user_wallets (user_id)
  VALUES (p_user_id)
  ON CONFLICT (user_id) DO NOTHING;

  SELECT * INTO v_wallet
  FROM public.user_wallets
  WHERE user_id = p_user_id
  FOR UPDATE;

  IF p_customer_charge_paise > 0 THEN
    IF p_action_type <> 'instagram_search'
       AND v_wallet.promo_balance_paise > 0
       AND v_wallet.promo_expires_at > now() THEN
      v_promo_avail := v_wallet.promo_balance_paise;
    END IF;

    v_from_promo := LEAST(v_promo_avail, p_customer_charge_paise);
    v_remaining := p_customer_charge_paise - v_from_promo;

    IF v_wallet.purchased_balance_paise < v_remaining THEN
      RETURN jsonb_build_object(
        'ok', false,
        'insufficient', true,
        'purchased_balance_paise', v_wallet.purchased_balance_paise
      );
    END IF;

    v_from_purchased := v_remaining;

    IF v_from_promo > 0 AND v_from_purchased > 0 THEN
      v_credit_source := 'mixed';
    ELSIF v_from_promo > 0 THEN
      v_credit_source := 'promo';
    ELSIF v_from_purchased > 0 THEN
      v_credit_source := 'purchased';
    END IF;

    UPDATE public.user_wallets
    SET
      promo_balance_paise = GREATEST(0, v_wallet.promo_balance_paise - v_from_promo),
      purchased_balance_paise = GREATEST(0, v_wallet.purchased_balance_paise - v_from_purchased),
      total_spent_paise = v_wallet.total_spent_paise + p_customer_charge_paise,
      total_api_cost_paise = v_wallet.total_api_cost_paise + p_api_cost_paise
    WHERE user_id = p_user_id;
  ELSIF p_api_cost_paise > 0 THEN
    UPDATE public.user_wallets
    SET total_api_cost_paise = v_wallet.total_api_cost_paise + p_api_cost_paise
    WHERE user_id = p_user_id;
  END IF;

  INSERT INTO public.usage_ledger (
    action_id, user_id, campaign_id, platform, action_type, quantity,
    api_cost_paise, customer_charge_paise, credit_source, pricing_version,
    execution_status, provider_request_id, post_or_conversation_id, metadata
  ) VALUES (
    p_action_id, p_user_id, p_campaign_id, p_platform, p_action_type, p_quantity,
    p_api_cost_paise, p_customer_charge_paise, v_credit_source, p_pricing_version,
    p_execution_status, p_provider_request_id, p_post_or_conversation_id, COALESCE(p_metadata, '{}'::jsonb)
  );

  RETURN jsonb_build_object(
    'ok', true,
    'duplicate', false,
    'credit_source', v_credit_source,
    'purchased_balance_paise', GREATEST(0, v_wallet.purchased_balance_paise - v_from_purchased)
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.credit_wallet_atomic(
  p_action_id text,
  p_user_id uuid,
  p_amount_paise integer,
  p_leads_credited integer,
  p_payment_id text,
  p_metadata jsonb DEFAULT '{}'::jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_wallet public.user_wallets%ROWTYPE;
BEGIN
  IF p_amount_paise <= 0 OR p_leads_credited < 0 THEN
    RAISE EXCEPTION 'Invalid credit amount';
  END IF;

  IF EXISTS (SELECT 1 FROM public.usage_ledger WHERE action_id = p_action_id) THEN
    RETURN jsonb_build_object('ok', true, 'already_credited', true);
  END IF;

  INSERT INTO public.user_wallets (user_id)
  VALUES (p_user_id)
  ON CONFLICT (user_id) DO NOTHING;

  SELECT * INTO v_wallet
  FROM public.user_wallets
  WHERE user_id = p_user_id
  FOR UPDATE;

  UPDATE public.user_wallets
  SET
    purchased_balance_paise = v_wallet.purchased_balance_paise + p_amount_paise,
    total_recharged_paise = v_wallet.total_recharged_paise + p_amount_paise,
    budget_cap_paise = NULL,
    budget_cap_baseline_spent_paise = v_wallet.total_spent_paise
  WHERE user_id = p_user_id;

  INSERT INTO public.usage_ledger (
    action_id, user_id, platform, action_type, quantity,
    api_cost_paise, customer_charge_paise, credit_source, pricing_version,
    execution_status, provider_request_id, metadata
  ) VALUES (
    p_action_id, p_user_id, 'wallet', 'recharge', p_leads_credited,
    0, p_amount_paise, 'purchased', 1,
    'succeeded', p_payment_id, COALESCE(p_metadata, '{}'::jsonb)
  );

  RETURN jsonb_build_object(
    'ok', true,
    'already_credited', false,
    'credited_paise', p_amount_paise,
    'leads_credited', p_leads_credited
  );
END;
$$;

-- Lock down SECURITY DEFINER RPCs: service_role ONLY (never callable from browser/anon)
REVOKE ALL ON FUNCTION public.check_rate_limit_atomic(text, integer, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.check_rate_limit_atomic(text, integer, integer) TO service_role;

REVOKE ALL ON FUNCTION public.debit_wallet_atomic(text, uuid, uuid, text, text, integer, integer, integer, integer, text, text, text, jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.debit_wallet_atomic(text, uuid, uuid, text, text, integer, integer, integer, integer, text, text, text, jsonb) TO service_role;

REVOKE ALL ON FUNCTION public.credit_wallet_atomic(text, uuid, integer, integer, text, jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.credit_wallet_atomic(text, uuid, integer, integer, text, jsonb) TO service_role;

-- Lock down RLS: users can SELECT (and disconnect connected_accounts), while all mutations go through service_role APIs
DROP POLICY IF EXISTS "Users update own connected_accounts" ON public.connected_accounts;

DROP POLICY IF EXISTS "Users manage own opportunities" ON public.opportunities;
DO $$ BEGIN
  CREATE POLICY "Users read own opportunities" ON public.opportunities
    FOR SELECT USING (auth.uid() = user_id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DROP POLICY IF EXISTS "Users manage own instagram_leads" ON public.instagram_leads;
DO $$ BEGIN
  CREATE POLICY "Users read own instagram_leads" ON public.instagram_leads
    FOR SELECT USING (auth.uid() = user_id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DROP POLICY IF EXISTS "Users manage own linkedin_opportunities" ON public.linkedin_opportunities;
DO $$ BEGIN
  CREATE POLICY "Users read own linkedin_opportunities" ON public.linkedin_opportunities
    FOR SELECT USING (auth.uid() = user_id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- =====================================================================
-- UNIQUE WEBSITE CLICKS / VISITS (DEDUPLICATED PER VISITOR & PATH)
-- =====================================================================

CREATE TABLE IF NOT EXISTS public.website_visits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  visitor_hash text NOT NULL,
  path text NOT NULL DEFAULT '/',
  referrer_source text NOT NULL DEFAULT 'direct',
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (visitor_hash, path)
);

ALTER TABLE public.website_visits ENABLE ROW LEVEL SECURITY;

CREATE INDEX IF NOT EXISTS idx_website_visits_created ON public.website_visits (created_at DESC);
