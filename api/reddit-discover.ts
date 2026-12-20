import type { IncomingMessage, ServerResponse } from 'node:http';
import { createClient } from '@supabase/supabase-js';
import { decryptToken } from './_crypto.js';
import { checkUserRateLimit } from './_tracking.js';

interface VercelRequest extends IncomingMessage {
  body?:
    | {
        subreddits?: string[];
        keywords?: string[];
        id?: string;
        status?: 'new' | 'drafted' | 'posted' | 'skipped';
        draft_reply?: string;
      }
    | string;
}

interface VercelResponse extends ServerResponse {
  status: (code: number) => VercelResponse;
  json: (body: unknown) => void;
}

const REDDIT_USER_AGENT = 'web:NorvaGrowth:v1.0.0 (by /u/norvagrowth)';
const RULES_CACHE_TTL_MS = 1000 * 60 * 60 * 24; // 24 hours
const MAX_POST_AGE_MS = 1000 * 60 * 60 * 24 * 7; // 7 days

const COLD_MAX_KARMA = 25;
const COLD_MAX_AGE_DAYS = 7;
const READY_MIN_KARMA = 100;
const READY_MIN_AGE_DAYS = 21;
const HELPFUL_TO_PROMO_RATIO = 9;

type ComplianceStatus = 'permitted' | 'non_commercial_only' | 'megathread_only' | 'blocked';
type ReplyKind = 'helpful_only' | 'disclosed_mention' | 'megathread_mention';
type WarmupStage = 'cold' | 'warming' | 'ready';
type StrictnessTier = 'open' | 'moderate' | 'strict';
type IntentType =
  | 'explicit_demand'
  | 'existing_pain'
  | 'competitor_dissatisfaction'
  | 'relevant_discussion';

interface SubredditRulesProfile {
  subreddit: string;
  allows_self_promo: boolean;
  allows_links: boolean;
  allows_ai_content: boolean;
  megathread_only: boolean;
  strictness_tier: StrictnessTier;
  min_karma_estimate: number;
  min_age_days_estimate: number;
  rules_summary: string;
  rules_json: unknown;
  source_url: string;
  last_checked_at: string;
}

interface AccountHealth {
  connected: boolean;
  username: string | null;
  karma: number;
  accountAgeDays: number;
  warmupStage: WarmupStage;
  helpfulCount: number;
  promoCount: number;
  helpfulNeededForNextPromo: number;
  promoAllowedNow: boolean;
  cooldownMinutes: number;
  cooldownRemainingMinutes: number;
  nextUnlockTarget: string;
}

