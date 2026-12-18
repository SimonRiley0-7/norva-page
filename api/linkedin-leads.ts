import type { IncomingMessage, ServerResponse } from 'node:http';
import { createClient } from '@supabase/supabase-js';
import { hasSufficientCredits, recordTrackedAction } from './_tracking.js';

interface VercelRequest extends IncomingMessage {
  body?: Record<string, unknown> | string;
}

interface VercelResponse extends ServerResponse {
  status: (code: number) => VercelResponse;
  json: (body: unknown) => void;
}

type SignalTier =
  | 'explicit_demand'
  | 'existing_pain'
  | 'competitor_dissatisfaction'
  | 'general_discussion';

type RecencyTier = '0_24h' | '1_3d' | '4_7d' | '8_30d' | 'unknown';

type LinkedInStatus =
  | 'new'
  | 'drafted'
  | 'connection_pending'
  | 'interested'
  | 'needs_review'
  | 'demo_requested'
  | 'not_interested'
  | 'converted'
  | 'skipped';

interface StartupContext {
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

interface DiscoveredPost {
  author_name: string;
  author_handle: string;
  profile_url: string;
  post_url: string;
  post_title: string;
  post_excerpt: string;
  signal_tier: SignalTier;
  recency_tier: RecencyTier;
  published_label: string;
  source_query: string;
}

const SKIP_MILESTONE_OR_HIRING_RE =
  /\b(excited to share|thrilled to announce|delighted to announce|happy to share that i|joined .{2,40} as|promoted to|new role|starting a new position|we'?re hiring|#hiring|open role|work anniversary|grateful to announce)\b/i;

const SKIP_COMPETITOR_PROMO_RE =
  /\b(we just launched|proud to launch|introducing our new|check out our new feature|book a demo with us|sign up for our waitlist)\b/i;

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
  return body;
}

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'that', 'this', 'from', 'your', 'their', 'into', 'without',
  'helps', 'help', 'build', 'built', 'using', 'platform', 'tool', 'software', 'app', 'startup',
  'teams', 'team', 'users', 'customers', 'businesses', 'business', 'more', 'better', 'faster',
  'automatically', 'manage', 'management', 'solution', 'solutions', 'make', 'easy', 'simple',
]);

function extractKeywords(text: string, max = 5): string[] {
  const words = text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 4 && !STOP_WORDS.has(w));
  return [...new Set(words)].slice(0, max);
}

/**
 * Turns onboarding startup info (problem/one-liner + target audience) into
 * problem-focused LinkedIn post queries rather than job-title-only searches.
 */
function buildLinkedInQueriesFromOnboarding(ctx: StartupContext): string[] {
  const problemKeywords = extractKeywords(ctx.oneLiner, 4);
  const audienceKeywords = extractKeywords(ctx.targetAudience, 2);
  const corePhrase = problemKeywords.slice(0, 3).join(' ') || ctx.productName;
  const audiencePhrase = audienceKeywords.join(' ');

  const queries = [
    `site:linkedin.com/posts "${corePhrase}" (recommend OR looking for OR alternative OR tool)`,
    audiencePhrase
      ? `site:linkedin.com/posts "${audiencePhrase}" (${problemKeywords.slice(0, 2).join(' OR ') || corePhrase})`
      : `site:linkedin.com/posts "${corePhrase}" (struggling OR frustrating OR manual OR hours)`,
    `site:linkedin.com/posts (${problemKeywords.slice(0, 2).join(' ') || corePhrase}) (how do you OR anyone use OR workflow)`,
  ];

  return [...new Set(queries)];
}

function classifySignalTier(text: string): SignalTier {
  const lower = text.toLowerCase();
  if (
    /\b(recommend|recommendation|looking for a tool|any tool for|software for|alternative to|what do you use for|suggestions for)\b/.test(
      lower,
    )
  ) {
    return 'explicit_demand';
  }
  if (
    /\b(too expensive|too costly|overpriced|hate our|switching from|frustrated with|clunky|broken)\b/.test(
      lower,
    )
  ) {
    return 'competitor_dissatisfaction';
  }
  if (
    /\b(spent hours|wasting time|manual|back-and-forth|struggling|pain|headache|hard to|bottleneck|missed)\b/.test(
      lower,
    )
  ) {
    return 'existing_pain';
  }
  return 'general_discussion';
}

