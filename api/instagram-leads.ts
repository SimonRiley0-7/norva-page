import type { IncomingMessage, ServerResponse } from 'node:http';
import { createClient } from '@supabase/supabase-js';
import {
  checkUserRateLimit,
  computeInstagramBudget,
  ensureUserWallet,
  hasSufficientCredits,
  recordTrackedAction,
} from './_tracking.js';

interface VercelRequest extends IncomingMessage {
  body?:
    | {
        niche?: string;
        city?: string;
        id?: string;
        draft_dm?: string;
        status?: 'new' | 'drafted' | 'sent' | 'skipped';
      }
    | string;
}

interface VercelResponse extends ServerResponse {
  status: (code: number) => VercelResponse;
  json: (body: unknown) => void;
}

interface RawCandidate {
  title: string;
  link: string;
  snippet: string;
}

interface ExtractedLead {
  name: string;
  handle: string;
  instagram_url: string;
  category: string;
  city: string;
  bio: string;
  contact: string;
}

const EXCLUDE_NON_BUSINESS_RE =
  /\b(food\s*blogger|foodie|meme\s*page|memes|reels\s*creator|fan\s*page|influencer|vlogger|ugc\s*creator|paid\s*collab|dm\s*for\s*promo|review\s*page)\b/i;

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

const EXCLUDED_IG_SEGMENTS = new Set([
  'p',
  'reel',
  'reels',
  'explore',
  'stories',
  'tv',
  'accounts',
  'popular',
  'directory',
  'locations',
  'tags',
  'about',
  'legal',
  'privacy',
  'youtube',
  'facebook',
  'twitter',
  'x',
  'linkedin',
  'whatsapp',
  'tiktok',
  'google',
  'maps',
  'share',
  'sharer',
  'intent',
  'home',
  'login',
  'signup',
  'help',
  'support',
  'blog',
  'press',
  'api',
  'developer',
]);

function isValidIgSlug(slug: string): boolean {
  const s = slug.replace(/^@/, '').toLowerCase().trim();
  if (s.length < 3 || s.length > 30) return false;
  if (EXCLUDED_IG_SEGMENTS.has(s)) return false;
  if (/^reel\d*$/i.test(s) || /^reels\d*$/i.test(s)) return false;
  return /^[a-z0-9._]+$/.test(s);
}

function extractInstagramHandle(link: string, title: string): string | null {
  try {
    const u = new URL(link);
    if (!u.hostname.includes('instagram.com')) return null;
    const seg = u.pathname.split('/').filter(Boolean)[0];
    if (!seg || !isValidIgSlug(seg)) {
      return null;
    }
    return `@${seg.replace(/^@/, '').toLowerCase()}`;
  } catch {
    const m = title.match(/@([a-zA-Z0-9._]+)/);
    return m && isValidIgSlug(m[1]) ? `@${m[1].toLowerCase()}` : null;
  }
}

function extractContact(text: string): string {
  const email = text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
  if (email) return email[0];
  const phone = text.match(/(?:\+?\d[\d\s-]{8,14}\d)/);
  if (phone) return phone[0].trim();
  return 'Instagram DM';
}

function extractCleanName(title: string, handle: string): string {
  const cleaned = title
    .replace(/\(@[^)]+\)/g, '')
    .replace(/•\s*Instagram.*$/i, '')
    .replace(/\|\s*Instagram.*$/i, '')
    .replace(/[-–]\s*Instagram.*$/i, '')
    .trim();
  return cleaned || handle.replace(/^@/, '');
}

function isRealBusinessCandidate(candidate: RawCandidate): boolean {
  const combined = `${candidate.title} ${candidate.snippet}`;
  return !EXCLUDE_NON_BUSINESS_RE.test(combined);
}

function buildPlainNicheText(niche: string): string {
  const parts = niche
    .split(/[,&/|]+|\band\b/i)
    .map((p) => p.trim())
    .filter((p) => p.length >= 2)
    .map((p) => p.replace(/s$/i, ''));
  return Array.from(new Set(parts)).join(' ') || niche;
}

