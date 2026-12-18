import type { OnboardingTone } from '../components/onboarding/OnboardingWizard';

export interface StyleFingerprint {
  sourceType: 'whatsapp' | 'x_archive' | 'linkedin_csv' | 'reddit' | 'pasted' | 'preset';
  fileName?: string;
  selectedSender?: string;
  availableSenders?: string[];
  messageCount: number;
  avgWords: number;
  lowercasePct: number;
  emojiFreePct: number;
  recommendedTone: OnboardingTone;
  traits: string[];
  sampleMessages: string[];
}

const SYSTEM_LINE_PATTERNS = [
  /messages and calls are end-to-end encrypted/i,
  /<media omitted>/i,
  /image omitted/i,
  /video omitted/i,
  /audio omitted/i,
  /sticker omitted/i,
  /gif omitted/i,
  /document omitted/i,
  /this message was deleted/i,
  /you deleted this message/i,
  /missed voice call/i,
  /missed video call/i,
  /created group/i,
  /added you/i,
  /changed the subject/i,
];

const EMOJI_REGEX = /[\p{Emoji_Presentation}\p{Extended_Pictographic}]/u;

function cleanMessageText(raw: string): string {
  return raw
    .replace(/https?:\/\/\S+/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function isUsefulMessage(text: string): boolean {
  if (!text || text.length < 12) return false;
  if (SYSTEM_LINE_PATTERNS.some((re) => re.test(text))) return false;
  const words = text.split(/\s+/).filter(Boolean);
  return words.length >= 3;
}

export interface ParsedWhatsAppChat {
  senders: string[];
  messagesBySender: Record<string, string[]>;
}

/**
 * Parses iOS (`[DD/MM/YY, HH:MM:SS] Name: msg`) and Android (`DD/MM/YY, HH:MM - Name: msg`)
 * WhatsApp .txt exports, including multi-line messages.
 */
export function parseWhatsAppTxt(content: string): ParsedWhatsAppChat {
  const lines = content.split(/\r?\n/);
  // Strip invisible LTR/RTL marks that WhatsApp inserts
  const sanitize = (s: string) => s.replace(/[\u200e\u200f\ufeff]/g, '');

  const iosRe = /^\[?\d{1,4}[\/.\-]\d{1,2}[\/.\-]\d{2,4},\s*\d{1,2}:\d{2}(?::\d{2})?(?:\s*[APap][Mm])?\]\s+([^:]+?):\s(.*)$/;
  const androidRe = /^\d{1,4}[\/.\-]\d{1,2}[\/.\-]\d{2,4},\s*\d{1,2}:\d{2}(?:\s*[APap][Mm])?\s*[-–]\s+([^:]+?):\s(.*)$/;

  const messagesBySender: Record<string, string[]> = {};
  let currentSender: string | null = null;
  let currentBuffer = '';

  const flush = () => {
    if (!currentSender) return;
    const cleaned = cleanMessageText(currentBuffer);
    if (isUsefulMessage(cleaned)) {
      if (!messagesBySender[currentSender]) messagesBySender[currentSender] = [];
      messagesBySender[currentSender].push(cleaned);
    }
    currentSender = null;
    currentBuffer = '';
  };

  for (const rawLine of lines) {
    const line = sanitize(rawLine);
    const match = line.match(iosRe) || line.match(androidRe);
    if (match) {
      flush();
      const sender = match[1].trim();
      const text = match[2].trim();
      // Ignore system notifications without real sender
      if (sender && !SYSTEM_LINE_PATTERNS.some((re) => re.test(text))) {
        currentSender = sender;
        currentBuffer = text;
      }
    } else if (currentSender) {
      currentBuffer += ` ${line.trim()}`;
    }
  }
  flush();

  const senders = Object.keys(messagesBySender).sort(
    (a, b) => (messagesBySender[b]?.length ?? 0) - (messagesBySender[a]?.length ?? 0),
  );

  return { senders, messagesBySender };
}

/**
 * Parses X (Twitter) archive `tweets.js` (`window.YTD.tweets.part0 = [...]`) or JSON array.
 */
export function parseXArchive(content: string): string[] {
  const stripped = content
    .replace(/^\s*window\.YTD\.[^=]+=\s*/, '')
    .trim()
    .replace(/;$/, '');

  const parsed = JSON.parse(stripped) as Array<{
    tweet?: { full_text?: string; text?: string };
    full_text?: string;
    text?: string;
  }>;

  if (!Array.isArray(parsed)) return [];

  const results: string[] = [];
  for (const item of parsed) {
    const raw = item.tweet?.full_text || item.tweet?.text || item.full_text || item.text || '';
    if (!raw || raw.startsWith('RT @')) continue;
    const cleaned = cleanMessageText(raw.replace(/@\w+/g, ''));
    if (isUsefulMessage(cleaned)) results.push(cleaned);
  }
  return results;
}

/**
 * Parses simple CSV (e.g. LinkedIn Shares.csv / Messages.csv) by extracting text-heavy columns.
 */
export function parseCsvPosts(content: string): string[] {
  const lines = content.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length < 2) return [];

  const results: string[] = [];
  for (let i = 1; i < lines.length; i++) {
    // Split CSV respecting quotes
    const cols = lines[i].match(/("([^"]|"")*"|[^,]*)(,|$)/g) || [];
    const bestCol = cols
      .map((c) => c.replace(/,$/, '').replace(/^"|"$/g, '').replace(/""/g, '"').trim())
      .sort((a, b) => b.length - a.length)[0];

    if (bestCol) {
      const cleaned = cleanMessageText(bestCol);
      if (isUsefulMessage(cleaned)) results.push(cleaned);
    }
  }
  return results;
}

/**
 * Parses pasted X / LinkedIn / Reddit replies separated by newlines.
 */
export function parsePastedReplies(text: string): string[] {
  return text
    .split(/\n+/)
    .map((line) => cleanMessageText(line.replace(/^[-•*"']+|["']+$/g, '')))
    .filter(isUsefulMessage);
}

/**
 * Computes a quantitative Style Fingerprint + top representative few-shot examples.
 */
export function analyzeWritingStyle(
  messages: string[],
  meta: {
    sourceType: StyleFingerprint['sourceType'];
    fileName?: string;
    selectedSender?: string;
    availableSenders?: string[];
  },
): StyleFingerprint {
  if (messages.length === 0) {
    return {
      ...meta,
      messageCount: 0,
      avgWords: 0,
      lowercasePct: 0,
      emojiFreePct: 100,
      recommendedTone: 'casual',
      traits: ['No valid messages detected yet'],
      sampleMessages: [],
    };
  }

  let totalWords = 0;
  let lowercaseStarts = 0;
  let emojiFree = 0;
  let exclamationFree = 0;
  let technicalHits = 0;

  const techWords = /\b(api|oauth|sql|sdk|cli|deploy|build|ship|bug|latency|workflow|saas|beta)\b/i;

  for (const msg of messages) {
    const words = msg.split(/\s+/).filter(Boolean);
    totalWords += words.length;
    if (/^[a-z]/.test(msg)) lowercaseStarts++;
    if (!EMOJI_REGEX.test(msg)) emojiFree++;
    if (!msg.includes('!')) exclamationFree++;
    if (techWords.test(msg)) technicalHits++;
  }

  const n = messages.length;
  const avgWords = Math.round(totalWords / n);
  const lowercasePct = Math.round((lowercaseStarts / n) * 100);
  const emojiFreePct = Math.round((emojiFree / n) * 100);
  const exclamationFreePct = Math.round((exclamationFree / n) * 100);

  let recommendedTone: OnboardingTone = 'casual';
  if (technicalHits / n > 0.18) {
    recommendedTone = 'builder';
  } else if (lowercasePct < 25 && exclamationFreePct < 75) {
    recommendedTone = 'warm';
  }

  const traits: string[] = [];
  if (lowercasePct >= 45) traits.push('Lowercase natural');
  else traits.push('Standard capitalization');

  if (avgWords <= 14) traits.push(`Short & direct (~${avgWords} words)`);
  else traits.push(`Detailed (~${avgWords} words)`);

  if (emojiFreePct >= 85) traits.push('Zero / minimal emojis');
  if (exclamationFreePct >= 80) traits.push('Low hype');
  if (technicalHits / n > 0.18) traits.push('Builder vocabulary');

  // Pick up to 6 diverse medium-length representative samples (6–32 words)
  const candidates = messages.filter((m) => {
    const wc = m.split(/\s+/).length;
    return wc >= 6 && wc <= 36;
  });
  const pool = candidates.length >= 3 ? candidates : messages;
  const step = Math.max(1, Math.floor(pool.length / 6));
  const sampleMessages: string[] = [];
  for (let i = 0; i < pool.length && sampleMessages.length < 6; i += step) {
    sampleMessages.push(pool[i]);
  }

  return {
    ...meta,
    messageCount: n,
    avgWords,
    lowercasePct,
    emojiFreePct,
    recommendedTone,
    traits,
    sampleMessages,
  };
}