function getSupabaseAdmin() {
  const rawUrl = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim();
  const key = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  if (!rawUrl || !key) return null;
  let url = rawUrl;
  try {
    url = new URL(rawUrl).origin;
  } catch {
    url = rawUrl;
  }
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function getBearerToken(req: IncomingMessage): string | null {
  const auth = req.headers.authorization;
  if (!auth || !auth.toLowerCase().startsWith('bearer ')) return null;
  return auth.slice(7).trim() || null;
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
  return body as Record<string, unknown>;
}

async function getAccountHealth(
  supabaseAdmin: NonNullable<ReturnType<typeof getSupabaseAdmin>>,
  userId: string,
): Promise<AccountHealth> {
  const { data: acc } = await supabaseAdmin
    .from('connected_accounts')
    .select('*')
    .eq('user_id', userId)
    .eq('platform', 'reddit')
    .maybeSingle();

  const connected = acc?.status === 'connected';
  const karma = typeof acc?.karma === 'number' ? acc.karma : 0;
  const accountAgeDays = typeof acc?.account_age_days === 'number' ? acc.account_age_days : 0;
  const helpfulCount = typeof acc?.helpful_comments_count === 'number' ? acc.helpful_comments_count : 0;
  const promoCount = typeof acc?.promo_comments_count === 'number' ? acc.promo_comments_count : 0;

  let warmupStage: WarmupStage = 'cold';
  if (karma >= READY_MIN_KARMA && accountAgeDays >= READY_MIN_AGE_DAYS) {
    warmupStage = 'ready';
  } else if (karma >= COLD_MAX_KARMA && accountAgeDays >= COLD_MAX_AGE_DAYS) {
    warmupStage = 'warming';
  }

  const cooldownMinutes =
    typeof acc?.cooldown_minutes === 'number'
      ? acc.cooldown_minutes
      : warmupStage === 'ready'
        ? 45
        : 90;

  let cooldownRemainingMinutes = 0;
  if (acc?.last_posted_at) {
    const elapsedMs = Date.now() - new Date(acc.last_posted_at).getTime();
    const waitMs = cooldownMinutes * 60_000;
    if (elapsedMs < waitMs) {
      cooldownRemainingMinutes = Math.ceil((waitMs - elapsedMs) / 60_000);
    }
  }

  // Enforce 9:1 helpful-to-promo ratio
  const requiredHelpful = (promoCount + 1) * HELPFUL_TO_PROMO_RATIO;
  const helpfulNeededForNextPromo = Math.max(0, requiredHelpful - helpfulCount);
  const promoAllowedNow = warmupStage === 'ready' && helpfulNeededForNextPromo === 0;

  let nextUnlockTarget = 'Ready for balanced growth (9:1 ratio active)';
  if (warmupStage === 'cold') {
    nextUnlockTarget = `Warm-up phase: reach ${COLD_MAX_KARMA} karma & ${COLD_MAX_AGE_DAYS}d age via helpful-only replies`;
  } else if (warmupStage === 'warming') {
    nextUnlockTarget = `Building trust: reach ${READY_MIN_KARMA} karma & ${READY_MIN_AGE_DAYS}d age to unlock product mentions`;
  } else if (helpfulNeededForNextPromo > 0) {
    nextUnlockTarget = `Post ${helpfulNeededForNextPromo} more helpful comment${helpfulNeededForNextPromo === 1 ? '' : 's'} before next product mention (9:1 rule)`;
  }

  // Persist derived warmup_stage if account exists
  if (acc && acc.warmup_stage !== warmupStage) {
    await supabaseAdmin
      .from('connected_accounts')
      .update({ warmup_stage: warmupStage, cooldown_minutes: cooldownMinutes })
      .eq('user_id', userId)
      .eq('platform', 'reddit');
  }

  return {
    connected,
    username: acc?.username || null,
    karma,
    accountAgeDays,
    warmupStage,
    helpfulCount,
    promoCount,
    helpfulNeededForNextPromo,
    promoAllowedNow,
    cooldownMinutes,
    cooldownRemainingMinutes,
    nextUnlockTarget,
  };
}

function inferSubreddits(
  audience: string,
  oneLiner: string,
  warmupStage: WarmupStage,
): string[] {
  const text = `${audience} ${oneLiner}`.toLowerCase();
  const openFriendly: string[] = [];
  const stricterGrowth: string[] = [];

  if (/saas|b2b|software|founder|startup|indie|mrr|waitlist|growth/.test(text)) {
    openFriendly.push('SideProject', 'indiehackers');
    stricterGrowth.push('SaaS', 'Entrepreneur');
  }
  if (/mac|macos|apple|ios|app|desktop/.test(text)) {
    openFriendly.push('macapps');
  }
  if (/student|study|exam|college|university/.test(text)) {
    openFriendly.push('GetStudying', 'college');
  }
  if (/product|workflow|productivity|task|calendar|note/.test(text)) {
    openFriendly.push('productivity');
  }
  if (/freelance|agency|client|invoice|marketing/.test(text)) {
    openFriendly.push('freelance', 'smallbusiness');
  }

  if (openFriendly.length === 0 && stricterGrowth.length === 0) {
    openFriendly.push('SideProject', 'productivity');
    stricterGrowth.push('SaaS', 'Entrepreneur');
  }

  // During cold warm-up, prioritize open/friendly communities first so comments stick & build karma
  const ordered =
    warmupStage === 'cold'
      ? [...openFriendly, ...stricterGrowth]
      : [...stricterGrowth, ...openFriendly];

  return Array.from(new Set(ordered)).slice(0, 4);
}

function extractKeywords(oneLiner: string, audience: string, explicit?: string[]): string[] {
  if (explicit && explicit.length > 0) {
    return explicit.map((k) => k.trim().toLowerCase()).filter((k) => k.length >= 2);
  }
  const stopWords = new Set([
    'the', 'and', 'for', 'with', 'that', 'this', 'from', 'your', 'you', 'are', 'our',
    'into', 'help', 'helps', 'tool', 'app', 'platform', 'users', 'customers', 'build',
    'built', 'make', 'makes', 'without', 'more', 'less', 'about', 'only',
  ]);
  const tokens = `${oneLiner} ${audience}`
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 4 && !stopWords.has(w));
  return Array.from(new Set(tokens)).slice(0, 10);
}

