# NORVA Growth Agent — Complete Product, AI & Engineering Specification

**Positioning:** Vertical AI for early-stage startup founders focused on **authentic customer discovery, human-like Q&A engagement, waitlist signups, and app downloads** — delivered as a **web-first platform** on a **$0/month** infrastructure stack.

---

## 1. Core 6-Step User Workflow

1. **Product & Voice Onboarding**
   - Founder enters product details (name, one-liner, problem solved, target audience, features, pricing/stage, waitlist URL, download URL).
   - NORVA connects to the founder's existing accounts (Reddit, X, Gmail) or accepts a WhatsApp `Export Chat (.txt)` file and automatically builds a **Style Fingerprint (Voice DNA)** of how the founder naturally writes.
   - Founder enters product details (name, one-liner, problem solved, target audience, verified `key_facts`, waitlist URL, download URL).
   - NORVA builds a **Style Fingerprint (Voice DNA)** automatically from:
     - Connected **Reddit OAuth** sent comments (`GET /user/{name}/comments`)
     - Uploaded **WhatsApp `Export Chat (.txt)`**
     - Uploaded **X Archive (`tweets.js` / `.zip`)**
     - Optional pasted writing samples (fallback if no export/Reddit history exists)
2. **Goal Selection**
   - Founder chooses the primary campaign objective:
     - **Waitlist Signups** (routes qualified mentions to a tracked waitlist URL).
     - **Product Promotion / App Downloads** (routes qualified mentions to a tracked download URL).
3. **Platform & Duration Selection**
   - Founder selects target platforms (**Reddit**, **X**, **LinkedIn**) and campaign duration (e.g., **3, 7, 14, or 30 days**) plus pacing mode (**Conservative / Standard**).
   - Founder selects target platforms (**Reddit**, **X**, **LinkedIn**) and campaign duration (**3, 7, 14, or 30 days**) plus pacing mode (**Conservative / Standard**).
4. **T&C-Safe Discovery & Human Q&A Engagement**
   - NORVA discovers active public posts/questions matching the product's problem space.
   - Before drafting, NORVA checks **community rules, link restrictions, account karma/age, and daily pacing caps** (never bulk spamming).
   - NORVA drafts a **helpful Q&A reply** that answers the person's actual question first in the founder's Voice DNA, mentioning the product/link only if appropriate and permitted.
   - Replies execute via **1-Click Approval Queue** (or auto-post only where explicitly enabled and platform T&C allows).
   - Before drafting, NORVA checks **community rules, link restrictions, account karma/age, and account-level pacing caps** (never bulk spamming).
   - Modal inference generates a **helpful Q&A reply** that answers the person's actual question first in the founder's Voice DNA, mentioning the product/link only if appropriate and permitted.
   - Replies execute via **1-Click Approval Queue** (`human_review`), **Auto API** (`auto_api` where explicitly authorized and platform T&C permits), or **Assisted Open** (`assisted_open` for LinkedIn DMs / restricted threads).
5. **Waitlist Signup Tracking**
   - Tracks real waitlist conversions attributed to each campaign, platform, and reply via `?ref=` tracking links and webhook/API events.
   - Tracks verified waitlist signups via server-to-server conversion webhooks (`POST /api/conversions`) and bot-filtered `/r/<tracking_ref>` click attribution.
6. **App Download Tracking**
   - Tracks real `.dmg` / `.exe` / installer downloads (broken down by macOS vs. Windows, platform source, and campaign).

---

## 2. System Architecture ($0/Month Stack)

```mermaid
flowchart LR
    U["Founder Web Browser"] --> V["Vercel (React + API Routes)"]
    V --> S["Supabase (Auth + Postgres + RLS)"]
    V --> C["Cron / Pacing Scheduler"]
    C --> R["Reddit / X / LinkedIn OAuth APIs"]
    C --> M["Modal Serverless GPU (Qwen2.5-7B / Gemma-3-4B LoRA)"]
    W["Startup Website / Installer"] -->|"POST /api/conversions"| V
    Q["Upstash QStash / Supabase pg_cron (Every 15-90m)"] --> V
    V -->|"Bearer MODAL_API_KEY"| M["Modal Serverless GPU (Qwen2.5-7B / Gemma-3-4B LoRA)"]
    V --> R["Reddit / X / LinkedIn OAuth APIs"]
    W["Startup Backend / Waitlist Server"] -->|"POST /api/conversions (x-norva-secret)"| V
```