function isSafeExternalUrl(rawUrl: string): boolean {
  try {
    const u = new URL(rawUrl);
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return false;
    const host = u.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host.endsWith('.local') ||
      host.endsWith('.internal') ||
      host === '::1' ||
      host.startsWith('127.') ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      host.startsWith('169.254.') ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(host) ||
      host.startsWith('fc') ||
      host.startsWith('fd')
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

async function extractInstagramFromWebsite(websiteUrl: string): Promise<string | null> {
  if (!isSafeExternalUrl(websiteUrl)) return null;
  const tryFetch = async (url: string): Promise<string | null> => {
    if (!isSafeExternalUrl(url)) return null;
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 3500);
      const resp = await fetch(url, {
        signal: controller.signal,
        redirect: 'error',
        headers: { 'User-Agent': 'Mozilla/5.0 (compatible; NorvaBot/1.0)' },
      });
      clearTimeout(timer);
      if (!resp.ok) return null;
      const html = (await resp.text()).slice(0, 512_000);
      const matches = html.matchAll(/https?:\/\/(?:www\.)?instagram\.com\/([a-zA-Z0-9._]+)/gi);
      for (const m of matches) {
        const slug = (m[1] || '').toLowerCase();
        if (slug && !EXCLUDED_IG_SEGMENTS.has(slug)) {
          return `https://www.instagram.com/${slug}/`;
        }
      }
    } catch {
      // Timeout or blocked website
    }
    return null;
  };

  const homeMatch = await tryFetch(websiteUrl);
  if (homeMatch) return homeMatch;

  // Fallback: check /contact and /about if homepage didn't list Instagram
  for (const path of ['/contact', '/about']) {
    try {
      const subUrl = new URL(path, websiteUrl).toString();
      if (subUrl !== websiteUrl) {
        const match = await tryFetch(subUrl);
        if (match) return match;
      }
    } catch {
      // Ignore invalid URL
    }
  }
  return null;
}

async function findInstagramProfileViaSerper(name: string, city: string): Promise<string | null> {
  const serperKey = (process.env.SERPER_API_KEY || '').trim();
  if (!serperKey) return null;

  // Clean punctuation like "(thane)" or "- Cafe & Bar" for a natural Google query
  const cleanName = name
    .replace(/\([^)]*\)/g, ' ')
    .replace(/[|•–—-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  try {
    const resp = await fetch('https://google.serper.dev/search', {
      method: 'POST',
      headers: {
        'X-API-KEY': serperKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ q: `${cleanName} ${city} instagram`, num: 8 }),
    });
    if (!resp.ok) return null;
    const json = (await resp.json()) as {
      organic?: Array<{ link?: string; title?: string; snippet?: string }>;
    };
    for (const item of json.organic || []) {
      if (!item.link) continue;
      const handle = extractInstagramHandle(item.link, item.title || '');
      if (handle) {
        return `https://www.instagram.com/${handle.replace(/^@/, '')}/`;
      }
    }
    // Second pass: look for (@handle) only on instagram.com results, or instagram.com/<handle> in snippets
    for (const item of json.organic || []) {
      const text = `${item.title || ''} ${item.snippet || ''}`;
      if (item.link && item.link.includes('instagram.com')) {
        const atMatch = text.match(/\(@([a-zA-Z0-9._]{3,30})\)/);
        if (atMatch?.[1] && isValidIgSlug(atMatch[1])) {
          return `https://www.instagram.com/${atMatch[1].toLowerCase()}/`;
        }
      }
      const urlMatch = text.match(/instagram\.com\/([a-zA-Z0-9._]{3,30})/i);
      if (urlMatch?.[1] && isValidIgSlug(urlMatch[1])) {
        return `https://www.instagram.com/${urlMatch[1].toLowerCase()}/`;
      }
    }
  } catch {
    // Ignore Serper lookup failure
  }
  return null;
}

const LEADS_PER_BATCH = 20;

const CHAIN_OR_AGGREGATOR_RE =
  /\b(marriott\.com|hilton\.com|hyatt\.com|accor\.com|tajhotels\.com|ihg\.com|zomato\.com|swiggy\.com|justdial\.com|magicpin\.in|eazydiner\.com|dominos\.co\.in|mcdonaldsindia\.com|starbucks\.in)\b/i;

function matchesRequestedCity(address: string, city: string): boolean {
  const cleanCity = city.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').trim();
  if (cleanCity.length < 3) return true;
  const addrLower = address.toLowerCase();
  return cleanCity.split(/\s+/).every((part) => part.length < 3 || addrLower.includes(part));
}

function buildPlacesQueries(niche: string, city: string): string[] {
  const clean = niche.trim();
  return [
    `${clean} in ${city}`,
    `new ${clean} in ${city}`,
    `specialty coffee bakery bistro in ${city}`,
    `cloud kitchen dessert cafe in ${city}`,
    `fine dining casual restaurant in ${city}`,
  ];
}

