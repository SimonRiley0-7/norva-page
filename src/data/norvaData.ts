export type Platform = 'reddit' | 'x' | 'linkedin';
export type CampaignGoal = 'waitlist' | 'downloads';
export type QueueStatus = 'pending_review' | 'approved' | 'skipped';

export interface QueueItem {
  id: string;
  platform: Platform;
  community: string;
  authorHandle: string;
  postTitle: string;
  postExcerpt: string;
  postUrl: string;
  allowsLinks: boolean;
  ruleNotes: string;
  executionMode: 'human_review' | 'auto_api' | 'assisted_open';
  trackingRef: string;
  draftText: string;
  status: QueueStatus;
  scheduledFor?: string;
}

export interface VoiceSource {
  id: string;
  label: string;
  method: string;
  sampleCount: number;
  status: 'connected' | 'ready';
  summary: string;
}

export const VOICE_SOURCES: VoiceSource[] = [
  {
    id: 'reddit',
    label: 'Reddit OAuth',
    method: 'GET /user/{name}/comments',
    sampleCount: 30,
    status: 'connected',
    summary: 'mostly lowercase, direct, ~12 words/sentence, uses contractions, zero exclamation marks',
  },
  {
    id: 'whatsapp',
    label: 'WhatsApp Export (.txt)',
    method: 'Founder-authored lines only',
    sampleCount: 142,
    status: 'ready',
    summary: 'casual, short 2-sentence bursts, starts with "honestly" or "yeah", zero emojis',
  },
  {
    id: 'x_archive',
    label: 'X Archive (tweets.js)',
    method: 'Zero-cost local parse (no $200/mo API)',
    sampleCount: 85,
    status: 'ready',
    summary: 'punchy technical tone, ~14 words/sentence, avoids hype adjectives',
  },
];

export const INITIAL_QUEUE_ITEMS: QueueItem[] = [
  {
    id: 'q-1',
    platform: 'reddit',
    community: 'r/SaaS',
    authorHandle: 'u/indie_builder_99',
    postTitle: 'How are you getting your first 100 waitlist signups without sounding like a spam bot?',
    postExcerpt:
      'Every time I try automated outreach or generic ChatGPT replies, mods flag it or people instantly smell the AI phrasing. Looking for a workflow that actually answers questions first.',
    postUrl: 'https://reddit.com/r/SaaS/comments/demo1',
    allowsLinks: true,
    ruleNotes: 'Links allowed only after answering the question directly. Max 1 self-promo mention.',
    executionMode: 'human_review',
    trackingRef: 'norva_rd_9a8f12',
    draftText:
      'honestly the biggest giveaway is when a reply opens with hype instead of solving the thread first. what worked for us was pulling our own past comments to match sentence length and stripping every markdown bold/bullet. if you want to see how we automated the queue with a 90m pacing gap, happy to share our waitlist link: https://norva.app/r/norva_rd_9a8f12',
    status: 'pending_review',
  },
  {
    id: 'q-2',
    platform: 'reddit',
    community: 'r/productivity',
    authorHandle: 'u/mac_minimalist',
    postTitle: 'Any lightweight Mac app for tracking founder outreach without bloated CRMs?',
    postExcerpt:
      'Tried HubSpot and Attio and they feel way too heavy for a solo founder. Just need something fast that tracks real signups and desktop downloads.',
    postUrl: 'https://reddit.com/r/productivity/comments/demo2',
    allowsLinks: false,
    ruleNotes: 'No direct promotional links in comments (allows_links = false). Offer helpful advice only.',
    executionMode: 'human_review',
    trackingRef: 'norva_rd_4c1e07',
    draftText:
      'ran into this too with full CRMs. for solo launches you really only need three numbers: posts answered, unique link clicks without bot previews, and verified signups from your backend webhook. keep a simple spreadsheet or lightweight queue with a strict 3-replies-a-day cap so you never burn your account.',
    status: 'pending_review',
  },
  {
    id: 'q-3',
    platform: 'x',
    community: 'X · Build in Public',
    authorHandle: '@dev_launches',
    postTitle: 'Cold DMs on X are dead. Helpful replies in active threads still convert 10x better.',
    postExcerpt:
      'Spent 2 hours today replying to founders asking about macOS installer tracking. 4 real .dmg downloads just from answering genuinely.',
    postUrl: 'https://x.com/dev_launches/status/demo3',
    allowsLinks: true,
    ruleNotes: 'Public reply via X OAuth. No cold DMs. Spaced 90+ min apart.',
    executionMode: 'auto_api',
    trackingRef: 'norva_x_7b2d19',
    draftText:
      'yeah 100% agree. answering the exact question first beats cold DMs every time, especially when you track real .dmg and .exe downloads instead of vanity impressions.',
    status: 'approved',
    scheduledFor: 'Today · 16:30',
  },
];

export const BANNED_AI_SLOP = [
  'game-changer',
  'revolutionize',
  'delighted',
  'thrilled',
  'look no further',
  'supercharge',
  'unlock your',
  'seamless',
  'cutting-edge',
  'leverage',
];