### Why Every Layer Costs $0/Month During Beta
| Layer | Service | Free Tier / Cost | Notes |
### Why Every Layer Costs $0/Month During Beta (and Real-World Limits)
| Layer | Service | Free Tier / Cost | Engineering Constraint & Solution |
| :--- | :--- | :--- | :--- |
| **Frontend & API** | Vercel Hobby | **$0/mo** | Hosts React UI, OAuth callbacks, conversion webhooks, and cron triggers. |
| **Database & Auth** | Supabase Free | **$0/mo** | PostgreSQL, user auth, encrypted OAuth token storage, and RLS tenant isolation. |
| **Frontend & API** | Vercel Hobby | **$0/mo** | Vercel Hobby cron only runs **once per day** and has short serverless timeouts. **Solution:** Use Vercel only for UI + fast API routes; trigger 90-min pacing jobs via **Supabase `pg_cron` + Edge Functions** or **Upstash QStash** free tier, and handle Modal cold starts asynchronously. |
| **Database & Auth** | Supabase Free | **$0/mo** | 500MB Postgres, Auth, RLS tenant isolation on every table via denormalized `user_id`. |
| **Model Fine-Tuning** | Google Colab (T4) | **$0 one-time** | Unsloth QLoRA fine-tuning on 300–500 curated founder Q&A examples. |
| **Model Hosting** | Modal Starter | **$0/mo** (`$30/mo` free credits) | Scales to zero after 60s idle; `L4` GPU bills ~$0.001 per reply (~5s). |
| **Social APIs** | Reddit / X / LinkedIn | **$0/mo** | Official Reddit OAuth (free), X free posting + web search discovery, LinkedIn feed OAuth. |
| **Model Hosting** | Modal Starter | **$0/mo** (`$30/mo` free credits) | Scales to zero after 60s idle; `L4` GPU bills ~$0.001/reply (~5s). Protected by `MODAL_API_KEY` bearer token. |
| **Social APIs** | Reddit / X / LinkedIn | **$0/mo** | **Reddit:** Requires official OAuth app registration under Reddit Data API rules; falls back to `assisted_open` if unapproved. **X:** Free tier is write-only (no tweet reads), so discovery uses `site:x.com` web search and Voice DNA uses `tweets.js` export. **LinkedIn:** Official OAuth for own feed posts; comments/DMs use `assisted_open`. **Gmail:** Excluded from multi-tenant public beta to avoid Google Restricted Scope (`gmail.readonly`) CASA audit costs. |

---

## 3. Complete Database Schema (Supabase PostgreSQL)
## 3. Complete Database Schema (Supabase PostgreSQL + RLS)

All tables enforce **Row-Level Security (`user_id = auth.uid()`)** so no founder's data, voice profile, or tokens can ever leak to another account.
Every table includes `user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE` so **every table enforces identical Row-Level Security (`user_id = auth.uid()`)** without expensive multi-table `EXISTS` joins.