async function searchPlacesForBusinesses(
  supabaseAdmin: NonNullable<ReturnType<typeof getSupabaseAdmin>>,
  niche: string,
  city: string,
  existingNames: Set<string>,
  existingHandles: Set<string>,
): Promise<{
  leads: ExtractedLead[];
  source: 'google_places' | 'serper_places' | 'serper' | 'searxng' | 'places_cache';
  filteredOut: number;
  placesApiCalls: number;
  serperApiCalls: number;
  error?: string;
} | null> {
  const googlePlacesKey = (process.env.GOOGLE_PLACES_API_KEY || '').trim();
  const serperKey = (process.env.SERPER_API_KEY || '').trim();
  const queries = buildPlacesQueries(niche, city);
  const cacheKey = `${niche.toLowerCase().trim()}|${city.toLowerCase().trim()}`;

  interface PlaceItem {
    name: string;
    address: string;
    phone: string;
    website: string;
    category: string;
    cachedIgUrl?: string | null;
    cachedHandle?: string | null;
  }

  const collectedPlaces: PlaceItem[] = [];
  const seenBatchNames = new Set<string>();
  let source: 'google_places' | 'serper_places' | 'places_cache' | null = null;
  let placesApiCalls = 0;
  let serperApiCalls = 0;

  // 1. Check shared places_cache first (reuses the other 15 businesses from previous 20-item calls)
  try {
    const { data: cachedRows } = await supabaseAdmin
      .from('places_cache')
      .select('name, address, category, instagram_url, handle')
      .eq('cache_key', cacheKey)
      .order('created_at', { ascending: true })
      .limit(200);

    for (const row of cachedRows || []) {
      const normName = String(row.name || '').toLowerCase().trim();
      const normHandle = String(row.handle || '').toLowerCase().trim();
      if (!normName || existingNames.has(normName) || seenBatchNames.has(normName)) continue;
      if (normHandle && existingHandles.has(normHandle)) continue;
      seenBatchNames.add(normName);
      collectedPlaces.push({
        name: String(row.name),
        address: String(row.address || city),
        phone: '',
        website: '',
        category: String(row.category || niche),
        cachedIgUrl: row.instagram_url ? String(row.instagram_url) : null,
        cachedHandle: row.handle ? String(row.handle) : null,
      });
      source = 'places_cache';
      if (collectedPlaces.length >= LEADS_PER_BATCH * 2) break;
    }
  } catch {
    // Graceful if places_cache table is not yet created
  }

  for (const queryText of queries) {
    if (collectedPlaces.length >= LEADS_PER_BATCH) break;
    let batch: PlaceItem[] = [];

    if (googlePlacesKey) {
      let pageToken: string | undefined;
      for (let page = 0; page < 3; page++) {
        if (collectedPlaces.length >= LEADS_PER_BATCH * 2) break;
        const bodyPayload: Record<string, unknown> = {
          textQuery: queryText,
          maxResultCount: 20,
        };
        if (pageToken) bodyPayload.pageToken = pageToken;

        placesApiCalls += 1;
        const resp = await fetch('https://places.googleapis.com/v1/places:searchText', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Goog-Api-Key': googlePlacesKey,
            'X-Goog-FieldMask':
              'places.displayName,places.formattedAddress,places.nationalPhoneNumber,places.websiteUri,places.primaryTypeDisplayName,nextPageToken',
          },
          body: JSON.stringify(bodyPayload),
        });
        if (!resp.ok) break;

        const json = (await resp.json()) as {
          nextPageToken?: string;
          places?: Array<{
            displayName?: { text?: string };
            formattedAddress?: string;
            nationalPhoneNumber?: string;
            websiteUri?: string;
            primaryTypeDisplayName?: { text?: string };
          }>;
        };
        source = 'google_places';
        const pageItems = (json.places || [])
          .filter((p) => p.displayName?.text)
          .map((p) => ({
            name: p.displayName!.text!,
            address: p.formattedAddress || city,
            phone: p.nationalPhoneNumber || '',
            website: p.websiteUri || '',
            category: p.primaryTypeDisplayName?.text || niche,
          }));
        // Save ALL 20 businesses from this Google Places call into places_cache
        if (pageItems.length > 0) {
          try {
            await supabaseAdmin.from('places_cache').upsert(
              pageItems.map((p) => ({
                cache_key: cacheKey,
                name: p.name,
                address: p.address,
                category: p.category,
                city,
              })),
              { onConflict: 'cache_key,name', ignoreDuplicates: true },
            );
          } catch {
            // Non-blocking cache write
          }
        }

        for (const p of pageItems) {
          if (!matchesRequestedCity(p.address, city)) continue;
          if (p.website && CHAIN_OR_AGGREGATOR_RE.test(p.website)) continue;
          const normName = p.name.toLowerCase().trim();
          if (existingNames.has(normName) || seenBatchNames.has(normName)) continue;
          seenBatchNames.add(normName);
          collectedPlaces.push(p);
          if (collectedPlaces.length >= LEADS_PER_BATCH * 2) break;
        }

        if (collectedPlaces.length >= LEADS_PER_BATCH || !json.nextPageToken || pageItems.length === 0) break;
        pageToken = json.nextPageToken;
      }
    }

    for (const p of batch) {
      if (!matchesRequestedCity(p.address, city)) continue;
      if (p.website && CHAIN_OR_AGGREGATOR_RE.test(p.website)) continue;
      const normName = p.name.toLowerCase().trim();
      if (existingNames.has(normName) || seenBatchNames.has(normName)) continue;
      seenBatchNames.add(normName);
      collectedPlaces.push(p);
      if (collectedPlaces.length >= LEADS_PER_BATCH * 2) break;
    }
  }

  if (!source || collectedPlaces.length === 0) return null;

  const rawLeads = await Promise.all(
    collectedPlaces.map(async (p): Promise<ExtractedLead | null> => {
      let igUrl: string | null =
        p.cachedIgUrl && !p.cachedIgUrl.includes('/explore/search/') ? p.cachedIgUrl : null;
      if (!igUrl && p.website) {
        igUrl = await extractInstagramFromWebsite(p.website);
      }
      if (!igUrl && serperKey) {
        serperApiCalls += 1;
        igUrl = await findInstagramProfileViaSerper(p.name, city);
      }
      if (!igUrl || igUrl.includes('/explore/search/')) {
        return null;
      }

      const rawSlug = new URL(igUrl).pathname.split('/').filter(Boolean)[0] || '';
      if (!isValidIgSlug(rawSlug)) {
        return null;
      }
      const handle = `@${rawSlug.toLowerCase()}`;
      const finalUrl = `https://www.instagram.com/${rawSlug.toLowerCase()}/`;

      // Persist resolved Instagram URL & handle into places_cache so Serper isn't called twice
      if (finalUrl !== p.cachedIgUrl) {
        try {
          await supabaseAdmin
            .from('places_cache')
            .update({ instagram_url: finalUrl, handle })
            .eq('cache_key', cacheKey)
            .eq('name', p.name);
        } catch {
          // Non-blocking cache update
        }
      }

      return {
        name: p.name,
        handle,
        instagram_url: finalUrl,
        category: p.category,
        city,
        bio: `${p.category} · ${p.address}${p.website ? ` · ${p.website}` : ''}`.slice(0, 320),
        contact: p.phone || p.website || 'Instagram DM',
      };
    }),
  );

  const uniqueNew = rawLeads.filter(
    (l): l is ExtractedLead => Boolean(l) && !existingHandles.has(l.handle.toLowerCase()),
  );
  return {
    leads: uniqueNew.slice(0, LEADS_PER_BATCH),
    source,
    filteredOut: Math.max(0, collectedPlaces.length - uniqueNew.length),
    placesApiCalls,
    serperApiCalls,
  };
}