function classifyRecency(dateStr?: string): { tier: RecencyTier; label: string } {
  if (!dateStr) {
    return { tier: 'unknown', label: 'Needs date check' };
  }
  const lower = dateStr.toLowerCase();
  if (/\b(\d+\s*(m|min|mins|minute|minutes|h|hr|hrs|hour|hours)\s*ago|just now|today)\b/.test(lower)) {
    return { tier: '0_24h', label: dateStr };
  }
  const dayMatch = lower.match(/\b(\d+)\s*days?\s*ago\b/);
  if (dayMatch) {
    const days = Number(dayMatch[1]);
    if (days <= 1) return { tier: '0_24h', label: dateStr };
    if (days <= 3) return { tier: '1_3d', label: dateStr };
    if (days <= 7) return { tier: '4_7d', label: dateStr };
    if (days <= 30) return { tier: '8_30d', label: dateStr };
  }
  const parsed = Date.parse(dateStr);
  if (!Number.isNaN(parsed)) {
    const ageDays = (Date.now() - parsed) / (1000 * 60 * 60 * 24);
    if (ageDays <= 1) return { tier: '0_24h', label: dateStr };
    if (ageDays <= 3) return { tier: '1_3d', label: dateStr };
    if (ageDays <= 7) return { tier: '4_7d', label: dateStr };
    if (ageDays <= 30) return { tier: '8_30d', label: dateStr };
  }
  return { tier: 'unknown', label: `${dateStr} (verify post date)` };
}