// Known strict communities where AutoMod commonly enforces karma/age or 10:1 rules
const STRICT_SUBREDDIT_DEFAULTS: Record<string, { karma: number; age: number; tier: StrictnessTier }> = {
  entrepreneur: { karma: 50, age: 14, tier: 'strict' },
  startups: { karma: 50, age: 14, tier: 'strict' },
  saas: { karma: 25, age: 7, tier: 'moderate' },
  smallbusiness: { karma: 25, age: 7, tier: 'moderate' },
  sideproject: { karma: 0, age: 0, tier: 'open' },
  indiehackers: { karma: 0, age: 0, tier: 'open' },
  productivity: { karma: 10, age: 3, tier: 'open' },
};

function classifySubredditRules(
  subreddit: string,
  rules: Array<{ short_name?: string; description?: string }>,
): SubredditRulesProfile {
  const combined = rules
    .map((r) => `${r.short_name || ''} ${r.description || ''}`.toLowerCase())
    .join('\n');

  const noSelfPromo =
    /no self[- ]?promot|no advertising|no promotional|no marketing|no solicitation|no spam|10:1/.test(
      combined,
    );
  const noLinks = /no links|no url|no referral|no affiliate/.test(combined);
  const noAi =
    /no ai[- ]?(generated|written|assisted|content|posts?|comments?|slop)|ai[- ]?(generated|written)?\s*(content|comments?|posts?|replies)\s*(is|are)\s*(prohibited|banned|not allowed|forbidden)|no chatgpt|no llm/.test(
      combined,
    );
  const megathread =
    /megathread|weekly thread|feedback friday|self[- ]?promo saturday|designated thread/.test(
      combined,
    );

  // Extract explicit karma/age mentions if written in rules, otherwise use known defaults
  const karmaMatch = combined.match(/(\d{1,4})\s*(?:\+?\s*)?(?:comment\s*)?karma/);
  const ageMatch = combined.match(/(\d{1,3})\s*(?:days?|d)\s*(?:old|account\s*age)/);
  const known = STRICT_SUBREDDIT_DEFAULTS[subreddit.toLowerCase()];

  const minKarma = karmaMatch ? Number(karmaMatch[1]) : known?.karma ?? (noSelfPromo ? 25 : 0);
  const minAge = ageMatch ? Number(ageMatch[1]) : known?.age ?? (noSelfPromo ? 7 : 0);

  let strictnessTier: StrictnessTier = known?.tier || 'moderate';
  if (noAi || (noSelfPromo && minKarma >= 50)) {
    strictnessTier = 'strict';
  } else if (!noSelfPromo && minKarma <= 10) {
    strictnessTier = 'open';
  }

  const summaryParts: string[] = [];
  if (noAi) summaryParts.push('AI replies prohibited');
  if (noSelfPromo) summaryParts.push('No self-promotion');
  if (megathread) summaryParts.push('Promo limited to megathreads');
  if (noLinks) summaryParts.push('No direct links');
  if (minKarma > 0 || minAge > 0) {
    summaryParts.push(`Est. min: ${minKarma} karma / ${minAge}d`);
  }
  if (summaryParts.length === 0) summaryParts.push('Helpful participation allowed');

  return {
    subreddit,
    allows_self_promo: !noSelfPromo,
    allows_links: !noLinks && !noSelfPromo,
    allows_ai_content: !noAi,
    megathread_only: megathread,
    strictness_tier: strictnessTier,
    min_karma_estimate: minKarma,
    min_age_days_estimate: minAge,
    rules_summary: summaryParts.join(' · '),
    rules_json: rules,
    source_url: `https://www.reddit.com/r/${subreddit}/about/rules`,
    last_checked_at: new Date().toISOString(),
  };
}