async function searchPublicInstagram(niche: string, city: string): Promise<{
  candidates: RawCandidate[];
  source: 'serper' | 'searxng';
  error?: string;
}> {
  const nicheText = buildPlainNicheText(niche);
  // Plain query without site:/-inurl:/OR operators so Serper free accounts allow it
  const query = `instagram ${nicheText} ${city}`;
  const serperKey = (process.env.SERPER_API_KEY || '').trim();
  const searxUrl = (process.env.SEARXNG_URL || '').trim();

  if (serperKey) {
    const resp = await fetch('https://google.serper.dev/search', {
      method: 'POST',
      headers: {
        'X-API-KEY': serperKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ q: query, num: 20 }),
    });
    if (!resp.ok) {
      const errText = await resp.text();
      return { source: 'serper', candidates: [], error: `Serper error (${resp.status}): ${errText}` };
    }
    const json = (await resp.json()) as {
      organic?: Array<{ title?: string; link?: string; snippet?: string }>;
    };
    return {
      source: 'serper',
      candidates: (json.organic || [])
        .filter((r) => r.link && r.title)
        .map((r) => ({
          title: String(r.title),
          link: String(r.link),
          snippet: String(r.snippet || ''),
        })),
    };
  }

  if (searxUrl) {
    const u = `${searxUrl.replace(/\/$/, '')}/search?q=${encodeURIComponent(query)}&format=json`;
    const resp = await fetch(u);
    if (resp.ok) {
      const json = (await resp.json()) as {
        results?: Array<{ title?: string; url?: string; content?: string }>;
      };
      return {
        source: 'searxng',
        candidates: (json.results || [])
          .filter((r) => r.url && r.title)
          .map((r) => ({
            title: String(r.title),
            link: String(r.url),
            snippet: String(r.content || ''),
          })),
      };
    }
  }

  return {
    source: 'serper',
    candidates: [],
    error: 'SERPER_API_KEY is not loaded yet — restart `npm run dev` so Vite picks up .env.',
  };
}