function extractLinkedInAuthor(url: string, title: string): {
  authorName: string;
  authorHandle: string;
  profileUrl: string;
} {
  // Typical title: "Jane Doe on LinkedIn: ..." or "Jane Doe - Head of Talent | LinkedIn"
  const cleanTitle = title.replace(/\s*\|\s*LinkedIn.*$/i, '').trim();
  const onLinkedInMatch = cleanTitle.match(/^(.+?)\s+on\s+LinkedIn\b/i);
  const authorName = (onLinkedInMatch ? onLinkedInMatch[1] : cleanTitle.split(/[:\-–|]/)[0]).trim() || 'LinkedIn Member';

  const postsSlugMatch = url.match(/linkedin\.com\/posts\/([^_/?#]+)/i);
  const inSlugMatch = url.match(/linkedin\.com\/in\/([^/?#]+)/i);
  const slug = postsSlugMatch?.[1] || inSlugMatch?.[1] || '';

  return {
    authorName: authorName.slice(0, 80),
    authorHandle: slug ? `@${slug}` : authorName.toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 30),
    profileUrl: slug ? `https://www.linkedin.com/in/${slug}/` : url,
  };
}

function isValidLinkedInPostUrl(url: string): boolean {
  return (
    /linkedin\.com\/(posts|feed\/update|pulse)\//i.test(url) &&
    !/linkedin\.com\/(jobs|company|learning|salary|dir)\//i.test(url)
  );
}

async function searchLinkedInPosts(
  queries: string[],
  existingPostUrls: Set<string>,
): Promise<{ posts: DiscoveredPost[]; skippedIrrelevant: number; error?: string }> {
  const serperKey = (process.env.SERPER_API_KEY || '').trim();
  const searxUrl = (process.env.SEARXNG_URL || '').trim();
  const posts: DiscoveredPost[] = [];
  const seenUrls = new Set<string>();
  let skippedIrrelevant = 0;

  for (const q of queries) {
    if (posts.length >= 5) break;

    let items: Array<{ title: string; link: string; snippet: string; date?: string }> = [];

    if (serperKey) {
      try {
        const resp = await fetch('https://google.serper.dev/search', {
          method: 'POST',
          headers: {
            'X-API-KEY': serperKey,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ q, num: 10, tbs: 'qdr:w' }),
        });
        if (resp.ok) {
          const json = (await resp.json()) as {
            organic?: Array<{ title?: string; link?: string; snippet?: string; date?: string }>;
          };
          items = (json.organic || [])
            .filter((r) => r.link && r.title)
            .map((r) => ({
              title: String(r.title),
              link: String(r.link),
              snippet: String(r.snippet || ''),
              date: r.date ? String(r.date) : undefined,
            }));
        }
      } catch {
        // Ignore single query error
      }
    } else if (searxUrl) {
      try {
        const u = `${searxUrl.replace(/\/$/, '')}/search?q=${encodeURIComponent(q)}&format=json`;
        const resp = await fetch(u);
        if (resp.ok) {
          const json = (await resp.json()) as {
            results?: Array<{ title?: string; url?: string; content?: string; publishedDate?: string }>;
          };
          items = (json.results || [])
            .filter((r) => r.url && r.title)
            .map((r) => ({
              title: String(r.title),
              link: String(r.url),
              snippet: String(r.content || ''),
              date: r.publishedDate ? String(r.publishedDate) : undefined,
            }));
        }
      } catch {
        // Ignore single query error
      }
    } else {
      return {
        posts: [],
        skippedIrrelevant: 0,
        error: 'Add SERPER_API_KEY or SEARXNG_URL in .env (or paste a LinkedIn post URL in Assisted mode below).',
      };
    }

    for (const item of items) {
      if (posts.length >= 5) break;
      const cleanUrl = item.link.split('?')[0];
      if (!isValidLinkedInPostUrl(cleanUrl)) continue;
      if (existingPostUrls.has(cleanUrl) || seenUrls.has(cleanUrl)) continue;

      const combinedText = `${item.title} ${item.snippet}`;
      if (SKIP_MILESTONE_OR_HIRING_RE.test(combinedText) || SKIP_COMPETITOR_PROMO_RE.test(combinedText)) {
        skippedIrrelevant += 1;
        continue;
      }

      seenUrls.add(cleanUrl);
      const author = extractLinkedInAuthor(cleanUrl, item.title);
      const signal_tier = classifySignalTier(combinedText);
      const recency = classifyRecency(item.date);

      posts.push({
        author_name: author.authorName,
        author_handle: author.authorHandle,
        profile_url: author.profileUrl,
        post_url: cleanUrl,
        post_title: item.title.slice(0, 220),
        post_excerpt: item.snippet.slice(0, 500),
        signal_tier,
        recency_tier: recency.tier,
        published_label: recency.label,
        source_query: q,
      });
    }
  }

  return { posts, skippedIrrelevant };
}

function fallbackLinkedInDrafts(
  post: DiscoveredPost,
  ctx: StartupContext,
): { comment: string; connectionNote: string; dm: string } {
  const firstName = post.author_name.split(' ')[0] || 'there';
  const shortFact = ctx.oneLiner.replace(/\.$/, '');

  let comment = '';
  if (post.signal_tier === 'explicit_demand' || post.signal_tier === 'competitor_dissatisfaction') {
    comment = `We're building ${ctx.productName} (${shortFact}) for ${ctx.targetAudience || 'teams dealing with this'}. Happy to share a quick walkthrough if you're still comparing options.`;
  } else if (post.signal_tier === 'existing_pain') {
    comment = `That back-and-forth eats up so much time. Standardizing the workflow early usually cuts most of the manual follow-up—curious which step slows your team down the most?`;
  } else {
    comment = `Good point—most teams underestimate how much time gets lost in the handoffs here. What's worked best for your workflow so far?`;
  }

  const connectionNote = `Hi ${firstName}, saw your post on LinkedIn. We're working on a product in this space (${ctx.productName}) and thought it'd be relevant to connect.`;
  const dm = `Hey ${firstName}, thanks for connecting! Saw your post earlier—curious whether ${ctx.oneLiner.split(' ').slice(0, 6).join(' ')} is a priority for your team right now?`;

  return { comment, connectionNote, dm };
}

async function draftLinkedInWithModal(
  posts: DiscoveredPost[],
  ctx: StartupContext,
): Promise<Record<string, { comment: string; connectionNote: string; dm: string }>> {
  const results: Record<string, { comment: string; connectionNote: string; dm: string }> = {};
  if (posts.length === 0) return results;

  const modalUrl = (process.env.MODAL_INFERENCE_URL || '').trim();
  const modalKey = (process.env.NORVA_MODEL_API_KEY || '').trim();

  if (modalUrl) {
    try {
      const items = posts.map((post) => ({
        id: post.post_url,
        messages: [
          {
            role: 'system',
            content:
              'You write LinkedIn engagement drafts AS THE FOUNDER of founder_product. Never mention Norva or say you are an AI. Follow LinkedIn rules strictly: if signal_tier is "existing_pain" or "general_discussion", write a genuinely helpful 1-2 sentence comment WITHOUT pitching. Only mention founder_product naturally if signal_tier is "explicit_demand" or "competitor_dissatisfaction". Return ONLY valid JSON with keys: comment, connection_note, dm. Keep connection_note transparent and under 240 chars. Zero AI clichés.',
          },
          {
            role: 'user',
            content: JSON.stringify({
              platform: 'linkedin',
              voice_dna: ctx.tone,
              rule: ctx.styleRule || 'clear, professional, conversational, grounded in verified facts only',
              founder_product: {
                name: ctx.productName,
                what_it_does: ctx.oneLiner,
                target_audience: ctx.targetAudience,
                goal: ctx.goal,
              },
              signal_tier: post.signal_tier,
              post: {
                author: post.author_name,
                title: post.post_title,
                excerpt: post.post_excerpt,
              },
            }),
          },
        ],
      }));

      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (modalKey) headers.Authorization = `Bearer ${modalKey}`;

      const resp = await fetch(modalUrl, {
        method: 'POST',
        headers,
        body: JSON.stringify({ items, max_tokens: 240, temperature: 0.35 }),
      });

      if (resp.ok) {
        const json = (await resp.json()) as { results?: Array<{ id?: string; reply?: string }> };
        for (const r of json.results || []) {
          if (!r.id || !r.reply) continue;
          const raw = r.reply.trim();
          const leakedNorva =
            ctx.productName.toLowerCase() !== 'norva' &&
            /\b(i'm norva|i am norva|growth assistant|founder-grade)\b/i.test(raw);
          if (leakedNorva) continue;

          try {
            const jsonMatch = raw.match(/\{[\s\S]*\}/);
            if (jsonMatch) {
              const parsed = JSON.parse(jsonMatch[0]) as {
                comment?: string;
                connection_note?: string;
                dm?: string;
              };
              if (parsed.comment) {
                const post = posts.find((p) => p.post_url === r.id);
                const fb = post ? fallbackLinkedInDrafts(post, ctx) : { comment: '', connectionNote: '', dm: '' };
                results[r.id] = {
                  comment: parsed.comment.trim(),
                  connectionNote: (parsed.connection_note || fb.connectionNote).trim().slice(0, 280),
                  dm: (parsed.dm || fb.dm).trim(),
                };
              }
            }
          } catch {
            // Fall through to deterministic fallback below
          }
        }
      }
    } catch {
      // Fall back cleanly
    }
  }

  for (const post of posts) {
    if (!results[post.post_url]) {
      results[post.post_url] = fallbackLinkedInDrafts(post, ctx);
    }
  }
  return results;
}

async function generateOriginalLinkedInPost(
  ctx: StartupContext,
  theme: string,
): Promise<string> {
  const modalUrl = (process.env.MODAL_INFERENCE_URL || '').trim();
  const modalKey = (process.env.NORVA_MODEL_API_KEY || '').trim();

  if (modalUrl) {
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (modalKey) headers.Authorization = `Bearer ${modalKey}`;
      const resp = await fetch(modalUrl, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          items: [
            {
              id: 'linkedin_post',
              messages: [
                {
                  role: 'system',
                  content:
                    'Write an original LinkedIn post AS THE FOUNDER of founder_product. Never mention Norva or say you are an AI. Use short, readable paragraphs, zero hashtags spam, zero AI clichés ("delve", "game-changer", "revolutionize"), and end with a genuine question for your target audience.',
                },
                {
                  role: 'user',
                  content: JSON.stringify({
                    theme,
                    voice_dna: ctx.tone,
                    founder_product: {
                      name: ctx.productName,
                      what_it_does: ctx.oneLiner,
                      target_audience: ctx.targetAudience,
                      goal: ctx.goal,
                    },
                  }),
                },
              ],
            },
          ],
          max_tokens: 260,
          temperature: 0.45,
        }),
      });
      if (resp.ok) {
        const json = (await resp.json()) as { results?: Array<{ reply?: string }> };
        const text = json.results?.[0]?.reply?.trim();
        if (text && !/\b(i'm norva|growth assistant)\b/i.test(text)) {
          return text;
        }
      }
    } catch {
      // Fallback below
    }
  }

  return `${ctx.targetAudience || 'Teams'}: what part of your workflow still takes way too much manual back-and-forth?\n\nWe've been talking with folks while building ${ctx.productName} (${ctx.oneLiner}), and the biggest bottleneck is almost never what people expect.\n\nCurious how your team handles it today.`;
}

async function getStartupContext(
  supabaseAdmin: NonNullable<ReturnType<typeof getSupabaseAdmin>>,
  userId: string,
): Promise<StartupContext> {
  const [prodRes, campRes, styleRes, ruleRes] = await Promise.all([
    supabaseAdmin
      .from('products')
      .select('id, name, one_liner, target_audience, website_url')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabaseAdmin
      .from('campaigns')
      .select('goal, custom_goal, destination_url')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabaseAdmin
      .from('style_profiles')
      .select('tone_preset')
      .eq('user_id', userId)
      .maybeSingle(),
    supabaseAdmin
      .from('style_rules')
      .select('rule_text')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);

  const goalRaw = campRes.data?.custom_goal || campRes.data?.goal || 'waitlist';
  return {
    productId: prodRes.data?.id || null,
    productName: prodRes.data?.name || 'Your Startup',
    oneLiner: prodRes.data?.one_liner || 'helps teams solve workflow bottlenecks faster',
    targetAudience: prodRes.data?.target_audience || 'Founders & operators',
    websiteUrl: prodRes.data?.website_url || '',
    goal: goalRaw,
    destinationUrl: campRes.data?.destination_url || prodRes.data?.website_url || '',
    tone: styleRes.data?.tone_preset || 'professional',
    styleRule: ruleRes.data?.rule_text || '',
  };
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    return res.status(500).json({ error: 'Server missing SUPABASE_SERVICE_ROLE_KEY.' });
  }

  const token = getBearerToken(req);
  if (!token) {
    return res.status(401).json({ error: 'Missing Authorization bearer token.' });
  }

  const { data: userData, error: userErr } = await supabaseAdmin.auth.getUser(token);
  if (userErr || !userData.user) {
    return res.status(401).json({ error: 'Invalid or expired session.' });
  }
  const userId = userData.user.id;
  const action = new URL(req.url || '/', 'http://localhost').searchParams.get('action') || 'list';

  // 1. GET ?action=list -> return saved LinkedIn opportunities + onboarding startup context + auto-queries
  if (req.method === 'GET' && action === 'list') {
    const [ctx, leadsRes] = await Promise.all([
      getStartupContext(supabaseAdmin, userId),
      supabaseAdmin
        .from('linkedin_opportunities')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(100),
    ]);

    if (leadsRes.error) {
      return res.status(500).json({ error: leadsRes.error.message });
    }

    return res.status(200).json({
      startup: ctx,
      suggested_queries: buildLinkedInQueriesFromOnboarding(ctx),
      opportunities: leadsRes.data || [],
    });
  }

  const body = parseBody(req.body);

  // 2. POST ?action=find -> discover fresh LinkedIn posts using onboarding startup info
  if (req.method === 'POST' && action === 'find') {
    const creditCheck = await hasSufficientCredits(supabaseAdmin, userId, 'linkedin_search', 1);
    if (!creditCheck.allowed) {
      return res.status(402).json({ error: creditCheck.reason || 'Insufficient wallet credits.' });
    }

    const ctx = await getStartupContext(supabaseAdmin, userId);
    const customQuery = typeof body.query === 'string' ? body.query.trim() : '';
    const queries = customQuery
      ? [`site:linkedin.com/posts ${customQuery}`, ...buildLinkedInQueriesFromOnboarding(ctx)]
      : buildLinkedInQueriesFromOnboarding(ctx);

    const existingRes = await supabaseAdmin
      .from('linkedin_opportunities')
      .select('post_url')
      .eq('user_id', userId);
    const existingPostUrls = new Set(
      (existingRes.data || []).map((r) => String(r.post_url || '').trim()),
    );

    const searchRes = await searchLinkedInPosts(queries, existingPostUrls);
    if (!searchRes.error) {
      await recordTrackedAction(supabaseAdmin, {
        userId,
        actionType: 'linkedin_search',
        quantity: Math.max(1, Math.min(queries.length, searchRes.posts.length > 0 ? 1 : queries.length)),
        executionStatus: 'succeeded',
        metadata: { posts_found: searchRes.posts.length, skipped: searchRes.skippedIrrelevant },
      });
    }
    if (searchRes.error && searchRes.posts.length === 0) {
      return res.status(200).json({
        startup: ctx,
        suggested_queries: queries,
        opportunities: [],
        skipped_irrelevant: searchRes.skippedIrrelevant,
        warning: searchRes.error,
      });
    }

    const drafts = await draftLinkedInWithModal(searchRes.posts, ctx);
    if (searchRes.posts.length > 0) {
      await recordTrackedAction(supabaseAdmin, {
        userId,
        actionType: 'ai_draft',
        quantity: searchRes.posts.length,
        executionStatus: 'succeeded',
        metadata: { platform: 'linkedin', count: searchRes.posts.length },
      });
    }
    const rowsToInsert = searchRes.posts.map((p) => {
      const d = drafts[p.post_url];
      return {
        user_id: userId,
        product_id: ctx.productId,
        author_name: p.author_name,
        author_handle: p.author_handle,
        profile_url: p.profile_url,
        post_url: p.post_url,
        post_title: p.post_title,
        post_excerpt: p.post_excerpt,
        signal_tier: p.signal_tier,
        recency_tier: p.recency_tier,
        published_label: p.published_label,
        draft_comment: d.comment,
        draft_connection_note: d.connectionNote,
        draft_dm: d.dm,
        status: 'drafted' as LinkedInStatus,
        source_query: p.source_query,
      };
    });

    if (rowsToInsert.length > 0) {
      const { error: upsertErr } = await supabaseAdmin
        .from('linkedin_opportunities')
        .upsert(rowsToInsert, { onConflict: 'user_id,post_url' });
      if (upsertErr) {
        return res.status(500).json({ error: upsertErr.message });
      }
    }

    const { data: allRows } = await supabaseAdmin
      .from('linkedin_opportunities')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(100);

    return res.status(200).json({
      startup: ctx,
      suggested_queries: queries,
      added_count: rowsToInsert.length,
      skipped_irrelevant: searchRes.skippedIrrelevant,
      opportunities: allRows || [],
    });
  }

  // 3. POST ?action=assist -> Assisted mode: user pastes a LinkedIn post URL + text from LinkedIn/Sales Nav
  if (req.method === 'POST' && action === 'assist') {
    const postUrl = typeof body.post_url === 'string' ? body.post_url.trim().split('?')[0] : '';
    const postText = typeof body.post_text === 'string' ? body.post_text.trim() : '';
    const authorNameInput = typeof body.author_name === 'string' ? body.author_name.trim() : '';

    if (!postUrl || !postText) {
      return res.status(400).json({ error: 'Paste both the LinkedIn post URL and post text.' });
    }

    const ctx = await getStartupContext(supabaseAdmin, userId);
    const author = extractLinkedInAuthor(postUrl, authorNameInput || 'LinkedIn Prospect');
    const post: DiscoveredPost = {
      author_name: authorNameInput || author.authorName,
      author_handle: author.authorHandle,
      profile_url: author.profileUrl,
      post_url: postUrl,
      post_title: postText.slice(0, 140),
      post_excerpt: postText.slice(0, 500),
      signal_tier: classifySignalTier(postText),
      recency_tier: '0_24h',
      published_label: 'Verified by you',
      source_query: 'assisted_paste',
    };

    const drafts = await draftLinkedInWithModal([post], ctx);
    const d = drafts[post.post_url];

    const { data: saved, error: saveErr } = await supabaseAdmin
      .from('linkedin_opportunities')
      .upsert(
        {
          user_id: userId,
          product_id: ctx.productId,
          author_name: post.author_name,
          author_handle: post.author_handle,
          profile_url: post.profile_url,
          post_url: post.post_url,
          post_title: post.post_title,
          post_excerpt: post.post_excerpt,
          signal_tier: post.signal_tier,
          recency_tier: post.recency_tier,
          published_label: post.published_label,
          draft_comment: d.comment,
          draft_connection_note: d.connectionNote,
          draft_dm: d.dm,
          status: 'drafted',
          source_query: 'assisted_paste',
        },
        { onConflict: 'user_id,post_url' },
      )
      .select('*')
      .maybeSingle();

    if (saveErr) {
      return res.status(500).json({ error: saveErr.message });
    }

    return res.status(200).json({ opportunity: saved });
  }

  // 4. POST ?action=draft -> regenerate drafts for an existing opportunity
  if (req.method === 'POST' && action === 'draft') {
    const id = typeof body.id === 'string' ? body.id : '';
    if (!id) return res.status(400).json({ error: 'Missing opportunity id.' });

    const { data: row } = await supabaseAdmin
      .from('linkedin_opportunities')
      .select('*')
      .eq('id', id)
      .eq('user_id', userId)
      .maybeSingle();
    if (!row) return res.status(404).json({ error: 'Opportunity not found.' });

    const ctx = await getStartupContext(supabaseAdmin, userId);
    const post: DiscoveredPost = {
      author_name: row.author_name,
      author_handle: row.author_handle || '',
      profile_url: row.profile_url || row.post_url,
      post_url: row.post_url,
      post_title: row.post_title || '',
      post_excerpt: row.post_excerpt || '',
      signal_tier: row.signal_tier as SignalTier,
      recency_tier: row.recency_tier as RecencyTier,
      published_label: row.published_label || 'Needs date check',
      source_query: row.source_query || '',
    };

    const drafts = await draftLinkedInWithModal([post], ctx);
    const d = drafts[post.post_url];

    const { data: updated, error: updErr } = await supabaseAdmin
      .from('linkedin_opportunities')
      .update({
        draft_comment: d.comment,
        draft_connection_note: d.connectionNote,
        draft_dm: d.dm,
      })
      .eq('id', id)
      .eq('user_id', userId)
      .select('*')
      .maybeSingle();

    if (updErr) return res.status(500).json({ error: updErr.message });
    return res.status(200).json({ opportunity: updated });
  }

  // 5. POST ?action=update -> edit draft texts or update CRM status
  if (req.method === 'POST' && action === 'update') {
    const id = typeof body.id === 'string' ? body.id : '';
    if (!id) return res.status(400).json({ error: 'Missing opportunity id.' });

    const patch: Record<string, unknown> = {};
    if (typeof body.draft_comment === 'string') patch.draft_comment = body.draft_comment;
    if (typeof body.draft_connection_note === 'string') patch.draft_connection_note = body.draft_connection_note;
    if (typeof body.draft_dm === 'string') patch.draft_dm = body.draft_dm;
    if (typeof body.status === 'string') patch.status = body.status;

    const { data: updated, error: updErr } = await supabaseAdmin
      .from('linkedin_opportunities')
      .update(patch)
      .eq('id', id)
      .eq('user_id', userId)
      .select('*')
      .maybeSingle();

    if (updErr) return res.status(500).json({ error: updErr.message });
    return res.status(200).json({ opportunity: updated });
  }

  // 6. POST ?action=content -> generate an original LinkedIn post grounded in onboarding product info
  if (req.method === 'POST' && action === 'content') {
    const theme =
      typeof body.theme === 'string' && body.theme.trim()
        ? body.theme.trim()
        : 'Educational post about the core problem your startup solves';
    const ctx = await getStartupContext(supabaseAdmin, userId);
    const post_text = await generateOriginalLinkedInPost(ctx, theme);
    return res.status(200).json({ post_text, startup: ctx });
  }

  // 7. POST ?action=clear -> clear saved LinkedIn opportunities
  if (req.method === 'POST' && action === 'clear') {
    const { error: delErr } = await supabaseAdmin
      .from('linkedin_opportunities')
      .delete()
      .eq('user_id', userId);
    if (delErr) return res.status(500).json({ error: delErr.message });
    return res.status(200).json({ ok: true });
  }

  return res.status(400).json({ error: 'Unsupported action.' });
}