async function getSubredditRules(
  supabaseAdmin: ReturnType<typeof getSupabaseAdmin>,
  subreddit: string,
): Promise<SubredditRulesProfile> {
  const cleanSub = subreddit.replace(/^r\//i, '').trim();

  if (supabaseAdmin) {
    const { data: cached } = await supabaseAdmin
      .from('subreddit_rules')
      .select('*')
      .eq('subreddit', cleanSub)
      .maybeSingle();

    if (
      cached &&
      cached.last_checked_at &&
      Date.now() - new Date(cached.last_checked_at).getTime() < RULES_CACHE_TTL_MS
    ) {
      return cached as SubredditRulesProfile;
    }
  }

  try {
    const resp = await fetch(`https://www.reddit.com/r/${encodeURIComponent(cleanSub)}/about/rules.json`, {
      headers: { 'User-Agent': REDDIT_USER_AGENT },
    });
    if (resp.ok) {
      const json = (await resp.json()) as {
        rules?: Array<{ short_name?: string; description?: string }>;
      };
      const profile = classifySubredditRules(cleanSub, json.rules || []);
      if (supabaseAdmin) {
        await supabaseAdmin.from('subreddit_rules').upsert(profile, { onConflict: 'subreddit' });
      }
      return profile;
    }
  } catch {
    // Fall through to conservative default
  }

  const known = STRICT_SUBREDDIT_DEFAULTS[cleanSub.toLowerCase()];
  return {
    subreddit: cleanSub,
    allows_self_promo: false,
    allows_links: false,
    allows_ai_content: true,
    megathread_only: false,
    strictness_tier: known?.tier || 'moderate',
    min_karma_estimate: known?.karma ?? 25,
    min_age_days_estimate: known?.age ?? 7,
    rules_summary: 'Rules unverified — non-promotional replies only',
    rules_json: [],
    source_url: `https://www.reddit.com/r/${cleanSub}/about/rules`,
    last_checked_at: new Date().toISOString(),
  };
}

function scoreOpportunity(params: {
  title: string;
  body: string;
  createdUtc: number;
  keywords: string[];
}): { intentType: IntentType; score: number } {
  const text = `${params.title} ${params.body}`.toLowerCase();
  let score = 20;
  let intentType: IntentType = 'relevant_discussion';

  if (
    /recommend|looking for|any tool|what do you use|best app|anyone know a|alternatives to|suggestions for/.test(
      text,
    )
  ) {
    intentType = 'explicit_demand';
    score += 36;
  } else if (/too expensive|hate|frustrat|annoying|too complicated|broken|stopped using/.test(text)) {
    intentType = 'competitor_dissatisfaction';
    score += 30;
  } else if (/struggling|can't figure out|keep missing|waste|hard to|problem with|how do i/.test(text)) {
    intentType = 'existing_pain';
    score += 25;
  }

  const matchedKeywords = params.keywords.filter((kw) => text.includes(kw));
  score += Math.min(28, matchedKeywords.length * 10);

  if (matchedKeywords.length === 0 && intentType === 'relevant_discussion') {
    return { intentType, score: 20 };
  }

  const ageHours = (Date.now() - params.createdUtc * 1000) / 3600000;
  if (ageHours <= 24) score += 14;
  else if (ageHours <= 72) score += 8;
  else score += 2;

  return { intentType, score: Math.min(99, score) };
}

function buildComplianceAndDraft(params: {
  rules: SubredditRulesProfile;
  health: AccountHealth;
  productName: string;
  oneLiner: string;
  tone: string;
  intentType: IntentType;
  styleRule: string;
}): {
  complianceStatus: ComplianceStatus;
  complianceReason: string;
  replyKind: ReplyKind;
  karmaEligible: boolean;
  draftReply: string | null;
} {
  const { rules, health, productName, oneLiner, tone, intentType } = params;

  if (!rules.allows_ai_content) {
    return {
      complianceStatus: 'blocked',
      complianceReason: `r/${rules.subreddit} prohibits AI-generated comments.`,
      replyKind: 'helpful_only',
      karmaEligible: false,
      draftReply: null,
    };
  }

  // Check if account meets estimated karma / age threshold for this subreddit
  const meetsKarma =
    !health.connected ||
    (health.karma >= rules.min_karma_estimate &&
      health.accountAgeDays >= rules.min_age_days_estimate);

  if (health.connected && !meetsKarma) {
    return {
      complianceStatus: 'blocked',
      complianceReason: `Warm-up required: r/${rules.subreddit} estimates ${rules.min_karma_estimate}+ karma & ${rules.min_age_days_estimate}d age (yours: ${health.karma} karma, ${health.accountAgeDays}d). Norva will build karma in open threads first.`,
      replyKind: 'helpful_only',
      karmaEligible: false,
      draftReply: null,
    };
  }

  const casual = tone === 'casual';
  const helpfulLead =
    intentType === 'explicit_demand'
      ? casual
        ? 'worth narrowing down the exact 1–2 bottlenecks you want solved first before picking a heavier tool — makes the setup way faster.'
        : 'It helps to list the exact one or two workflows you want to simplify first before committing to a heavier tool.'
      : intentType === 'competitor_dissatisfaction'
        ? casual
          ? 'ran into the same bloat issue a while back — cutting down to a lightweight daily checklist solved 80% of it.'
          : 'We ran into that exact same bloat issue recently; stripping the workflow down to a single daily check solved most of it.'
        : casual
          ? 'ran into this exact bottleneck a few months back — keeping a tight daily checklist and clear triggers helped a lot.'
          : 'We ran into this same bottleneck recently; narrowing the workflow to one daily check made the biggest difference.';

  // Warm-up mode or 9:1 ratio guardrail -> strictly helpful-only (no product pitch/links)
  if (!health.promoAllowedNow) {
    return {
      complianceStatus: 'non_commercial_only',
      complianceReason:
        health.warmupStage !== 'ready'
          ? `Warm-up mode (${health.warmupStage}): helpful-only reply to build real karma & trust in r/${rules.subreddit}.`
          : `9:1 ratio guardrail (${health.helpfulNeededForNextPromo} helpful left): helpful-only reply to keep your history community-first.`,
      replyKind: 'helpful_only',
      karmaEligible: true,
      draftReply: helpfulLead,
    };
  }

  if (rules.megathread_only) {
    return {
      complianceStatus: 'megathread_only',
      complianceReason: `r/${rules.subreddit} restricts promos to megathreads (${rules.rules_summary}).`,
      replyKind: 'megathread_mention',
      karmaEligible: true,
      draftReply: helpfulLead,
    };
  }

  if (!rules.allows_self_promo) {
    return {
      complianceStatus: 'non_commercial_only',
      complianceReason: `r/${rules.subreddit} bans self-promotion — drafted a purely helpful non-commercial reply.`,
      replyKind: 'helpful_only',
      karmaEligible: true,
      draftReply: helpfulLead,
    };
  }

  const shortPitch = oneLiner.replace(/\.$/, '').slice(0, 110);
  const disclosure = casual
    ? `full disclosure i'm building ${productName} (${shortPitch}) — happy to share how we approached it if useful.`
    : `Full disclosure: I'm one of the builders behind ${productName} (${shortPitch}). Happy to share more if it's helpful.`;

  return {
    complianceStatus: 'permitted',
    complianceReason: `r/${rules.subreddit}: ${rules.rules_summary}`,
    replyKind: 'disclosed_mention',
    karmaEligible: true,
    draftReply: `${helpfulLead} ${disclosure}`,
  };
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  res.setHeader('X-Content-Type-Options', 'nosniff');

  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    return res.status(500).json({ error: 'Supabase service role is not configured.' });
  }

  const jwt = getBearerToken(req);
  if (!jwt) {
    return res.status(401).json({ error: 'Missing Authorization bearer token.' });
  }

  const { data: userData, error: userError } = await supabaseAdmin.auth.getUser(jwt);
  if (userError || !userData?.user) {
    return res.status(401).json({ error: 'Invalid or expired session.' });
  }
  const userId = userData.user.id;

  const url = new URL(req.url || '/api/reddit-discover', 'http://localhost');
  const action = url.searchParams.get('action') || 'list';

  // 1. GET ?action=list -> return saved Reddit opportunities + rules + account health
  if (req.method === 'GET' && action === 'list') {
    const [health, oppsRes] = await Promise.all([
      getAccountHealth(supabaseAdmin, userId),
      supabaseAdmin
        .from('opportunities')
        .select('*')
        .eq('user_id', userId)
        .eq('platform', 'reddit')
        .order('karma_eligible', { ascending: false })
        .order('intent_score', { ascending: false })
        .order('created_at', { ascending: false })
        .limit(50),
    ]);

    if (oppsRes.error) {
      return res.status(500).json({ error: oppsRes.error.message });
    }

    const opps = oppsRes.data || [];
    const subs = Array.from(
      new Set(opps.map((o) => o.subreddit).filter((s): s is string => Boolean(s))),
    );
    const { data: rules } = subs.length
      ? await supabaseAdmin.from('subreddit_rules').select('*').in('subreddit', subs)
      : { data: [] };

    return res.status(200).json({
      accountHealth: health,
      opportunities: opps,
      rules: rules || [],
    });
  }

  // 2. POST ?action=scan -> discover fresh threads + warm-up/karma gate + draft replies
  if (req.method === 'POST' && action === 'scan') {
    const rl = await checkUserRateLimit(supabaseAdmin, userId, 'reddit_scan', 15, 3600);
    if (!rl.allowed) {
      return res.status(429).json({
        error: `Rate limit reached (15 scans/hour). Try again in ${Math.ceil(rl.retryAfterSeconds / 60)} minute(s).`,
      });
    }
    const body = parseBody(req.body);
    const customSubs = Array.isArray(body.subreddits)
      ? body.subreddits.filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
      : [];
    const customKeywords = Array.isArray(body.keywords)
      ? body.keywords.filter((k): k is string => typeof k === 'string')
      : undefined;

    const [health, prodRes, campRes, styleRes, ruleRes] = await Promise.all([
      getAccountHealth(supabaseAdmin, userId),
      supabaseAdmin
        .from('products')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle(),
      supabaseAdmin
        .from('campaigns')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle(),
      supabaseAdmin.from('style_profiles').select('*').eq('user_id', userId).maybeSingle(),
      supabaseAdmin
        .from('style_rules')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle(),
    ]);

    const productName = prodRes.data?.name || 'Norva';
    const oneLiner = prodRes.data?.one_liner || 'Helps founders find customers in public discussions.';
    const audience = prodRes.data?.target_audience || 'SaaS founders';
    const campaignId = campRes.data?.id || null;
    const tone = styleRes.data?.tone_preset || 'casual';
    const styleRule = ruleRes.data?.rule_text || '';
    const fp = (styleRes.data?.extracted_fingerprint || {}) as {
      lowercasePct?: number;
      sampleMessages?: string[];
      traits?: string[];
    };
    const pastedList =
      typeof styleRes.data?.pasted_samples === 'string'
        ? styleRes.data.pasted_samples
            .split(/\n+/)
            .map((s: string) => s.trim())
            .filter(Boolean)
        : [];
    const voiceSamples =
      Array.isArray(fp.sampleMessages) && fp.sampleMessages.length > 0
        ? fp.sampleMessages
        : pastedList;
    const lowercasePreferred =
      (typeof fp.lowercasePct === 'number' && fp.lowercasePct >= 45) ||
      /\blowercase\b/i.test(styleRule);
    const styleTraits = Array.isArray(fp.traits) ? fp.traits : [];

    const targetSubs =
      customSubs.length > 0
        ? customSubs.map((s) => s.replace(/^r\//i, '').trim()).slice(0, 4)
        : inferSubreddits(audience, oneLiner, health.warmupStage);
    const keywords = extractKeywords(oneLiner, audience, customKeywords);

    const discoveredRows: Array<Record<string, unknown>> = [];
    const rulesProfiles: SubredditRulesProfile[] = [];

    for (const sub of targetSubs) {
      const rules = await getSubredditRules(supabaseAdmin, sub);
      rulesProfiles.push(rules);

      try {
        const feedResp = await fetch(
          `https://www.reddit.com/r/${encodeURIComponent(sub)}/new.json?limit=25`,
          { headers: { 'User-Agent': REDDIT_USER_AGENT } },
        );
        if (!feedResp.ok) continue;

        const feedJson = (await feedResp.json()) as {
          data?: {
            children?: Array<{
              data?: {
                id?: string;
                name?: string;
                title?: string;
                selftext?: string;
                author?: string;
                permalink?: string;
                created_utc?: number;
                locked?: boolean;
                stickied?: boolean;
                removed_by_category?: string | null;
              };
            }>;
          };
        };

        const posts = feedJson.data?.children || [];
        for (const child of posts) {
          const post = child.data;
          if (!post || !post.id || !post.title || !post.permalink) continue;
          if (post.locked || post.stickied || post.removed_by_category) continue;
          if (post.author === '[deleted]' || post.author === 'AutoModerator') continue;

          const createdUtc = post.created_utc || Math.floor(Date.now() / 1000);
          if (Date.now() - createdUtc * 1000 > MAX_POST_AGE_MS) continue;

          const bodyText = (post.selftext || '').trim();
          const { intentType, score } = scoreOpportunity({
            title: post.title,
            body: bodyText,
            createdUtc,
            keywords,
          });

          if (score < 42) continue;

          const { complianceStatus, complianceReason, replyKind, karmaEligible, draftReply } =
            buildComplianceAndDraft({
              rules,
              health,
              productName,
              oneLiner,
              tone,
              intentType,
              styleRule,
            });

          discoveredRows.push({
            user_id: userId,
            campaign_id: campaignId,
            platform: 'reddit',
            external_id: post.name || `t3_${post.id}`,
            subreddit: sub,
            title: post.title.slice(0, 280),
            body: bodyText.slice(0, 1200),
            author: post.author || 'unknown',
            url: `https://www.reddit.com${post.permalink}`,
            intent_type: intentType,
            intent_score: score,
            compliance_status: complianceStatus,
            compliance_reason: complianceReason,
            reply_kind: replyKind,
            karma_eligible: karmaEligible,
            draft_reply: draftReply,
            status: draftReply ? 'drafted' : 'new',
            published_at: new Date(createdUtc * 1000).toISOString(),
          });
        }
      } catch {
        // Continue scanning remaining subreddits
      }
    }

    const topRows = discoveredRows
      .sort((a, b) => {
        if (Boolean(a.karma_eligible) !== Boolean(b.karma_eligible)) {
          return a.karma_eligible ? -1 : 1;
        }
        return Number(b.intent_score) - Number(a.intent_score);
      })
      .slice(0, 20);

    const modalUrl = (process.env.MODAL_INFERENCE_URL || '').trim();
    const modalKey = (process.env.NORVA_MODEL_API_KEY || '').trim();
    const draftable = topRows.filter((r) => typeof r.draft_reply === 'string' && r.karma_eligible);
    if (modalUrl && draftable.length > 0) {
      try {
        const items = draftable.map((r) => ({
          id: String(r.external_id),
          messages: [
            {
              role: 'system',
              content:
                'Write a natural Reddit reply as a founder/builder. Strictly mirror the voice, casing (lowercase if lowercase_preferred is true), and slang of voice_samples. Follow platform rules, NO hashtags (#), NO em-dashes or en-dashes (— or –), and never use AI clichés or pushy hype.',
            },
            {
              role: 'user',
              content: JSON.stringify({
                platform: 'Reddit',
                community: `r/${r.subreddit}`,
                scenario: r.reply_kind === 'helpful_only' ? 'help_only' : 'soft_mention',
                voice_dna: tone,
                lowercase_preferred: lowercasePreferred,
                style_traits: styleTraits,
                voice_samples: voiceSamples.slice(0, 6),
                rule:
                  r.reply_kind === 'helpful_only'
                    ? 'Pure helpful value ONLY; zero product name or link.'
                    : `Permitted sub. Disclose affiliation naturally. ${styleRule}`.trim(),
                founder_product: { name: productName, what_it_does: oneLiner },
                post: `${r.title}${r.body ? `\n${String(r.body).slice(0, 350)}` : ''}`,
              }),
            },
          ],
        }));

        const headers: Record<string, string> = { 'Content-Type': 'application/json' };
        if (modalKey) headers.Authorization = `Bearer ${modalKey}`;
        const mResp = await fetch(modalUrl, {
          method: 'POST',
          headers,
          body: JSON.stringify({ items, max_tokens: 180, temperature: 0.35 }),
        });
        if (mResp.ok) {
          const mJson = (await mResp.json()) as {
            results?: Array<{ id?: string; reply?: string }>;
          };
          const byId = new Map((mJson.results || []).map((x) => [x.id, x.reply]));
          for (const row of draftable) {
            const generated = byId.get(String(row.external_id))?.trim();
            if (generated) {
              if (row.reply_kind === 'helpful_only' && generated.toLowerCase().includes(productName.toLowerCase())) {
                continue;
              }
              row.draft_reply = generated;
            }
          }
        }
      } catch {
        // Keep deterministic fallback drafts if Modal is unreachable
      }
    }

    if (topRows.length > 0) {
      await supabaseAdmin
        .from('opportunities')
        .upsert(topRows, { onConflict: 'user_id,platform,external_id' });
    }

    return res.status(200).json({
      accountHealth: health,
      scannedSubreddits: targetSubs,
      keywords,
      foundCount: topRows.length,
      rules: rulesProfiles,
      opportunities: topRows,
    });
  }

  // 3. POST ?action=update -> edit draft or update status (posted / skipped)
  if (req.method === 'POST' && action === 'update') {
    const body = parseBody(req.body);
    const id = typeof body.id === 'string' ? body.id : '';
    if (!id) {
      return res.status(400).json({ error: 'Missing opportunity id.' });
    }

    const patch: Record<string, unknown> = {};
    if (
      body.status === 'new' ||
      body.status === 'drafted' ||
      body.status === 'posted' ||
      body.status === 'skipped'
    ) {
      patch.status = body.status;
    }
    if (typeof body.draft_reply === 'string') {
      patch.draft_reply = body.draft_reply.trim();
    }

    const { data, error } = await supabaseAdmin
      .from('opportunities')
      .update(patch)
      .eq('id', id)
      .eq('user_id', userId)
      .select('*')
      .maybeSingle();

    if (error) {
      return res.status(500).json({ error: error.message });
    }

    // Track 9:1 counters when manually marked posted
    if (data && body.status === 'posted') {
      const health = await getAccountHealth(supabaseAdmin, userId);
      const isPromo = data.reply_kind === 'disclosed_mention' || data.reply_kind === 'megathread_mention';
      await supabaseAdmin
        .from('connected_accounts')
        .update({
          helpful_comments_count: isPromo ? health.helpfulCount : health.helpfulCount + 1,
          promo_comments_count: isPromo ? health.promoCount + 1 : health.promoCount,
          last_posted_at: new Date().toISOString(),
        })
        .eq('user_id', userId)
        .eq('platform', 'reddit');
    }

    return res.status(200).json({ opportunity: data });
  }

  // 4. POST ?action=post -> auto-post via Reddit OAuth with cooldown & karma/ratio gates
  if (req.method === 'POST' && action === 'post') {
    const body = parseBody(req.body);
    const id = typeof body.id === 'string' ? body.id : '';
    if (!id) {
      return res.status(400).json({ error: 'Missing opportunity id.' });
    }

    const [health, oppRes] = await Promise.all([
      getAccountHealth(supabaseAdmin, userId),
      supabaseAdmin
        .from('opportunities')
        .select('*')
        .eq('id', id)
        .eq('user_id', userId)
        .maybeSingle(),
    ]);

    const opp = oppRes.data;
    if (!opp) {
      return res.status(404).json({ error: 'Opportunity not found.' });
    }

    if (opp.compliance_status === 'blocked' || opp.karma_eligible === false) {
      return res.status(403).json({
        error: 'COMPLIANCE_OR_WARMUP_BLOCKED',
        message: opp.compliance_reason || 'Blocked by subreddit rules or warm-up gate.',
      });
    }

    if (health.cooldownRemainingMinutes > 0) {
      return res.status(429).json({
        error: 'PACING_COOLDOWN',
        message: `Safe pacing cooldown active — wait ${health.cooldownRemainingMinutes}m before next Reddit reply to protect account health.`,
        cooldownRemainingMinutes: health.cooldownRemainingMinutes,
      });
    }

    const replyText =
      typeof body.draft_reply === 'string' && body.draft_reply.trim()
        ? body.draft_reply.trim()
        : opp.draft_reply;

    if (!replyText) {
      return res.status(400).json({ error: 'No reply text provided.' });
    }

    const { data: tokenRow } = await supabaseAdmin
      .from('platform_tokens')
      .select('access_token')
      .eq('user_id', userId)
      .eq('platform', 'reddit')
      .maybeSingle();

    const accessToken = decryptToken(tokenRow?.access_token);
    if (!accessToken) {
      return res.status(200).json({
        requiresAssistedOpen: true,
        url: opp.url,
        replyText,
        message: 'Reddit OAuth not connected yet — copy reply and open thread in 1 click.',
      });
    }

    const postResp = await fetch('https://oauth.reddit.com/api/comment', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/x-www-form-urlencoded',
        'User-Agent': REDDIT_USER_AGENT,
      },
      body: new URLSearchParams({
        api_type: 'json',
        thing_id: opp.external_id,
        text: replyText,
      }).toString(),
    });

    if (!postResp.ok) {
      return res.status(502).json({ error: 'Reddit comment API returned an error.' });
    }

    const isPromo = opp.reply_kind === 'disclosed_mention' || opp.reply_kind === 'megathread_mention';
    await Promise.all([
      supabaseAdmin
        .from('opportunities')
        .update({ status: 'posted', draft_reply: replyText })
        .eq('id', id)
        .eq('user_id', userId),
      supabaseAdmin
        .from('connected_accounts')
        .update({
          helpful_comments_count: isPromo ? health.helpfulCount : health.helpfulCount + 1,
          promo_comments_count: isPromo ? health.promoCount + 1 : health.promoCount,
          last_posted_at: new Date().toISOString(),
        })
        .eq('user_id', userId)
        .eq('platform', 'reddit'),
    ]);

    return res.status(200).json({ posted: true, url: opp.url });
  }

  return res.status(405).json({ error: 'Method or action not supported.' });
}