function shortLeadName(name: string): string {
  return name
    .replace(/\s*\([^)]*\)\s*/g, ' ')
    .split(/\s+[-–|:]\s+/)[0]
    .replace(/\s+/g, ' ')
    .trim() || name;
}

function fallbackDraftDm(params: {
  lead: ExtractedLead;
  productName: string;
  oneLiner: string;
  tone: string;
}): string {
  const { lead, productName, oneLiner, tone } = params;
  const shortName = shortLeadName(lead.name);
  const shortPitch = oneLiner.replace(/\.$/, '').slice(0, 110);
  if (tone === 'casual') {
    return `hey ${shortName} team! love what you're doing in ${lead.city}. building ${productName} (${shortPitch}) — happy to share a quick look if useful.`;
  }
  return `Hey ${shortName} team! Love what you're doing in ${lead.city}. We're building ${productName} — it ${shortPitch}. Happy to share a quick look if helpful!`;
}

async function draftWithModal(params: {
  leads: ExtractedLead[];
  productName: string;
  oneLiner: string;
  tone: string;
  styleRule: string;
  voiceSamples?: string[];
  lowercasePreferred?: boolean;
  styleTraits?: string[];
}): Promise<Record<string, string>> {
  const modalUrl = (process.env.MODAL_INFERENCE_URL || '').trim();
  const modalKey = (process.env.NORVA_MODEL_API_KEY || '').trim();
  const drafts: Record<string, string> = {};

  if (!modalUrl || params.leads.length === 0) {
    for (const lead of params.leads) {
      drafts[lead.handle] = fallbackDraftDm({
        lead,
        productName: params.productName,
        oneLiner: params.oneLiner,
        tone: params.tone,
      });
    }
    return drafts;
  }

  const angles = [
    'Open with their specific category/city and ask a quick casual question related to the problem without copying what_it_does verbatim.',
    'Keep it ultra-short (1-2 crisp sentences): compliment their local presence, then paraphrase what the product helps with in fresh everyday words.',
    'Lead with a warm founder-to-owner opener referencing their business type, and ask if they are open to a quick 30-second look.',
    'Open casually about spotting their page in this city, and explain the benefit in plain conversational phrasing — never repeat the exact wording of what_it_does.',
    'Keep it light and respectful: greet their short business name, mention what they do, and offer a quick feedback chat.',
  ];

  try {
    const items = params.leads.map((lead, idx) => ({
      id: lead.handle,
      messages: [
        {
          role: 'system',
          content: `Write a short, natural 1-2 sentence Instagram intro DM as the founder of "${params.productName}". Strictly mirror the voice, casing (lowercase if lowercase_preferred is true), and slang of voice_samples. Greet them casually by their short business name, mention their business naturally, and vary your wording for each lead. HARD RULES: NO hashtags (#), NO em-dashes or en-dashes (— or –), NEVER copy "what_it_does" word-for-word, and NEVER mention Norva, "growth assistant", or "founder_product".`,
        },
        {
          role: 'user',
          content: JSON.stringify({
            platform: 'instagram',
            voice_dna: params.tone,
            lowercase_preferred: Boolean(params.lowercasePreferred),
            style_traits: params.styleTraits || [],
            voice_samples: (params.voiceSamples || []).slice(0, 6),
            rule: params.styleRule || 'short intro DM as the founder, 1-2 sentences, no hype',
            variation_angle: angles[idx % angles.length],
            product_name: params.productName,
            what_it_does: params.oneLiner,
            lead: {
              ...lead,
              short_name: shortLeadName(lead.name),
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
      body: JSON.stringify({ items, max_tokens: 140, temperature: 0.65 }),
    });

    if (resp.ok) {
      const json = (await resp.json()) as { results?: Array<{ id?: string; reply?: string }> };
      for (const r of json.results || []) {
        if (!r.id || !r.reply) continue;
        const text = r.reply
          .replace(/\s*[—–]\s*/g, ', ')
          .replace(/#\w+/g, '')
          .replace(/\*/g, '')
          .replace(/\s{2,}/g, ' ')
          .trim();
        const finalDm = params.lowercasePreferred
          ? text
              .replace(/^([A-Z])(?=[a-z])/, (m) => m.toLowerCase())
              .replace(/([.!?]\s+)([A-Z])(?=[a-z])/g, (_, sep, ch) => `${sep}${ch.toLowerCase()}`)
          : text;
        const leakedNorva =
          /\b(founder_product|casual founder here)\b/i.test(finalDm) ||
          (params.productName.toLowerCase() !== 'norva' &&
            /\b(i'm norva|i am norva|growth assistant|founder-grade)\b/i.test(finalDm));
        if (!leakedNorva) {
          drafts[r.id] = finalDm;
        }
      }
    }
  } catch {
    // Fall back to deterministic Voice-DNA drafts below
  }

  for (const lead of params.leads) {
    if (!drafts[lead.handle]) {
      drafts[lead.handle] = fallbackDraftDm({
        lead,
        productName: params.productName,
        oneLiner: params.oneLiner,
        tone: params.tone,
      });
    }
  }

  return drafts;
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

  const url = new URL(req.url || '/api/instagram-leads', 'http://localhost');
  const action = url.searchParams.get('action') || 'list';

async function getCustomerInstagramSummary(
  supabaseAdmin: NonNullable<ReturnType<typeof getSupabaseAdmin>>,
  userId: string,
  leads: Array<{ status?: string; outcome_verified?: boolean }>,
) {
  const [wallet, searchLedgerRes] = await Promise.all([
    ensureUserWallet(supabaseAdmin, userId),
    supabaseAdmin
      .from('usage_ledger')
      .select('quantity, customer_charge_paise')
      .eq('user_id', userId)
      .eq('action_type', 'instagram_search')
      .eq('execution_status', 'succeeded'),
  ]);

  const budget = computeInstagramBudget(wallet);

  let searchesUsed = 0;
  let creditUsedPaise = 0;
  for (const row of searchLedgerRes.data || []) {
    searchesUsed += Number(row.quantity || 0);
    creditUsedPaise += Number(row.customer_charge_paise || 0);
  }

  const counts = {
    total_leads: leads.length,
    drafted: 0,
    sent: 0,
    replied: 0,
    interested: 0,
    signed_up: 0,
    onboarded: 0,
    not_interested: 0,
  };
  for (const l of leads) {
    const s = l.status || 'new';
    if (s === 'drafted') counts.drafted += 1;
    if (s === 'sent' || s === 'replied' || s === 'interested' || s === 'signed_up' || s === 'onboarded') {
      counts.sent += 1;
    }
    if (s === 'replied' || s === 'interested' || s === 'signed_up' || s === 'onboarded') {
      counts.replied += 1;
    }
    if (s === 'interested' || s === 'signed_up' || s === 'onboarded') {
      counts.interested += 1;
    }
    if (s === 'signed_up' || s === 'onboarded') counts.signed_up += 1;
    if (s === 'onboarded') counts.onboarded += 1;
    if (s === 'not_interested') counts.not_interested += 1;
  }

  return {
    price_per_search_paise: 40,
    searches_used: searchesUsed,
    searches_remaining: budget.leads_remaining,
    wallet_searches_remaining: budget.wallet_leads_remaining,
    credit_used_paise: creditUsedPaise,
    credit_remaining_paise: budget.effective_available_paise,
    wallet_balance_paise: budget.wallet_balance_paise,
    budget_cap_paise: budget.budget_cap_paise,
    cap_spent_paise: budget.cap_spent_paise,
    cap_remaining_paise: budget.cap_remaining_paise,
    ...counts,
  };
}

  // 1. GET ?action=list
  if (req.method === 'GET' && action === 'list') {
    const { data, error } = await supabaseAdmin
      .from('instagram_leads')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(100);

    if (error) return res.status(500).json({ error: error.message });
    const rows = data || [];
    const summary = await getCustomerInstagramSummary(supabaseAdmin, userId, rows);
    return res.status(200).json({ leads: rows, summary });
  }

  // 2. POST ?action=find -> discover public Instagram businesses, filter bloggers/memes, draft DMs
  if (req.method === 'POST' && action === 'find') {
    const rl = await checkUserRateLimit(supabaseAdmin, userId, 'instagram_find', 15, 3600);
    if (!rl.allowed) {
      return res.status(429).json({
        error: `Rate limit reached (15 searches/hour). Try again in ${Math.ceil(rl.retryAfterSeconds / 60)} minute(s).`,
      });
    }
    const body = parseBody(req.body);
    const niche = (typeof body.niche === 'string' && body.niche.trim()) || 'Cafes & Restaurants';
    const city = (typeof body.city === 'string' && body.city.trim()) || 'Pune';

    const [prodRes, styleRes, ruleRes, existingRes] = await Promise.all([
      supabaseAdmin
        .from('products')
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
      supabaseAdmin
        .from('instagram_leads')
        .select('name, handle')
        .eq('user_id', userId),
    ]);

    const existingNames = new Set(
      (existingRes.data || []).map((r) => String(r.name || '').toLowerCase().trim()),
    );
    const existingHandles = new Set(
      (existingRes.data || []).map((r) => String(r.handle || '').toLowerCase().trim()),
    );

    const productId = prodRes.data?.id || null;
    const productName = prodRes.data?.name || 'BiteDash';
    const oneLiner =
      prodRes.data?.one_liner || 'helps local businesses accept direct zero-commission pickup orders';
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

    let extracted: ExtractedLead[] = [];
    let filteredOut = 0;
    let source: string = 'google_places';

    const creditCheck = await hasSufficientCredits(supabaseAdmin, userId, 'instagram_search', 1);
    if (!creditCheck.allowed) {
      return res.status(402).json({ error: creditCheck.reason || 'Insufficient wallet credits.' });
    }
    const walletBefore = await ensureUserWallet(supabaseAdmin, userId);
    const budgetBefore = computeInstagramBudget(walletBefore);
    const maxAffordableLeads = Math.min(LEADS_PER_BATCH, budgetBefore.leads_remaining);
    if (maxAffordableLeads <= 0) {
      return res.status(402).json({ error: 'Insufficient Instagram lead credits or budget cap reached.' });
    }

    // Prefer Google Places / Serper Places (returns real verified businesses, zero bloggers/memes)
    const placesResult = await searchPlacesForBusinesses(
      supabaseAdmin,
      niche,
      city,
      existingNames,
      existingHandles,
    );
    if (placesResult && placesResult.leads.length > 0) {
      source = placesResult.source;
      const seenHandles = new Set<string>();
      for (const lead of placesResult.leads) {
        if (seenHandles.has(lead.handle)) continue;
        seenHandles.add(lead.handle);
        extracted.push(lead);
        if (extracted.length >= maxAffordableLeads) break;
      }
      const missingHandles = extracted.filter((l) => l.instagram_url.includes('/explore/search/')).length;
      // ₹0.40 per qualified Instagram lead delivered (₹100 = 250 leads)
      if (extracted.length > 0) {
        await recordTrackedAction(supabaseAdmin, {
          userId,
          actionType: 'instagram_search',
          quantity: extracted.length,
          executionStatus: 'succeeded',
          metadata: {
            niche,
            city,
            total_results: extracted.length + placesResult.filteredOut,
            duplicates_rejected: placesResult.filteredOut,
            irrelevant_rejected: 0,
            qualified_leads: extracted.length,
            missing_handles: missingHandles,
            source,
          },
        });
      }
      // Internal provider logs only (customer_charge = 0 so customer isn't double-charged)
      if (placesResult.placesApiCalls > 0) {
        await recordTrackedAction(supabaseAdmin, {
          userId,
          actionType: 'instagram_places',
          quantity: placesResult.placesApiCalls,
          executionStatus: 'succeeded',
          overrideCustomerChargePaise: 0,
          metadata: { niche, city, leads_found: extracted.length, source },
        });
      }
      if (placesResult.serperApiCalls > 0) {
        await recordTrackedAction(supabaseAdmin, {
          userId,
          actionType: 'instagram_serper',
          quantity: placesResult.serperApiCalls,
          executionStatus: 'succeeded',
          overrideCustomerChargePaise: 0,
          metadata: { niche, city, leads_found: extracted.length, source: 'serper_lookup' },
        });
      }
      filteredOut = placesResult.filteredOut;
    } else {
      return res.status(400).json({
        error:
          'No new businesses with verified website Instagram handles found for this query. Try another city or niche (₹0.00 charged).',
      });
    }

    const drafts = await draftWithModal({
      leads: extracted,
      productName,
      oneLiner,
      tone,
      styleRule,
      voiceSamples,
      lowercasePreferred,
      styleTraits,
    });
    if (extracted.length > 0) {
      await recordTrackedAction(supabaseAdmin, {
        userId,
        actionType: 'ai_draft',
        quantity: extracted.length,
        executionStatus: 'succeeded',
        metadata: { platform: 'instagram', count: extracted.length },
      });
    }

    const rowsToSave = extracted.map((lead) => ({
      user_id: userId,
      product_id: productId,
      name: lead.name,
      handle: lead.handle,
      instagram_url: lead.instagram_url,
      category: lead.category,
      city: lead.city,
      bio: lead.bio,
      contact: lead.contact,
      draft_dm: drafts[lead.handle] || null,
      status: drafts[lead.handle] ? 'drafted' : 'new',
      source_query: `${niche} · ${city}`,
    }));

    if (rowsToSave.length > 0) {
      const { error: upsertError } = await supabaseAdmin
        .from('instagram_leads')
        .upsert(rowsToSave, { onConflict: 'user_id,handle' });
      if (upsertError) {
        return res.status(500).json({ error: `Failed to save leads: ${upsertError.message}` });
      }
    }

    const { data: savedLeads } = await supabaseAdmin
      .from('instagram_leads')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(100);

    const finalLeads = savedLeads || rowsToSave;
    const summary = await getCustomerInstagramSummary(supabaseAdmin, userId, finalLeads);

    return res.status(200).json({
      source,
      filteredOut,
      foundCount: rowsToSave.length,
      leads: finalLeads,
      summary,
    });
  }

  // 3. POST ?action=draft -> regenerate intro DM for one lead
  if (req.method === 'POST' && action === 'draft') {
    const body = parseBody(req.body);
    const id = typeof body.id === 'string' ? body.id : '';
    if (!id) return res.status(400).json({ error: 'Missing lead id.' });

    const [leadRes, prodRes, styleRes, ruleRes] = await Promise.all([
      supabaseAdmin
        .from('instagram_leads')
        .select('*')
        .eq('id', id)
        .eq('user_id', userId)
        .maybeSingle(),
      supabaseAdmin
        .from('products')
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

    const leadRow = leadRes.data;
    if (!leadRow) return res.status(404).json({ error: 'Lead not found.' });

    const drafts = await draftWithModal({
      leads: [
        {
          name: leadRow.name,
          handle: leadRow.handle,
          instagram_url: leadRow.instagram_url,
          category: leadRow.category || 'Business',
          city: leadRow.city || '',
          bio: leadRow.bio || '',
          contact: leadRow.contact || 'Instagram DM',
        },
      ],
      productName: prodRes.data?.name || 'BiteDash',
      oneLiner:
        prodRes.data?.one_liner || 'helps local businesses accept direct zero-commission pickup orders',
      tone: styleRes.data?.tone_preset || 'casual',
      styleRule: ruleRes.data?.rule_text || '',
    });

    const draftDm = drafts[leadRow.handle];
    const { data: updated } = await supabaseAdmin
      .from('instagram_leads')
      .update({ draft_dm: draftDm, status: 'drafted' })
      .eq('id', id)
      .eq('user_id', userId)
      .select('*')
      .maybeSingle();

    return res.status(200).json({ lead: updated });
  }

  // 4. POST ?action=update -> edit DM or update funnel stage with timestamp
  if (req.method === 'POST' && action === 'update') {
    const body = parseBody(req.body);
    const id = typeof body.id === 'string' ? body.id : '';
    if (!id) return res.status(400).json({ error: 'Missing lead id.' });

    const validStatuses = new Set([
      'new',
      'drafted',
      'sent',
      'replied',
      'interested',
      'signed_up',
      'onboarded',
      'not_interested',
      'skipped',
    ]);

    const patch: Record<string, unknown> = {};
    if (typeof body.draft_dm === 'string') patch.draft_dm = body.draft_dm.trim();
    if (typeof body.status === 'string' && validStatuses.has(body.status)) {
      patch.status = body.status;
      const { data: curRow } = await supabaseAdmin
        .from('instagram_leads')
        .select('stage_timestamps')
        .eq('id', id)
        .eq('user_id', userId)
        .maybeSingle();
      const prevTs =
        curRow?.stage_timestamps && typeof curRow.stage_timestamps === 'object'
          ? (curRow.stage_timestamps as Record<string, string>)
          : {};
      patch.stage_timestamps = {
        ...prevTs,
        [body.status]: new Date().toISOString(),
      };
    }

    const { data, error } = await supabaseAdmin
      .from('instagram_leads')
      .update(patch)
      .eq('id', id)
      .eq('user_id', userId)
      .select('*')
      .maybeSingle();

    if (error) return res.status(500).json({ error: error.message });
    return res.status(200).json({ lead: data });
  }

  // 5. POST ?action=clear -> delete all saved Instagram leads for this user
  if (req.method === 'POST' && action === 'clear') {
    const { error } = await supabaseAdmin
      .from('instagram_leads')
      .delete()
      .eq('user_id', userId);
    if (error) return res.status(500).json({ error: error.message });
    return res.status(200).json({ cleared: true });
  }

  return res.status(405).json({ error: 'Method or action not supported.' });
}