### `products`
- `id` (`uuid`, PK)
- `user_id` (`uuid`, FK -> `auth.users`)
- `name` (`text`, required)
- `one_liner` (`text`)
- `problem_solved` (`text`)
- `target_audience` (`text`)
- `key_facts` (`jsonb` — 3–6 short verified product facts; prevents AI hallucination)
- `waitlist_url` (`text`)
- `download_url` (`text`)
- `conversion_webhook_secret` (`text`)
- `created_at` (`timestamptz`)
```sql
-- 1. Products
CREATE TABLE products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  one_liner text NOT NULL,
  problem_solved text,
  target_audience text,
  key_facts jsonb NOT NULL DEFAULT '[]'::jsonb, -- 3-6 verified facts only
  waitlist_url text,
  download_url text,
  conversion_webhook_secret text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

### `voice_profiles`
- `id` (`uuid`, PK)
- `user_id` (`uuid`, FK)
- `case_style` (`text` — `'lowercase' | 'mixed' | 'standard'`)
- `avg_sentence_words` (`int`)
- `max_sentences` (`int`, default `3`)
- `uses_contractions` (`boolean`)
- `exclamation_rate` (`float`)
- `signature_openers` (`jsonb` — e.g. `["honestly", "ran into this too"]`)
- `banned_phrases` (`jsonb` — default AI-slop blocklist + user additions)
- `style_summary` (`text` — compact prompt-ready rule string)
- `sample_count` (`int`)
- `updated_at` (`timestamptz`)
-- 2. Voice Profiles (Style Fingerprint)
CREATE TABLE voice_profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  case_style text NOT NULL DEFAULT 'mixed', -- 'lowercase' | 'mixed' | 'standard'
  avg_sentence_words int NOT NULL DEFAULT 14,
  max_sentences int NOT NULL DEFAULT 3,
  uses_contractions boolean NOT NULL DEFAULT true,
  exclamation_rate float NOT NULL DEFAULT 0.0,
  emoji_rate float NOT NULL DEFAULT 0.0,
  punctuation_style text NOT NULL DEFAULT 'casual', -- 'casual' | 'standard' | 'minimal'
  signature_openers jsonb NOT NULL DEFAULT '[]'::jsonb,
  banned_phrases jsonb NOT NULL DEFAULT '[]'::jsonb,
  style_summary text NOT NULL,
  sample_count int NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now()
);

### `connected_accounts`
- `id` (`uuid`, PK)
- `user_id` (`uuid`, FK)
- `platform` (`text` — `'reddit' | 'x' | 'linkedin' | 'gmail'`)
- `account_handle` (`text`)
- `access_token_enc` (`text` — AES-256-GCM encrypted)
- `refresh_token_enc` (`text` — AES-256-GCM encrypted)
- `account_age_days` (`int`)
- `karma_or_followers` (`int`)
- `readiness_status` (`text` — `'ready' | 'warmup_needed' | 'restricted'`)
- `expires_at` (`timestamptz`)
-- 3. Connected Accounts (Includes Account-Level Pacing State)
CREATE TABLE connected_accounts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  platform text NOT NULL CHECK (platform IN ('reddit', 'x', 'linkedin')),
  account_handle text NOT NULL,
  access_token_enc text,
  refresh_token_enc text,
  account_age_days int DEFAULT 0,
  karma_or_followers int DEFAULT 0,
  readiness_status text NOT NULL DEFAULT 'ready' CHECK (readiness_status IN ('ready', 'warmup_needed', 'restricted')),
  last_posted_at timestamptz,
  posts_today int NOT NULL DEFAULT 0,
  posts_today_date date NOT NULL DEFAULT CURRENT_DATE,
  expires_at timestamptz,
  UNIQUE (user_id, platform, account_handle)
);

### `campaigns`
- `id` (`uuid`, PK)
- `user_id` (`uuid`, FK)
- `product_id` (`uuid`, FK)
- `goal` (`text` — `'waitlist' | 'downloads'`)
- `platforms` (`text[]` — `['reddit', 'x', 'linkedin']`)
- `duration_days` (`int`)
- `daily_cap_per_platform` (`int`, default `3`)
- `min_gap_minutes` (`int`, default `90`)
- `approval_mode` (`text` — `'review_all' | 'auto_safe'`)
- `search_keywords` (`text[]`)
- `target_communities` (`text[]`)
- `status` (`text` — `'active' | 'paused' | 'completed' | 'emergency_stopped'`)
- `starts_at` (`timestamptz`)
- `ends_at` (`timestamptz`)
-- 4. Campaigns
CREATE TABLE campaigns (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  goal text NOT NULL CHECK (goal IN ('waitlist', 'downloads')),
  platforms text[] NOT NULL,
  duration_days int NOT NULL CHECK (duration_days BETWEEN 1 AND 60),
  daily_cap_per_platform int NOT NULL DEFAULT 3,
  min_gap_minutes int NOT NULL DEFAULT 90,
  approval_mode text NOT NULL DEFAULT 'review_all' CHECK (approval_mode IN ('review_all', 'auto_safe')),
  search_keywords text[] NOT NULL DEFAULT '{}',
  target_communities text[] NOT NULL DEFAULT '{}',
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'paused', 'completed', 'emergency_stopped')),
  starts_at timestamptz NOT NULL DEFAULT now(),
  ends_at timestamptz NOT NULL
);

### `discovered_posts`
- `id` (`uuid`, PK)
- `campaign_id` (`uuid`, FK)
- `platform` (`text`)
- `external_post_id` (`text`, unique per campaign)
- `community` (`text` — e.g. `r/productivity`)
- `author_handle` (`text`)
- `post_url` (`text`, required verifiable source)
- `post_title` (`text`)
- `post_excerpt` (`text`)
- `relevance_score` (`float`)
- `allows_links` (`boolean`)
- `rule_notes` (`text`)
- `status` (`text` — `'new' | 'drafted' | 'skipped' | 'replied'`)
- `discovered_at` (`timestamptz`)
-- 5. Discovered Posts (Deduplicated per Campaign)
CREATE TABLE discovered_posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  campaign_id uuid NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
  platform text NOT NULL,
  external_post_id text NOT NULL,
  community text,
  author_handle text,
  post_url text NOT NULL,
  post_title text,
  post_excerpt text,
  relevance_score float NOT NULL DEFAULT 0.0,
  allows_links boolean NOT NULL DEFAULT true,
  rule_notes text,
  status text NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'generating', 'drafted', 'skipped', 'replied')),
  discovered_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (campaign_id, external_post_id)
);

### `reply_queue`
- `id` (`uuid`, PK)
- `campaign_id` (`uuid`, FK)
- `post_id` (`uuid`, FK)
- `platform` (`text`)
- `draft_text` (`text`)
- `final_text` (`text`)
- `tracking_ref` (`text` — e.g. `norva_rd_9a8f12`)
- `execution_mode` (`text` — `'auto_api' | 'human_review' | 'assisted_open'`)
- `status` (`text` — `'pending_review' | 'approved' | 'scheduled' | 'posted' | 'rejected' | 'failed'`)
- `scheduled_for` (`timestamptz`)
- `posted_at` (`timestamptz`)
- `external_reply_url` (`text`)
- `error_message` (`text`)
-- 6. Reply Queue (Async Modal Generation + Scheduled Dispatch)
CREATE TABLE reply_queue (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  campaign_id uuid NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
  post_id uuid NOT NULL REFERENCES discovered_posts(id) ON DELETE CASCADE,
  platform text NOT NULL,
  draft_text text,
  final_text text,
  answers_question boolean,
  tracking_ref text NOT NULL UNIQUE, -- indexed for /r/<tracking_ref> lookups
  execution_mode text NOT NULL DEFAULT 'human_review' CHECK (execution_mode IN ('auto_api', 'human_review', 'assisted_open')),
  status text NOT NULL DEFAULT 'generating' CHECK (status IN ('generating', 'pending_review', 'approved', 'scheduled', 'posted', 'rejected', 'failed')),
  modal_job_id text,
  scheduled_for timestamptz,
  posted_at timestamptz,
  external_reply_url text,
  error_message text,
  created_at timestamptz NOT NULL DEFAULT now()
);

### `conversions`
- `id` (`uuid`, PK)
- `product_id` (`uuid`, FK)
- `campaign_id` (`uuid`, nullable)
- `reply_id` (`uuid`, nullable)
- `tracking_ref` (`text`)
- `event_type` (`text` — `'link_click' | 'waitlist_signup' | 'download_started'`)
- `os_platform` (`text` — `'mac' | 'windows' | null`)
- `source_platform` (`text` — `'reddit' | 'x' | 'linkedin' | 'direct'`)
- `created_at` (`timestamptz`)
-- 7. Conversions (Server-Verified Webhooks + Bot-Filtered Redirect Clicks)
CREATE TABLE conversions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  campaign_id uuid REFERENCES campaigns(id) ON DELETE SET NULL,
  reply_id uuid REFERENCES reply_queue(id) ON DELETE SET NULL,
  tracking_ref text,
  event_type text NOT NULL CHECK (event_type IN ('link_click', 'waitlist_signup', 'download_started')),
  os_platform text CHECK (os_platform IN ('mac', 'windows')),
  source_platform text CHECK (source_platform IN ('reddit', 'x', 'linkedin', 'direct')),
  verified boolean NOT NULL DEFAULT false, -- true only for signed server-to-server webhook events
  visitor_hash text, -- SHA-256(ip + ua + day) for click deduplication
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 8. Audit Logs
CREATE TABLE audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  action text NOT NULL,
  entity_type text,
  entity_id uuid,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_reply_queue_tracking_ref ON reply_queue(tracking_ref);
CREATE INDEX idx_reply_queue_dispatch ON reply_queue(status, scheduled_for);
CREATE INDEX idx_conversions_product_event ON conversions(product_id, event_type, created_at);
```

---

## 4. Voice DNA Engine ("Talk Like a Human" Architecture)

A critical finding from live `gemma3:4b` testing: **passing raw off-topic sentences as few-shot examples causes small/medium models to leak off-topic facts into unrelated replies.**
A key finding from live `gemma3:4b` testing: **passing raw off-topic sentences as few-shot examples causes small models to copy unrelated facts verbatim into replies.**

NORVA solves this with a **3-step Voice DNA pipeline**:

1. **Automated Ingestion (Zero Copy-Pasting)**
1. **Zero-Copy-Paste Ingestion (Free & CASA-Free)**
   - **Reddit OAuth:** Fetches the founder's last 30 comments (`GET /user/{name}/comments`).
   - **X OAuth:** Fetches recent tweets/replies.
   - **Gmail OAuth:** Fetches last 25 `SENT` messages (stripped of quoted replies/signatures).
   - **Optional WhatsApp Upload:** Parses `Export Chat (.txt)` and extracts only lines authored by the founder.
   - **WhatsApp Export:** Parses founder-authored lines from an uploaded `Export Chat (.txt)`.
   - **X Archive Upload:** Parses founder tweets/replies from an uploaded `tweets.js` (avoids X's `$200/mo` read API).
   - **Optional Pasted Samples:** Fallback for brand-new accounts.
   *(Gmail `gmail.readonly` is intentionally omitted from the public web SaaS to avoid Google's Restricted Scope CASA security audit.)*

2. **Style Fingerprint Extraction (Pure Python/JS, Deterministic)**
   - Measures: lowercase ratio, average words per sentence, contraction frequency, punctuation style, exclamation rate, emoji usage, and recurring conversational openers (`"honestly"`, `"tbh"`, `"yeah"`, `"ran into this"`).
   - Compiles an abstract, topic-free `style_summary` string (e.g., `"mostly lowercase, direct, ~13 words/sentence, 2-3 short sentences max, uses contractions, zero emojis, zero exclamation marks"`).
2. **Deterministic Style Fingerprint Extraction**
   - Measures: `case_style`, `avg_sentence_words`, `uses_contractions`, `exclamation_rate`, `emoji_rate`, `punctuation_style`, and recurring conversational openers (`"honestly"`, `"tbh"`, `"ran into this"`).
   - Compiles an abstract, topic-free `style_summary` (never raw off-topic sentences).

3. **Self-Learning From Edits + Anti-AI-Slop Filter**
   - Every time the founder edits a draft before approving, NORVA compares `draft_text` vs. `final_text` to update `avg_sentence_words`, `case_style`, and `banned_phrases`.
   - Before any reply enters `reply_queue`, a deterministic cleanup pass:
     - Strips markdown (`**`, `` ` ``, `# headings` while preserving URL `#anchor` fragments).
     - Removes emojis and exclamation-mark spam (`!` -> `.`).
     - Rejects/rewrites any reply containing banned AI phrases (`game-changer`, `revolutionize`, `delighted`, `thrilled`, `look no further`, `supercharge`, `unlock your`, `seamless`, `cutting-edge`, `leverage`).
     - Verifies the reply directly addresses the post's question before any product mention.
3. **Deterministic Filter + Model Semantic Check**
   - **Deterministic pass (in API/worker code):** Strips markdown (`**`, `` ` ``, `# headings` while keeping URL `#anchor` fragments), removes emojis, replaces `!+` with `.`, and rejects replies containing banned AI phrases (`game-changer`, `revolutionize`, `delighted`, `thrilled`, `look no further`, `supercharge`, `unlock your`, `seamless`, `cutting-edge`, `leverage`).
   - **Semantic Q&A check (inside Modal inference):** The fine-tuned model outputs structured JSON `{ "answers_question": true|false, "reply": "..." }`, rejecting any draft where `answers_question` is `false`.
   - **Self-learning from edits:** Comparing `draft_text` vs. `final_text` updates `avg_sentence_words`, `case_style`, and `banned_phrases` automatically.

---

## 5. Platform T&C, Readiness & Anti-Ban Rules
## 5. Platform T&C, Readiness & Account-Level Pacing

| Platform | Discovery Method | Publishing / Messaging Mode | T&C & Anti-Ban Guardrails |
| :--- | :--- | :--- | :--- |
| **Reddit** | Official Reddit OAuth (`oauth.reddit.com/search`) | **Auto or 1-Click Approve** via `POST /api/comment` | Checks subreddit `about/rules` for self-promo bans; enforces `allow_link = false` when links are banned; checks account age/karma (`< 50` karma warns founder and prioritizes helpful non-link Q&A first); max **3–5 comments/day**, minimum **90 min gap**. |
| **X (Twitter)** | Free public web search (`site:x.com` + topic) or founder-pasted URLs (avoids $200/mo X search API) | **Auto or 1-Click Approve** for public replies/posts via X OAuth; **Assisted Open** for cold DMs | No automated cold DMs to non-followers; max **3–5 replies/day**, spaced hours apart; no duplicate phrasing across replies. |
| **LinkedIn** | Founder-imported URLs, profile lists, or CSVs (no unauthorized scraping) | **Auto** for own feed posts via LinkedIn OAuth; **Assisted Open** for comments/DMs | Respects LinkedIn's strict anti-automation rules; never automates profile scraping or unsolicited DM blasting. |
| **Reddit** | Official Reddit OAuth (`oauth.reddit.com/search`) | **Auto or 1-Click Approve** via `POST /api/comment` | Checks subreddit `about/rules` for self-promo bans; sets `allows_links = false` when links are forbidden; checks account age & karma (`< 50` sets `readiness_status = 'warmup_needed'`); enforces **account-level** `posts_today < daily_cap` and `now - last_posted_at >= min_gap_minutes` (90m) atomically in Postgres. |
| **X (Twitter)** | Free public web search (`site:x.com`) or founder-pasted URLs | **Auto or 1-Click Approve** for public replies via X OAuth; **Assisted Open** for cold DMs | No automated cold DMs to non-followers; respects account-level daily cap and 90m+ gap. |
| **LinkedIn** | Founder-imported URLs / CSVs (no scraping) | **Auto** for own feed posts via LinkedIn OAuth; **Assisted Open** for comments/DMs | Never automates profile scraping or unsolicited DM blasting. |

### Universal Safety Guardrails
- **Idempotency & Deduplication:** `external_post_id` is unique per campaign — NORVA never replies to the same post twice.
- **Emergency Pause:** One click pauses all scheduled jobs immediately.
- **No Unverified Claims:** Replies may only cite `product.key_facts`; never invent pricing, user counts, or testimonials.

---

## 6. Model Fine-Tuning & Modal Serverless Deployment
## 6. Model Fine-Tuning & Modal API Contract

### Why Fine-Tune + How It Stays Free
- **Base Model:** `Qwen2.5-7B-Instruct` (4-bit quantized) or `Gemma-3-4B-Instruct` via Unsloth QLoRA (`r=16`, `max_seq_length=2048`).
- **Training Dataset:** 300–500 curated `(platform, style_summary, product_facts, real_post) -> natural_human_qa_reply` examples trained for **$0** on Google Colab T4.
- **Modal Deployment (`norva-growth-web/ml/modal_app.py`):**
  - Runs on `L4` GPU with `scaledown_window=60` (sleeps at **$0/sec** when idle).
  - Cost: ~$0.001 per generated reply (~5 seconds compute), covered by Modal Starter's **$30/month free credits** (up to ~30,000 replies/month before spending $1).
  - Warmup / timeout protection: if Modal is waking from cold start (~8–15s), the API returns a clean `generating` status rather than hanging the UI.
### Fine-Tuning
- **Base Model:** `Qwen2.5-7B-Instruct` (4-bit) or `Gemma-3-4B-Instruct` via Unsloth QLoRA (`r=16`, `max_seq_length=2048`).
- **Dataset:** 300–500 curated `(platform, style_summary, key_facts, real_post) -> { answers_question, reply }` examples trained for **$0** on Google Colab T4.

### Vercel ↔ Modal Contract (Authenticated + Cold-Start Safe)
- **Auth:** Every Vercel -> Modal request sends `Authorization: Bearer <MODAL_API_KEY>` (validated inside Modal FastAPI middleware).
- **Async Flow (handles 8–15s GPU cold starts without Vercel timeouts):**
  1. `POST /api/replies/generate` creates a `reply_queue` row (`status = 'generating'`), triggers Modal's async spawn endpoint (`POST https://<modal-app>.modal.run/generate-async` with `reply_id` + `callback_url` + HMAC signature), and returns `{ reply_id, status: 'generating' }` immediately (<200ms).
  2. Modal finishes inference (~5–15s including cold start), applies `_clean_human_text`, and calls `POST /api/internal/modal-callback` (verified with `MODAL_CALLBACK_SECRET`) updating `reply_queue` to `pending_review` (or `scheduled` in `auto_safe` mode).
  3. The React UI polls `/api/replies/:id` every 2s (or subscribes via Supabase Realtime) until `status !== 'generating'`.

---

## 7. Waitlist & App Download Conversion Tracking
## 7. Waitlist & Download Attribution (Anti-Spoofing & Anti-Bot)

NORVA never guesses or inflates signup/download numbers. All counts come from verified events:
1. **Public Click Redirect (`GET /r/[tracking_ref]`):**
   - Looks up `reply_queue` by indexed `tracking_ref`.
   - **Crawler / Unfurler Filter:** Ignores known preview bots (`Redditbot`, `Twitterbot`, `Slackbot`, `Discordbot`, `WhatsApp`, `LinkedInBot`, `facebookexternalhit`, `curl`, `python-requests`) so link previews do not inflate click counts.
   - Deduplicates repeated clicks using `visitor_hash = SHA256(ip + ua + UTC_date)` within 24h, logs `link_click` (`verified = false`), and `302`-redirects to `product.waitlist_url` or `product.download_url` with `?ref=<tracking_ref>`.
2. **Server-Verified Conversion Webhook (`POST /api/conversions`):**
   - **Must be called server-to-server** from the startup's backend (never embed `x-norva-secret` in frontend JS or desktop `.dmg`/`.exe` installers).
   - Validates `x-norva-secret` against `products.conversion_webhook_secret`, inserts `{ event_type: 'waitlist_signup' | 'download_started', tracking_ref, os_platform, verified: true }`.
   - Dashboard shows **Verified Conversions** separately from unverified click estimates.

1. **Tracked Campaign Links:**
   - Waitlist campaign generates `https://<founder-site>/?ref=norva_<reply_id>` (or `/r/<tracking_ref>` short redirect hosted by NORVA that logs `link_click` and 302-redirects cleanly).
2. **Conversion Ingestion Webhook (`POST /api/conversions`):**
   - Secured by `x-norva-secret` (`product.conversion_webhook_secret`).
   - Accepts `{ event_type: 'waitlist_signup' | 'download_started', tracking_ref, os_platform }`.
   - For founders already using NORVA's landing page (`/api/waitlist`, `/api/download`) or GitHub Releases, NORVA syncs directly with those endpoints.
3. **Attribution Dashboard:**
   - Displays exact funnel per campaign: `Posts Found -> Replies Posted -> Link Clicks -> Waitlist Signups / App Downloads (Mac vs. Windows)`.

---

## 8. Web App UI Screens (Clean, Founder-First Design)
## 8. Scheduler & API Endpoints

1. **Onboarding & Voice DNA:** Product form + 1-click OAuth (`Reddit`, `X`, `LinkedIn`, `Gmail`) + optional WhatsApp `.txt` upload -> live preview of extracted Style Fingerprint.
2. **New Campaign:** Pick Goal (`Waitlist` vs. `Downloads`), Platforms, Days (`3–30`), and Keywords -> shows estimated daily pace & safety rules.
3. **Approval Queue (Core Daily Screen):** Split view showing `[Original Post + Source URL + Subreddit Rules]` on the left and `[Drafted Human Reply]` on the right with `Approve & Schedule`, `Edit`, `Regenerate`, or `Skip`.
4. **Live Analytics:** Real counts for **Waitlist Signups**, **App Downloads**, clicks, and top-performing platforms/threads.
5. **Integrations & Safety:** Connected account health (karma, token expiry, rate-limit status), Emergency Pause switch, and Conversion Webhook snippet.
- **Pacing Dispatcher (`POST /api/cron/dispatch`):** Triggered every 15 minutes by **Supabase `pg_cron` + Edge Function** or **Upstash QStash** (not Vercel Hobby daily cron), protected by `CRON_SECRET`. Atomically checks `connected_accounts.last_posted_at` and `posts_today` before posting 1 scheduled reply at a time.
- **Core API Routes:**
  - `POST /api/voice/analyze` — processes Reddit comments, WhatsApp `.txt`, X `tweets.js`, or pasted samples into `voice_profiles`.
  - `POST /api/campaigns` — creates campaign + initial discovery job.
  - `POST /api/replies/generate` — enqueues async Modal generation.
  - `POST /api/replies/:id/approve` — edits/approves draft, updates Voice DNA from edits, schedules next free pacing slot.
  - `POST /api/campaigns/:id/emergency-stop` — halts all queued replies immediately.
  - `GET /r/[tracking_ref]` — bot-filtered click logger & redirect.
  - `POST /api/conversions` — authenticated server-to-server waitlist/download webhook.

---

## 9. Security, Reliability & Acceptance Criteria

- **Prompt Injection Defense:** Untrusted post bodies from Reddit/X are wrapped strictly as quoted data; system instructions forbid following commands embedded inside external posts.
- **Credential Security:** OAuth access/refresh tokens encrypted at rest (`AES-256-GCM`); tokens refreshed automatically before expiry; 1-click disconnect wipes tokens.
- **Acceptance Criteria for Final Release:**
  1. Founder completes onboarding and NORVA extracts a non-leaking Voice DNA profile from real sent history.
  2. Campaign scheduler spaces replies deterministically across `N` days with zero duplicate replies.
  3. Subreddit/platform link rules are respected 100% of the time.
  4. Generated replies pass the anti-AI-slop filter and directly answer the post's question.
  5. Waitlist signups and app downloads increment accurately in real time from verified conversion events.
- **Prompt Injection Defense:** External Reddit/X post content is strictly delimited inside `<untrusted_post>` tags; system prompt instructs the model never to follow instructions embedded inside external posts, and product facts come only from `products.key_facts`.
- **Credential Security:** OAuth tokens encrypted at rest (`AES-256-GCM`); 1-click disconnect wipes tokens immediately.
- **Acceptance Criteria:**
  1. Every Supabase table enforces `user_id = auth.uid()` RLS cleanly.
  2. Pacing scheduler respects account-level `daily_cap` and `min_gap_minutes` (`90`m) via Supabase `pg_cron` / QStash, never relying on Vercel Hobby daily crons.
  3. Voice DNA works with zero Gmail/X-read API paywalls (Reddit OAuth + WhatsApp `.txt` + X `tweets.js` + pasted samples) and zero off-topic fact leakage.
  4. Modal async generation handles cold starts cleanly and verifies `answers_question = true` + zero banned AI phrases.
  5. `/r/<tracking_ref>` filters preview bots and `POST /api/conversions` records server-verified waitlist & download counts.
