import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Download,
  ExternalLink,
  FileText,
  Globe,
  ImagePlus,
  Instagram,
  Loader2,
  MessageSquare,
  Rocket,
  ShieldCheck,
  Sparkles,
  Upload,
  Users,
  Wand2,
  X,
} from 'lucide-react';
import {
  analyzeWritingStyle,
  parseCsvPosts,
  parsePastedReplies,
  parseWhatsAppTxt,
  parseXArchive,
  type ParsedWhatsAppChat,
  type StyleFingerprint,
} from '../../lib/styleAnalyzer';
import {
  analyzeRedditStyle,
  disconnectReddit,
  getRedditStatus,
  startRedditConnect,
  type RedditConnectionStatus,
} from '../../lib/redditAuth';
import { BorderBeam } from '../BorderBeam';

export type OnboardingGoal = 'waitlist' | 'downloads' | 'custom';
export type OnboardingPlatform = 'reddit' | 'x' | 'linkedin';
export type OnboardingTone = 'casual' | 'builder' | 'warm';

export interface OnboardingData {
  productName: string;
  productLogo?: string;
  productUrl: string;
  oneLiner: string;
  audience: string;
  goal: OnboardingGoal;
  customGoal: string;
  destinationUrl: string;
  platforms: OnboardingPlatform[];
  durationDays: number;
  customStartDate?: string;
  customEndDate?: string;
  pacing: 'conservative' | 'standard';
  tone: OnboardingTone;
  redditConnected: boolean;
  xConnected?: boolean;
  linkedinConnected?: boolean;
  pastedSamples: string;
  uploadedFileName: string;
  styleFingerprint?: StyleFingerprint;
  styleRule: string;
}

interface OnboardingWizardProps {
  userName: string;
  initialData?: Partial<OnboardingData>;
  initialStep?: 1 | 2 | 3 | 4 | 5;
  onComplete: (data: OnboardingData) => void;
}

const INSTAGRAM_ONLY = import.meta.env.VITE_INSTAGRAM_ONLY === 'true';

function RedditIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="10.5" fill="#FF4500" />
      <path
        fill="#FFFFFF"
        d="M17.5 12c0-.76-.62-1.38-1.38-1.38-.37 0-.7.15-.95.39-.94-.67-2.23-1.1-3.66-1.15l.62-2.94 2.04.43c.02.52.45.94.98.94.54 0 .98-.44.98-.98s-.44-.98-.98-.98c-.39 0-.72.22-.88.55l-2.28-.48a.29.29 0 0 0-.35.22l-.69 3.29c-1.46.04-2.77.47-3.72 1.15-.25-.24-.58-.39-.95-.39-.76 0-1.38.62-1.38 1.38 0 .56.34 1.04.82 1.26-.02.14-.03.28-.03.42 0 2.13 2.48 3.86 5.54 3.86s5.54-1.73 5.54-3.86c0-.14-.01-.28-.03-.42.48-.22.81-.7.81-1.26z"
      />
      <circle cx="9.85" cy="12.5" r="0.92" fill="#FF4500" />
      <circle cx="14.15" cy="12.5" r="0.92" fill="#FF4500" />
      <path
        fill="none"
        stroke="#FF4500"
        strokeLinecap="round"
        strokeWidth="0.85"
        d="M9.8 14.9c.55.55 1.4.75 2.2.75s1.65-.2 2.2-.75"
      />
    </svg>
  );
}

function XIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}

function LinkedInIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
    </svg>
  );
}

const TONE_OPTIONS: {
  id: OnboardingTone;
  title: string;
  badge: string;
  sample: string;
}[] = [
    {
      id: 'casual',
      title: 'Casual & Direct',
      badge: 'Lowercase · Zero fluff',
      sample: 'automod flags links fast. answer cleanly first, drop link only if they ask.',
    },
    {
      id: 'builder',
      title: 'Builder-to-Builder',
      badge: 'Concrete · Technical',
      sample: 'We hit the same pacing limit — 90m gaps fixed drops without touching OAuth.',
    },
    {
      id: 'warm',
      title: 'Warm & Concise',
      badge: 'Friendly · B2B-safe',
      sample: 'Totally normal early on! Happy to share the checklist we used if helpful.',
    },
  ];

const AUDIENCE_CHIPS = [
  'Local Businesses',
  'Office Professionals',
  'SaaS Founders',
  'Creators',
  'E-commerce Brands',
];

function suggestAudienceFromProduct(name: string, desc: string): string {
  const text = `${name} ${desc}`.toLowerCase();
  if (/\b(office|agentic|spreadsheet|ops|operations|workflow|admin|workspace|assistant|team)\b/.test(text)) {
    return 'Office Professionals, Operations Managers, Executive Assistants';
  }
  if (/\b(cafe|restaurant|salon|spa|gym|studio|local|shop|retail|store|clinic|dental)\b/.test(text)) {
    return 'Local Cafes & Restaurants, Salons & Studios, Small Business Owners';
  }
  if (/\b(recruit|hiring|hr|interview|candidate|talent)\b/.test(text)) {
    return 'Recruiters, HR Managers, Talent Acquisition Leads';
  }
  if (/\b(dev|developer|api|sdk|code|github|engineer|infra|cli)\b/.test(text)) {
    return 'Software Developers, Engineering Leads, Indie Hackers';
  }
  if (/\b(d2c|ecommerce|shopify|storefront|brand|fashion|skincare)\b/.test(text)) {
    return 'D2C Founders, E-commerce Brands, Growth Marketers';
  }
  return 'Founders, Small Business Owners, Growth Leads';
}

const APPLE_EASE = [0.22, 1, 0.36, 1] as const;

const DRAFT_STORAGE_KEY = 'norva_onboarding_draft';

function readDraft(): Partial<OnboardingData> | null {
  try {
    const raw = sessionStorage.getItem(DRAFT_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Partial<OnboardingData>) : null;
  } catch {
    return null;
  }
}

export function OnboardingWizard({
  userName,
  initialData,
  initialStep = 1,
  onComplete,
}: OnboardingWizardProps) {
  const draft = readDraft();
  const seed = { ...initialData, ...draft };

  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5>(initialStep);

  // Step 1: Only Product Name
  const [productName, setProductName] = useState(seed?.productName || '');

  // Step 2: Product Details + Optional Logo
  const [productLogo, setProductLogo] = useState(seed?.productLogo || '');
  const [productUrl, setProductUrl] = useState(seed?.productUrl || '');
  const [oneLiner, setOneLiner] = useState(seed?.oneLiner || '');
  const [audience, setAudience] = useState(seed?.audience || '');

  // Step 3: Goal, Platforms & Duration
  const [goal, setGoal] = useState<OnboardingGoal>(seed?.goal || 'waitlist');
  const [customGoal, setCustomGoal] = useState(seed?.customGoal || '');
  const [destinationUrl, setDestinationUrl] = useState(seed?.destinationUrl || '');
  const [platforms, setPlatforms] = useState<OnboardingPlatform[]>(
    seed?.platforms?.length ? seed.platforms : ['reddit', 'x'],
  );
  const todayIso = new Date().toISOString().slice(0, 10);
  const plusTenIso = new Date(Date.now() + 10 * 86400000).toISOString().slice(0, 10);

  const [durationDays, setDurationDays] = useState<number>(
    seed?.durationDays || 14,
  );
  const [isCustomDuration, setIsCustomDuration] = useState<boolean>(
    Boolean(seed?.customStartDate && seed?.customEndDate),
  );
  const [customStartDate, setCustomStartDate] = useState<string>(
    seed?.customStartDate || todayIso,
  );
  const [customEndDate, setCustomEndDate] = useState<string>(
    seed?.customEndDate || plusTenIso,
  );
  const [pacing, setPacing] = useState<'conservative' | 'standard'>(
    seed?.pacing || 'conservative',
  );

  // Step 4: How You Talk
  const [tone, setTone] = useState<OnboardingTone>(seed?.tone || 'casual');
  const [redditConnected, setRedditConnected] = useState(
    seed?.redditConnected || false,
  );
  const [xConnected, setXConnected] = useState(
    seed?.xConnected || false,
  );
  const [linkedinConnected, setLinkedinConnected] = useState(
    seed?.linkedinConnected || false,
  );
  const [redditStatus, setRedditStatus] = useState<RedditConnectionStatus | null>(null);
  const [redditLoading, setRedditLoading] = useState(false);
  const [redditNotice, setRedditNotice] = useState('');
  const [showPasteBox, setShowPasteBox] = useState(Boolean(seed?.pastedSamples));
  const [pastedSamples, setPastedSamples] = useState(seed?.pastedSamples || '');
  const [uploadedFileName, setUploadedFileName] = useState(
    seed?.uploadedFileName || '',
  );
  const [parsedWhatsApp, setParsedWhatsApp] = useState<ParsedWhatsAppChat | null>(null);
  const [styleFingerprint, setStyleFingerprint] = useState<StyleFingerprint | undefined>(
    seed?.styleFingerprint,
  );
  const [parseError, setParseError] = useState('');
  const [styleRule, setStyleRule] = useState(seed?.styleRule || '');
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams(window.location.search);
    const redditResult = params.get('reddit');
    const redditUser = params.get('u');
    const reason = params.get('reason');

    if (redditResult === 'connected') {
      setRedditConnected(true);
      setRedditNotice(redditUser ? `Connected as u/${redditUser}` : 'Reddit connected.');
    } else if (redditResult === 'error') {
      setRedditNotice(`Reddit connection failed (${reason || 'cancelled'}).`);
    }

    if (redditResult || params.has('onboardingStep')) {
      window.history.replaceState({}, '', window.location.pathname);
    }

    getRedditStatus()
      .then((status) => {
        if (!active) return;
        setRedditStatus(status);
        if (status.connected) {
          setRedditConnected(true);
        }
      })
      .catch(() => {
        // Ignore status check errors on mount
      });

    return () => {
      active = false;
    };
  }, []);

  const saveDraftBeforeRedirect = () => {
    try {
      sessionStorage.setItem(
        DRAFT_STORAGE_KEY,
        JSON.stringify({
          productName,
          productLogo,
          productUrl,
          oneLiner,
          audience,
          goal,
          customGoal,
          destinationUrl,
          platforms,
          durationDays,
          customStartDate: isCustomDuration ? customStartDate : undefined,
          customEndDate: isCustomDuration ? customEndDate : undefined,
          pacing,
          tone,
          redditConnected,
          xConnected,
          linkedinConnected,
          pastedSamples,
          uploadedFileName,
          styleFingerprint,
          styleRule,
        }),
      );
    } catch {
      // Ignore storage errors
    }
  };

  const handleConnectReddit = async (returnStep: 4 | 5) => {
    setRedditLoading(true);
    setRedditNotice('');
    try {
      saveDraftBeforeRedirect();
      const res = await startRedditConnect(returnStep);
      if (res.authUrl) {
        window.location.href = res.authUrl;
        return;
      }
      setRedditNotice(res.message || 'Could not start Reddit OAuth.');
    } catch {
      setRedditNotice('Could not reach Reddit OAuth endpoint.');
    } finally {
      setRedditLoading(false);
    }
  };

  const handleUseRedditForStyle = async () => {
    setParseError('');
    setRedditNotice('');
    if (!redditStatus?.connected && !redditConnected) {
      await handleConnectReddit(4);
      return;
    }

    setRedditLoading(true);
    try {
      const { username, samples } = await analyzeRedditStyle();
      setRedditConnected(true);
      if (samples.length === 0) {
        setRedditNotice(
          `Connected as u/${username}, but no recent comments found yet — pick a preset or paste 2–5 replies.`,
        );
        return;
      }
      const fp = analyzeWritingStyle(samples, {
        sourceType: 'reddit',
        fileName: `u/${username}`,
      });
      setStyleFingerprint(fp);
      setTone(fp.recommendedTone);
      setRedditNotice(`Analyzed ${samples.length} Reddit comments from u/${username}.`);
    } catch (err) {
      setRedditNotice(err instanceof Error ? err.message : 'Could not fetch Reddit comments.');
    } finally {
      setRedditLoading(false);
    }
  };

  const handleDisconnectReddit = async () => {
    setRedditLoading(true);
    try {
      await disconnectReddit();
      setRedditConnected(false);
      setRedditStatus((prev) => (prev ? { ...prev, connected: false, username: null } : prev));
      setRedditNotice('Reddit disconnected.');
    } finally {
      setRedditLoading(false);
    }
  };

  const firstName = (userName || 'Founder').split(' ')[0];

  const handleLogoUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setProductLogo(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const togglePlatform = (p: OnboardingPlatform) => {
    setPlatforms((prev) =>
      prev.includes(p) ? prev.filter((item) => item !== p) : [...prev, p],
    );
  };

  const handleSelectWhatsAppSender = (sender: string, chat: ParsedWhatsAppChat, fileName: string) => {
    const msgs = chat.messagesBySender[sender] || [];
    const fp = analyzeWritingStyle(msgs, {
      sourceType: 'whatsapp',
      fileName,
      selectedSender: sender,
      availableSenders: chat.senders,
    });
    setStyleFingerprint(fp);
    setTone(fp.recommendedTone);
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setParseError('');
    setUploadedFileName(file.name);

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const text = typeof reader.result === 'string' ? reader.result : '';
        const lower = file.name.toLowerCase();

        if (lower.endsWith('.txt')) {
          const chat = parseWhatsAppTxt(text);
          if (chat.senders.length === 0) {
            setParseError('No WhatsApp messages found. Export chat without media as .txt.');
            return;
          }
          setParsedWhatsApp(chat);
          const bestMatch =
            chat.senders.find((s) =>
              s.toLowerCase().includes(firstName.toLowerCase()),
            ) || chat.senders[0];
          handleSelectWhatsAppSender(bestMatch, chat, file.name);
        } else if (lower.endsWith('.js') || lower.endsWith('.json')) {
          setParsedWhatsApp(null);
          const tweets = parseXArchive(text);
          if (tweets.length === 0) {
            setParseError('No posts found in this X archive file.');
            return;
          }
          const fp = analyzeWritingStyle(tweets, {
            sourceType: 'x_archive',
            fileName: file.name,
          });
          setStyleFingerprint(fp);
          setTone(fp.recommendedTone);
        } else if (lower.endsWith('.csv')) {
          setParsedWhatsApp(null);
          const posts = parseCsvPosts(text);
          if (posts.length === 0) {
            setParseError('No posts found in this CSV file.');
            return;
          }
          const fp = analyzeWritingStyle(posts, {
            sourceType: 'linkedin_csv',
            fileName: file.name,
          });
          setStyleFingerprint(fp);
          setTone(fp.recommendedTone);
        } else {
          setParseError('Unsupported format. Upload .txt, tweets.js, .json, or .csv.');
        }
      } catch {
        setParseError('Could not read this file. Make sure it is a valid export.');
      }
    };
    reader.readAsText(file);
  };

  const toggleAudienceChip = (chip: string) => {
    if (!audience.trim()) {
      setAudience(chip);
      return;
    }
    if (audience.toLowerCase().includes(chip.toLowerCase())) return;
    setAudience(`${audience.trim()}, ${chip}`);
  };

  const handleNext = (e: FormEvent) => {
    e.preventDefault();
    setError('');

    if (step === 1) {
      if (!productName.trim()) {
        setError('Give your product a name to continue.');
        return;
      }
      setStep(2);
      return;
    }

    if (step === 2) {
      if (!oneLiner.trim()) {
        setError('Add 1–2 lines on what your product does.');
        return;
      }
      setStep(3);
      return;
    }

    if (step === 3) {
      if (platforms.length === 0) {
        setError('Pick at least one platform.');
        return;
      }
      if (goal === 'custom' && !customGoal.trim()) {
        setError('Describe your custom goal.');
        return;
      }
      let computedDays = durationDays;
      if (isCustomDuration) {
        if (!customStartDate || !customEndDate) {
          setError('Select both start and end dates.');
          return;
        }
        const diff = Math.round(
          (new Date(customEndDate).getTime() - new Date(customStartDate).getTime()) / 86400000,
        );
        if (diff < 1) {
          setError('End date must be after start date.');
          return;
        }
        computedDays = diff;
        setDurationDays(diff);
      }
      setStep(4);
      return;
    }

    if (step === 4) {
      setStep(5);
      return;
    }

    try {
      sessionStorage.removeItem(DRAFT_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }

    onComplete({
      productName: productName.trim(),
      productLogo: productLogo || undefined,
      productUrl: productUrl.trim(),
      oneLiner: oneLiner.trim(),
      audience: audience.trim(),
      goal,
      customGoal: customGoal.trim(),
      destinationUrl: destinationUrl.trim() || productUrl.trim(),
      platforms,
      durationDays,
      customStartDate: isCustomDuration ? customStartDate : undefined,
      customEndDate: isCustomDuration ? customEndDate : undefined,
      pacing,
      tone,
      redditConnected,
      xConnected,
      linkedinConnected,
      pastedSamples: pastedSamples.trim(),
      uploadedFileName,
      styleFingerprint,
      styleRule: styleRule.trim(),
    });
  };

  const activeToneObj = TONE_OPTIONS.find((t) => t.id === tone)!;

  return (
    <section className="relative z-10 flex min-h-screen flex-col items-center justify-center px-4 pt-24 pb-16 sm:px-6">
      {/* Apple-style Minimal Progress Dots */}
      <div className="mb-7 flex items-center gap-2" aria-label={`Step ${step} of 5`}>
        {([1, 2, 3, 4, 5] as const).map((dot) => (
          <motion.button
            key={dot}
            type="button"
            layout
            onClick={() => {
              if (dot < step) setStep(dot);
            }}
            transition={{ type: 'spring', stiffness: 450, damping: 30 }}
            className={`h-1.5 rounded-full transition-colors ${dot < step ? 'cursor-pointer' : 'cursor-default'
              } ${dot === step
                ? 'w-7 bg-[#7B5CF0]'
                : dot < step
                  ? 'w-2.5 bg-[#7B5CF0]/45'
                  : 'w-1.5 bg-black/15'
              }`}
            aria-label={`Step ${dot}`}
          />
        ))}
      </div>

      <div className="w-full max-w-[600px]">
        <form onSubmit={handleNext}>
          <AnimatePresence mode="wait">
            {/* PAGE 1: Apple Hello Screen — Animated Icon Orb + ONLY Product Name */}
            {step === 1 && (
              <motion.div
                key="step-1"
                initial={{ opacity: 0, y: 18, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -16, scale: 0.97 }}
                transition={{ duration: 0.36, ease: APPLE_EASE }}
                className="flex flex-col items-center text-center"
              >
                {/* Animated Breathing Glass Icon Orb */}
                <div className="relative mb-8 flex h-28 w-28 items-center justify-center">
                  <motion.div
                    animate={{ scale: [1, 1.12, 1], opacity: [0.45, 0.75, 0.45] }}
                    transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
                    className="absolute inset-0 rounded-full bg-[#7B5CF0]/25 blur-2xl"
                  />
                  <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ duration: 22, repeat: Infinity, ease: 'linear' }}
                    className="absolute inset-1 rounded-full border border-dashed border-[#7B5CF0]/35"
                  />
                  <motion.div
                    animate={{ rotate: -360 }}
                    transition={{ duration: 30, repeat: Infinity, ease: 'linear' }}
                    className="absolute inset-3.5 rounded-full border border-[#C4B0FA]/50"
                  />
                  <motion.div
                    initial={{ scale: 0.6, opacity: 0 }}
                    animate={{
                      scale: productName.trim() ? 1.06 : 1,
                      opacity: 1,
                    }}
                    transition={{ type: 'spring', stiffness: 320, damping: 22 }}
                    className="liquid-glass-card relative flex h-16 w-16 items-center justify-center rounded-[22px] shadow-[0_14px_34px_-10px_rgba(123,92,240,0.42)]"
                  >
                    <Rocket className="h-7 w-7 text-[#7B5CF0]" />
                  </motion.div>
                </div>

                <motion.p
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.08, duration: 0.35, ease: APPLE_EASE }}
                  className="mb-2 font-mono text-[11px] font-medium tracking-wider text-[#7B5CF0] uppercase"
                >
                  Hey {firstName}
                </motion.p>

                <motion.h1
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.14, duration: 0.4, ease: APPLE_EASE }}
                  className="text-[36px] leading-[1.08] font-medium tracking-tight text-[#17171C] sm:text-[46px]"
                >
                  What are you{' '}
                  <span className="font-serif font-normal text-[#7B5CF0] italic">building?</span>
                </motion.h1>

                <motion.div
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.22, duration: 0.4, ease: APPLE_EASE }}
                  className="mt-8 w-full max-w-[420px]"
                >
                  <div className="liquid-glass-card relative overflow-hidden rounded-full px-6 py-3.5 shadow-[0_18px_50px_-16px_rgba(23,23,28,0.12)]">
                    <BorderBeam duration={7} colorFrom="#7B5CF0" colorTo="#C4B0FA" />
                    <input
                      type="text"
                      required
                      autoFocus
                      value={productName}
                      onChange={(e) => setProductName(e.target.value)}
                      placeholder="Your product name"
                      className="w-full bg-transparent text-center text-[20px] font-medium tracking-tight text-[#17171C] placeholder:text-[#9CA3AF] focus:outline-none sm:text-[22px]"
                    />
                  </div>
                </motion.div>

                {error && (
                  <p className="mt-3 text-xs font-medium text-rose-600">{error}</p>
                )}

                <motion.button
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3, duration: 0.4, ease: APPLE_EASE }}
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.96 }}
                  type="submit"
                  className="mt-7 inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#17171C] px-7 py-3 text-sm font-medium text-white shadow-lg shadow-black/15 transition-colors hover:bg-black"
                >
                  <span>Continue</span>
                  <ArrowRight className="h-4 w-4" />
                </motion.button>
              </motion.div>
            )}

            {/* PAGE 2: Product Details + Optional Logo Upload */}
            {step === 2 && (
              <motion.div
                key="step-2"
                initial={{ opacity: 0, y: 18, scale: 0.985 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -14, scale: 0.985 }}
                transition={{ duration: 0.34, ease: APPLE_EASE }}
                className="liquid-glass-card relative overflow-hidden rounded-[34px] p-6 sm:p-9"
              >
                <BorderBeam duration={8} colorFrom="#7B5CF0" colorTo="#C4B0FA" />

                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                  <div>
                    <span className="font-mono text-[11px] font-medium text-[#7B5CF0]">
                      02 · PRODUCT DETAILS
                    </span>
                    <h2 className="mt-1 text-[28px] leading-tight font-medium tracking-tight text-[#17171C] sm:text-[32px]">
                      Tell us about{' '}
                      <span className="font-serif font-normal text-[#7B5CF0] italic">
                        {productName}
                      </span>
                    </h2>
                  </div>

                  {/* Apple-style Animated Logo Uploader */}
                  <div className="relative shrink-0 self-start sm:self-auto">
                    <motion.label
                      whileHover={{ scale: 1.05, rotate: -2 }}
                      whileTap={{ scale: 0.95 }}
                      className="group relative flex h-[72px] w-[72px] cursor-pointer items-center justify-center overflow-hidden rounded-[22px] border border-dashed border-[#7B5CF0]/45 bg-white/90 shadow-sm transition-colors hover:border-[#7B5CF0]"
                      title="Upload product logo (optional)"
                    >
                      {productLogo ? (
                        <motion.img
                          initial={{ scale: 0.6, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          transition={{ type: 'spring', stiffness: 360, damping: 22 }}
                          src={productLogo}
                          alt={`${productName} logo`}
                          className="h-full w-full object-contain p-2"
                        />
                      ) : (
                        <div className="flex flex-col items-center gap-0.5 text-[#7B5CF0]">
                          <ImagePlus className="h-5 w-5 transition-transform group-hover:scale-110" />
                          <span className="font-mono text-[9.5px] font-medium text-[#5A5A66]">
                            Logo
                          </span>
                        </div>
                      )}
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp,image/svg+xml"
                        onChange={handleLogoUpload}
                        className="hidden"
                      />
                    </motion.label>

                    {productLogo && (
                      <motion.button
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        type="button"
                        onClick={() => setProductLogo('')}
                        aria-label="Remove logo"
                        className="absolute -top-1.5 -right-1.5 flex h-5 w-5 cursor-pointer items-center justify-center rounded-full bg-[#17171C] text-white shadow-sm hover:bg-black"
                      >
                        <X className="h-3 w-3" />
                      </motion.button>
                    )}
                  </div>
                </div>

                <div className="mt-6 space-y-4">
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.06, duration: 0.3, ease: APPLE_EASE }}
                  >
                    <label className="mb-1.5 block text-xs font-medium text-[#5A5A66]">
                      Website URL
                    </label>
                    <div className="flex items-center gap-2.5 rounded-2xl border border-[#E8E6E1] bg-white/90 px-4 py-3 focus-within:border-[#7B5CF0]">
                      <Globe className="h-4 w-4 shrink-0 text-[#7B5CF0]" />
                      <input
                        type="text"
                        autoFocus
                        value={productUrl}
                        onChange={(e) => setProductUrl(e.target.value)}
                        placeholder="https://yourproduct.com"
                        className="w-full bg-transparent text-sm text-[#17171C] placeholder:text-[#8E8E98] focus:outline-none"
                      />
                    </div>
                  </motion.div>

                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.12, duration: 0.3, ease: APPLE_EASE }}
                  >
                    <label className="mb-1.5 block text-xs font-medium text-[#5A5A66]">
                      What does {productName} do? *
                    </label>
                    <textarea
                      rows={2}
                      required
                      value={oneLiner}
                      onChange={(e) => setOneLiner(e.target.value)}
                      placeholder="1–2 lines on the problem you solve"
                      className="w-full rounded-2xl border border-[#E8E6E1] bg-white/90 px-4 py-3 text-sm text-[#17171C] placeholder:text-[#8E8E98] focus:border-[#7B5CF0] focus:outline-none"
                    />
                  </motion.div>

                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.18, duration: 0.3, ease: APPLE_EASE }}
                  >
                    <div className="mb-1.5 flex items-center justify-between gap-2">
                      <label className="text-xs font-medium text-[#5A5A66]">
                        Who is it for?
                      </label>
                      <button
                        type="button"
                        onClick={() => setAudience(suggestAudienceFromProduct(productName, oneLiner))}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-[#7B5CF0]/10 px-2.5 py-0.5 text-[11px] font-medium text-[#7B5CF0] transition-colors hover:bg-[#7B5CF0]/15"
                      >
                        <Sparkles className="h-3 w-3" />
                        <span>Auto-suggest from product</span>
                      </button>
                    </div>
                    <input
                      type="text"
                      value={audience}
                      onChange={(e) => setAudience(e.target.value)}
                      placeholder="Type your target customers or click Auto-suggest"
                      className="w-full rounded-2xl border border-[#E8E6E1] bg-white/90 px-4 py-2.5 text-sm text-[#17171C] placeholder:text-[#8E8E98] focus:border-[#7B5CF0] focus:outline-none"
                    />
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {AUDIENCE_CHIPS.map((chip) => (
                        <motion.button
                          key={chip}
                          whileTap={{ scale: 0.94 }}
                          type="button"
                          onClick={() => toggleAudienceChip(chip)}
                          className="cursor-pointer rounded-full border border-[#E8E6E1] bg-white/75 px-2.5 py-1 text-[11px] font-medium text-[#5A5A66] transition-colors hover:border-[#7B5CF0] hover:text-[#7B5CF0]"
                        >
                          + {chip}
                        </motion.button>
                      ))}
                    </div>
                  </motion.div>
                </div>

                {error && (
                  <p className="mt-4 rounded-xl bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-700">
                    {error}
                  </p>
                )}

                <div className="mt-7 flex items-center justify-between border-t border-[#E8E6E1] pt-5">
                  <motion.button
                    whileTap={{ scale: 0.96 }}
                    type="button"
                    onClick={() => setStep(1)}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#E8E6E1] bg-white px-4 py-2.5 text-xs font-medium text-[#5A5A66] hover:text-[#17171C]"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    <span>Back</span>
                  </motion.button>
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.97 }}
                    type="submit"
                    className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#17171C] px-6 py-2.5 text-xs font-medium text-white shadow-md shadow-black/10 hover:bg-black"
                  >
                    <span>Continue</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </motion.button>
                </div>
              </motion.div>
            )}

            {/* PAGE 3: Goal & Platforms */}
            {step === 3 && (
              <motion.div
                key="step-3"
                initial={{ opacity: 0, y: 18, scale: 0.985 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -14, scale: 0.985 }}
                transition={{ duration: 0.34, ease: APPLE_EASE }}
                className="liquid-glass-card relative overflow-hidden rounded-[34px] p-6 sm:p-9"
              >
                <BorderBeam duration={8} colorFrom="#7B5CF0" colorTo="#C4B0FA" />

                <span className="font-mono text-[11px] font-medium text-[#7B5CF0]">
                  03 · GOAL &amp; CHANNELS
                </span>
                <h2 className="mt-1 text-[28px] leading-tight font-medium tracking-tight text-[#17171C] sm:text-[32px]">
                  Where should {productName}{' '}
                  <span className="font-serif font-normal text-[#7B5CF0] italic">grow?</span>
                </h2>

                <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
                  {(
                    [
                      {
                        id: 'waitlist',
                        label: 'Waitlist Signups',
                        sub: 'Count signups',
                        icon: Users,
                        color: 'bg-[#7B5CF0]/12 text-[#7B5CF0]',
                      },
                      {
                        id: 'downloads',
                        label: 'App Downloads',
                        sub: 'Count .dmg / .exe',
                        icon: Download,
                        color: 'bg-emerald-500/12 text-emerald-600',
                      },
                    ] as const
                  ).map((g) => {
                    const Icon = g.icon;
                    const active = goal === g.id;
                    return (
                      <motion.button
                        key={g.id}
                        type="button"
                        whileHover={{ y: -2 }}
                        whileTap={{ scale: 0.97 }}
                        onClick={() => setGoal(g.id)}
                        className={`cursor-pointer rounded-2xl border p-3.5 text-left transition-all ${active
                          ? 'border-[#7B5CF0] bg-[#7B5CF0]/8 shadow-sm'
                          : 'border-[#E8E6E1] bg-white/85 hover:bg-white'
                          }`}
                      >
                        <div className="flex items-center justify-between">
                          <span
                            className={`flex h-8 w-8 items-center justify-center rounded-xl ${g.color}`}
                          >
                            <Icon className="h-4 w-4" />
                          </span>
                          {active && (
                            <motion.span
                              initial={{ scale: 0 }}
                              animate={{ scale: 1 }}
                              className="flex h-5 w-5 items-center justify-center rounded-full bg-[#7B5CF0] text-white"
                            >
                              <Check className="h-3 w-3" />
                            </motion.span>
                          )}
                        </div>
                        <div className="mt-2.5 text-xs font-semibold text-[#17171C]">
                          {g.label}
                        </div>
                        <div className="mt-0.5 text-[11px] text-[#5A5A66]">{g.sub}</div>
                      </motion.button>
                    );
                  })}
                </div>

                {goal === 'custom' && (
                  <motion.input
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    type="text"
                    value={customGoal}
                    onChange={(e) => setCustomGoal(e.target.value)}
                    placeholder="Specify your goal (e.g. Book 15m Calendly demo)"
                    className="mt-3 w-full rounded-2xl border border-[#7B5CF0]/50 bg-white px-4 py-2.5 text-xs text-[#17171C] focus:border-[#7B5CF0] focus:outline-none"
                  />
                )}

                <div className="mt-4">
                  <label className="mb-1.5 block text-xs font-medium text-[#5A5A66]">
                    Tracking Destination Link
                  </label>
                  <input
                    type="text"
                    value={destinationUrl}
                    onChange={(e) => setDestinationUrl(e.target.value)}
                    placeholder={productUrl || 'https://yourproduct.com/waitlist'}
                    className="w-full rounded-2xl border border-[#E8E6E1] bg-white/90 px-4 py-2.5 text-sm text-[#17171C] placeholder:text-[#8E8E98] focus:border-[#7B5CF0] focus:outline-none"
                  />
                </div>

                {INSTAGRAM_ONLY ? (
                  <div className="mt-4 rounded-2xl border border-[#7B5CF0]/30 bg-[#7B5CF0]/[0.06] p-4">
                    <div className="flex items-center gap-3">
                      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#7B5CF0] text-white">
                        <Instagram className="h-4.5 w-4.5" />
                      </span>
                      <div>
                        <div className="text-xs font-semibold text-[#17171C]">Instagram Business Outreach</div>
                        <div className="text-[11px] text-[#5A5A66]">
                          Verified local business @handles + AI intro DMs in your Voice DNA
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="mt-4 grid gap-2.5 sm:grid-cols-3">
                    {(
                      [
                        {
                          id: 'reddit',
                          name: 'Reddit',
                          note: 'OAuth · 1-Click',
                          icon: RedditIcon,
                          badgeClass: 'bg-[#FF4500]/12 text-[#FF4500]',
                          activeCardClass: 'border-[#FF4500] bg-[#FF4500] text-white shadow-md shadow-[#FF4500]/20',
                          checkClass: 'bg-white text-[#FF4500]',
                        },
                        {
                          id: 'x',
                          name: 'X',
                          note: 'Assisted Open',
                          icon: XIcon,
                          badgeClass: 'bg-black/8 text-[#17171C]',
                          activeCardClass: 'border-[#17171C] bg-[#17171C] text-white shadow-md',
                          checkClass: 'bg-white text-[#17171C]',
                        },
                        {
                          id: 'linkedin',
                          name: 'LinkedIn',
                          note: 'Assisted Open',
                          icon: LinkedInIcon,
                          badgeClass: 'bg-[#0A66C2]/12 text-[#0A66C2]',
                          activeCardClass: 'border-[#0A66C2] bg-[#0A66C2] text-white shadow-md shadow-[#0A66C2]/20',
                          checkClass: 'bg-white text-[#0A66C2]',
                        },
                      ] as const
                    ).map((p) => {
                      const Icon = p.icon;
                      const active = platforms.includes(p.id);
                      return (
                        <motion.button
                          key={p.id}
                          type="button"
                          whileHover={{ y: -2 }}
                          whileTap={{ scale: 0.97 }}
                          onClick={() => togglePlatform(p.id)}
                          className={`cursor-pointer rounded-2xl border p-3.5 text-left transition-all ${active
                            ? p.activeCardClass
                            : 'border-[#E8E6E1] bg-white/85 text-[#17171C] hover:bg-white'
                            }`}
                        >
                          <div className="flex items-center justify-between">
                            <span
                              className={`flex h-8 w-8 items-center justify-center rounded-xl ${active ? 'bg-white/20 text-white' : p.badgeClass
                                }`}
                            >
                              <Icon className="h-4 w-4" />
                            </span>
                            {active && (
                              <motion.span
                                initial={{ scale: 0 }}
                                animate={{ scale: 1 }}
                                className={`flex h-5 w-5 items-center justify-center rounded-full ${p.checkClass}`}
                              >
                                <Check className="h-3 w-3" />
                              </motion.span>
                            )}
                          </div>
                          <div className="mt-2.5 text-xs font-semibold">{p.name}</div>
                          <div
                            className={`mt-0.5 text-[10.5px] ${active ? 'text-white/70' : 'text-[#6B6B78]'
                              }`}
                          >
                            {p.note}
                          </div>
                        </motion.button>
                      );
                    })}
                  </div>
                )}

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {([3, 7, 14, 30] as const).map((d) => (
                      <motion.button
                        key={d}
                        type="button"
                        whileTap={{ scale: 0.94 }}
                        onClick={() => {
                          setIsCustomDuration(false);
                          setDurationDays(d);
                        }}
                        className={`cursor-pointer rounded-full px-3 py-1 font-mono text-xs font-medium ${!isCustomDuration && durationDays === d
                          ? 'bg-[#7B5CF0] text-white'
                          : 'border border-[#E8E6E1] bg-white text-[#5A5A66]'
                          }`}
                      >
                        {d}d
                      </motion.button>
                    ))}
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.94 }}
                      onClick={() => setIsCustomDuration(true)}
                      className={`cursor-pointer rounded-full px-3 py-1 font-mono text-xs font-medium ${isCustomDuration
                        ? 'bg-[#7B5CF0] text-white'
                        : 'border border-[#E8E6E1] bg-white text-[#5A5A66]'
                        }`}
                    >
                      Custom
                    </motion.button>
                  </div>

                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-3 py-1.5 text-[11px] font-medium text-emerald-700">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Auto-paced per platform T&amp;C
                  </span>
                </div>

                {isCustomDuration && (
                  <motion.div
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="mt-3 grid gap-2.5 sm:grid-cols-2"
                  >
                    <div>
                      <label className="mb-1 block text-[11px] font-medium text-[#5A5A66]">
                        Start Date
                      </label>
                      <input
                        type="date"
                        value={customStartDate}
                        onChange={(e) => setCustomStartDate(e.target.value)}
                        className="w-full rounded-2xl border border-[#E8E6E1] bg-white/90 px-3.5 py-2 text-xs text-[#17171C] focus:border-[#7B5CF0] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-medium text-[#5A5A66]">
                        End Date
                      </label>
                      <input
                        type="date"
                        min={customStartDate}
                        value={customEndDate}
                        onChange={(e) => setCustomEndDate(e.target.value)}
                        className="w-full rounded-2xl border border-[#E8E6E1] bg-white/90 px-3.5 py-2 text-xs text-[#17171C] focus:border-[#7B5CF0] focus:outline-none"
                      />
                    </div>
                  </motion.div>
                )}

                {error && (
                  <p className="mt-4 rounded-xl bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-700">
                    {error}
                  </p>
                )}

                <div className="mt-7 flex items-center justify-between border-t border-[#E8E6E1] pt-5">
                  <motion.button
                    whileTap={{ scale: 0.96 }}
                    type="button"
                    onClick={() => setStep(2)}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#E8E6E1] bg-white px-4 py-2.5 text-xs font-medium text-[#5A5A66] hover:text-[#17171C]"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    <span>Back</span>
                  </motion.button>
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.97 }}
                    type="submit"
                    className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#17171C] px-6 py-2.5 text-xs font-medium text-white shadow-md shadow-black/10 hover:bg-black"
                  >
                    <span>Continue</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </motion.button>
                </div>
              </motion.div>
            )}

            {/* PAGE 4: How You Talk */}
            {step === 4 && (
              <motion.div
                key="step-4"
                initial={{ opacity: 0, y: 18, scale: 0.985 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -14, scale: 0.985 }}
                transition={{ duration: 0.34, ease: APPLE_EASE }}
                className="liquid-glass-card relative overflow-hidden rounded-[34px] p-6 sm:p-9"
              >
                <BorderBeam duration={8} colorFrom="#7B5CF0" colorTo="#C4B0FA" />

                <span className="font-mono text-[11px] font-medium text-[#7B5CF0]">
                  04 · HOW YOU TALK
                </span>
                <h2 className="mt-1 text-[28px] leading-tight font-medium tracking-tight text-[#17171C] sm:text-[32px]">
                  Match your{' '}
                  <span className="font-serif font-normal text-[#7B5CF0] italic">style.</span>
                </h2>

                <div className="mt-5 grid grid-cols-3 gap-2">
                  {TONE_OPTIONS.map((t) => {
                    const active = tone === t.id;
                    return (
                      <motion.button
                        key={t.id}
                        type="button"
                        whileHover={{ y: -1 }}
                        whileTap={{ scale: 0.97 }}
                        onClick={() => setTone(t.id)}
                        className={`cursor-pointer rounded-2xl border p-3 text-left transition-all ${active
                          ? 'border-[#7B5CF0] bg-[#7B5CF0]/8'
                          : 'border-[#E8E6E1] bg-white/80 hover:bg-white'
                          }`}
                      >
                        <div className="flex items-center justify-between text-xs font-semibold text-[#17171C]">
                          <span>{t.title.split(' ')[0]}</span>
                          {active && <Check className="h-3.5 w-3.5 text-[#7B5CF0]" />}
                        </div>
                        <div className="mt-0.5 text-[10.5px] text-[#5A5A66]">{t.badge}</div>
                      </motion.button>
                    );
                  })}
                </div>

                <div className="liquid-glass-stage mt-4 rounded-2xl p-4">
                  <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-medium text-[#7B5CF0]">
                    <Wand2 className="h-3.5 w-3.5" />
                    <span>Sample reply · {activeToneObj.title}</span>
                  </div>
                  <AnimatePresence mode="wait">
                    <motion.p
                      key={tone}
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.18 }}
                      className="text-xs leading-relaxed text-[#17171C]"
                    >
                      &ldquo;{activeToneObj.sample}&rdquo;
                    </motion.p>
                  </AnimatePresence>
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  <motion.button
                    whileTap={{ scale: 0.96 }}
                    type="button"
                    onClick={() => setShowPasteBox((v) => !v)}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#E8E6E1] bg-white px-3 py-1.5 text-xs font-medium text-[#17171C]"
                  >
                    <MessageSquare className="h-3.5 w-3.5 text-[#7B5CF0]" />
                    <span>Paste X / LinkedIn</span>
                  </motion.button>

                  <motion.label
                    whileTap={{ scale: 0.96 }}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#E8E6E1] bg-white px-3 py-1.5 text-xs font-medium text-[#17171C] hover:border-[#7B5CF0]/50"
                  >
                    <Upload className="h-3.5 w-3.5 text-[#7B5CF0]" />
                    <span>{uploadedFileName || 'Upload .txt / tweets.js / .csv'}</span>
                    <input
                      type="file"
                      accept=".txt,.js,.json,.csv"
                      onChange={handleFileChange}
                      className="hidden"
                    />
                  </motion.label>
                </div>

                {redditNotice && step === 4 && (
                  <p className="mt-2.5 rounded-xl border border-[#E8E6E1] bg-white/90 px-3 py-2 text-xs text-[#5A5A66]">
                    {redditNotice}
                  </p>
                )}

                {parseError && (
                  <p className="mt-2.5 rounded-xl bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-700">
                    {parseError}
                  </p>
                )}

                {parsedWhatsApp && parsedWhatsApp.senders.length > 1 && (
                  <div className="mt-3 rounded-2xl border border-[#E8E6E1] bg-white/80 p-3">
                    <div className="mb-2 text-[11px] font-medium text-[#5A5A66]">
                      Which sender in this WhatsApp chat is you?
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {parsedWhatsApp.senders.slice(0, 6).map((sender) => {
                        const selected = styleFingerprint?.selectedSender === sender;
                        const count = parsedWhatsApp.messagesBySender[sender]?.length || 0;
                        return (
                          <button
                            key={sender}
                            type="button"
                            onClick={() =>
                              handleSelectWhatsAppSender(sender, parsedWhatsApp, uploadedFileName)
                            }
                            className={`cursor-pointer rounded-full px-3 py-1 text-[11px] font-medium transition-all ${selected
                                ? 'bg-[#17171C] text-white'
                                : 'border border-[#E8E6E1] bg-white text-[#5A5A66] hover:text-[#17171C]'
                              }`}
                          >
                            {sender} ({count})
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {styleFingerprint && styleFingerprint.messageCount > 0 && (
                  <motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="mt-3 rounded-2xl border border-[#7B5CF0]/25 bg-[#7B5CF0]/[0.05] p-3.5"
                  >
                    <div className="flex items-center justify-between text-xs font-medium text-[#17171C]">
                      <span>
                        Analyzed {styleFingerprint.messageCount} messages
                      </span>
                      <span className="font-mono text-[10.5px] text-[#7B5CF0]">
                        {styleFingerprint.avgWords} words avg
                      </span>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {styleFingerprint.traits.map((trait) => (
                        <span
                          key={trait}
                          className="rounded-full bg-white px-2.5 py-0.5 text-[10.5px] font-medium text-[#17171C] shadow-2xs"
                        >
                          {trait}
                        </span>
                      ))}
                    </div>
                  </motion.div>
                )}

                {showPasteBox && (
                  <motion.textarea
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    rows={3}
                    value={pastedSamples}
                    onChange={(e) => {
                      const val = e.target.value;
                      setPastedSamples(val);
                      const replies = parsePastedReplies(val);
                      if (replies.length > 0) {
                        const fp = analyzeWritingStyle(replies, { sourceType: 'pasted' });
                        setStyleFingerprint(fp);
                        setTone(fp.recommendedTone);
                      }
                    }}
                    placeholder="Paste 2–5 of your real X, LinkedIn, or Reddit replies (one per line)..."
                    className="mt-3 w-full rounded-2xl border border-[#E8E6E1] bg-white px-3.5 py-2.5 text-xs text-[#17171C] placeholder:text-[#8E8E98] focus:border-[#7B5CF0] focus:outline-none"
                  />
                )}

                <div className="mt-4">
                  <label className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-[#5A5A66]">
                    <FileText className="h-3.5 w-3.5 text-[#7B5CF0]" />
                    <span>Do / Don&apos;t rule (Optional)</span>
                  </label>
                  <input
                    type="text"
                    value={styleRule}
                    onChange={(e) => setStyleRule(e.target.value)}
                    placeholder="e.g. Keep replies under 2 lines, no hype"
                    className="w-full rounded-2xl border border-[#E8E6E1] bg-white/90 px-4 py-2.5 text-xs text-[#17171C] placeholder:text-[#8E8E98] focus:border-[#7B5CF0] focus:outline-none"
                  />
                </div>

                <div className="mt-7 flex items-center justify-between border-t border-[#E8E6E1] pt-5">
                  <motion.button
                    whileTap={{ scale: 0.96 }}
                    type="button"
                    onClick={() => setStep(3)}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#E8E6E1] bg-white px-4 py-2.5 text-xs font-medium text-[#5A5A66] hover:text-[#17171C]"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    <span>Back</span>
                  </motion.button>
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.97 }}
                    type="submit"
                    className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#17171C] px-6 py-2.5 text-xs font-medium text-white shadow-md shadow-black/10 hover:bg-black"
                  >
                    <span>Continue</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </motion.button>
                </div>
              </motion.div>
            )}

            {/* PAGE 5: Connect Platforms (Reddit OAuth Backend + X & LinkedIn UI) */}
            {step === 5 && (
              <motion.div
                key="step-5"
                initial={{ opacity: 0, y: 18, scale: 0.985 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -14, scale: 0.985 }}
                transition={{ duration: 0.34, ease: APPLE_EASE }}
                className="liquid-glass-card relative overflow-hidden rounded-[34px] p-6 sm:p-9"
              >
                <BorderBeam duration={8} colorFrom="#7B5CF0" colorTo="#C4B0FA" />

                <span className="font-mono text-[11px] font-medium text-[#7B5CF0]">
                  05 · CONNECT PLATFORMS
                </span>
                <h2 className="mt-1 text-[28px] leading-tight font-medium tracking-tight text-[#17171C] sm:text-[32px]">
                  Connect your{' '}
                  <span className="font-serif font-normal text-[#7B5CF0] italic">accounts.</span>
                </h2>
                <p className="mt-1.5 text-xs leading-relaxed text-[#5A5A66]">
                  {INSTAGRAM_ONLY
                    ? 'Sign in to Instagram in this browser so 1-click Open Instagram takes you straight to profiles and DMs.'
                    : 'Connect Reddit now for live OAuth autopilot. X and LinkedIn are UI previews for now.'}
                </p>

                {INSTAGRAM_ONLY ? (
                  <div className="mt-5 space-y-3">
                    <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#7B5CF0]/30 bg-white/85 p-4">
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#7B5CF0]/12 text-[#7B5CF0]">
                          <Instagram className="h-5 w-5" />
                        </span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-semibold text-[#17171C]">Instagram</span>
                            <span className="rounded-full bg-[#7B5CF0]/12 px-2 py-0.5 text-[10px] font-medium text-[#7B5CF0]">
                              Browser Login Recommended
                            </span>
                          </div>
                          <p className="mt-0.5 text-xs text-[#5A5A66]">
                            Stay logged into instagram.com in this browser for 1-click profile &amp; DM opening.
                          </p>
                        </div>
                      </div>
                      <a
                        href="https://www.instagram.com/accounts/login/"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#17171C] px-4 py-2 text-xs font-medium text-white shadow-sm hover:bg-black"
                      >
                        <span>Open Instagram</span>
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    </div>
                  </div>
                ) : (
                <div className="mt-5 space-y-3">
                  {/* Reddit — Live OAuth Backend */}
                  <div
                    className={`flex items-center justify-between gap-3 rounded-2xl border p-4 transition-all ${redditConnected
                      ? 'border-emerald-500/40 bg-emerald-500/[0.04]'
                      : 'border-[#E8E6E1] bg-white/85'
                      }`}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FF4500]/12">
                        <RedditIcon className="h-5 w-5" />
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold text-[#17171C]">Reddit</span>
                          <span className="rounded-full bg-[#FF4500]/10 px-2 py-0.5 font-mono text-[10px] font-medium text-[#FF4500]">
                            OAuth · Live
                          </span>
                        </div>
                        <p className="mt-0.5 truncate text-xs text-[#5A5A66]">
                          {redditConnected && redditStatus?.username
                            ? `Connected as u/${redditStatus.username}${redditStatus.karma !== null ? ` · ${redditStatus.karma} karma` : ''}${redditStatus.accountAgeDays !== null ? ` · ${redditStatus.accountAgeDays}d old` : ''}`
                            : 'Auto-discover threads, check subreddit rules & post on pacing'}
                        </p>
                      </div>
                    </div>

                    {redditConnected ? (
                      <div className="flex shrink-0 items-center gap-1.5">
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/12 px-2.5 py-1 text-[11px] font-medium text-emerald-700">
                          <Check className="h-3 w-3" />
                          Connected
                        </span>
                        <button
                          type="button"
                          disabled={redditLoading}
                          onClick={handleDisconnectReddit}
                          className="cursor-pointer rounded-full border border-[#E8E6E1] bg-white px-2.5 py-1 text-[11px] font-medium text-[#5A5A66] hover:text-[#17171C] disabled:opacity-60"
                        >
                          Disconnect
                        </button>
                      </div>
                    ) : (
                      <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.97 }}
                        type="button"
                        disabled={redditLoading}
                        onClick={() => handleConnectReddit(5)}
                        className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full bg-[#FF4500] px-4 py-2 text-xs font-medium text-white shadow-sm hover:bg-[#e03d00] disabled:opacity-60"
                      >
                        {redditLoading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                        <span>Connect Reddit</span>
                      </motion.button>
                    )}
                  </div>

                  {/* X — UI Only */}
                  <div
                    className={`flex items-center justify-between gap-3 rounded-2xl border p-4 transition-all ${xConnected
                      ? 'border-[#17171C]/30 bg-[#17171C]/[0.03]'
                      : 'border-[#E8E6E1] bg-white/85'
                      }`}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-black/8 text-[#17171C]">
                        <XIcon className="h-4.5 w-4.5" />
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold text-[#17171C]">X (Twitter)</span>
                          <span className="rounded-full bg-black/6 px-2 py-0.5 font-mono text-[10px] font-medium text-[#5A5A66]">
                            UI Preview
                          </span>
                        </div>
                        <p className="mt-0.5 truncate text-xs text-[#5A5A66]">
                          Assisted Open · 1-click reply &amp; DM queue
                        </p>
                      </div>
                    </div>

                    <motion.button
                      whileTap={{ scale: 0.97 }}
                      type="button"
                      onClick={() => setXConnected((v) => !v)}
                      className={`inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-4 py-2 text-xs font-medium transition-all ${xConnected
                        ? 'bg-[#17171C] text-white'
                        : 'border border-[#E8E6E1] bg-white text-[#17171C] hover:bg-black/[0.03]'
                        }`}
                    >
                      {xConnected && <Check className="h-3.5 w-3.5" />}
                      <span>{xConnected ? 'Connected' : 'Connect X'}</span>
                    </motion.button>
                  </div>

                  {/* LinkedIn — UI Only */}
                  <div
                    className={`flex items-center justify-between gap-3 rounded-2xl border p-4 transition-all ${linkedinConnected
                      ? 'border-[#0A66C2]/35 bg-[#0A66C2]/[0.04]'
                      : 'border-[#E8E6E1] bg-white/85'
                      }`}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0A66C2]/12 text-[#0A66C2]">
                        <LinkedInIcon className="h-5 w-5" />
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold text-[#17171C]">LinkedIn</span>
                          <span className="rounded-full bg-[#0A66C2]/10 px-2 py-0.5 font-mono text-[10px] font-medium text-[#0A66C2]">
                            UI Preview
                          </span>
                        </div>
                        <p className="mt-0.5 truncate text-xs text-[#5A5A66]">
                          Assisted Open · Comment &amp; DM workflow
                        </p>
                      </div>
                    </div>

                    <motion.button
                      whileTap={{ scale: 0.97 }}
                      type="button"
                      onClick={() => setLinkedinConnected((v) => !v)}
                      className={`inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-4 py-2 text-xs font-medium transition-all ${linkedinConnected
                        ? 'bg-[#0A66C2] text-white'
                        : 'border border-[#E8E6E1] bg-white text-[#17171C] hover:bg-[#0A66C2]/[0.04]'
                        }`}
                    >
                      {linkedinConnected && <Check className="h-3.5 w-3.5" />}
                      <span>{linkedinConnected ? 'Connected' : 'Connect LinkedIn'}</span>
                    </motion.button>
                  </div>
                </div>
                )}

                {redditNotice && (
                  <p className="mt-3 rounded-xl border border-[#E8E6E1] bg-white/90 px-3 py-2 text-xs text-[#5A5A66]">
                    {redditNotice}
                  </p>
                )}

                <div className="mt-7 flex items-center justify-between border-t border-[#E8E6E1] pt-5">
                  <motion.button
                    whileTap={{ scale: 0.96 }}
                    type="button"
                    onClick={() => setStep(4)}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#E8E6E1] bg-white px-4 py-2.5 text-xs font-medium text-[#5A5A66] hover:text-[#17171C]"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    <span>Back</span>
                  </motion.button>
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.97 }}
                    type="submit"
                    className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#17171C] px-6 py-2.5 text-xs font-medium text-white shadow-md shadow-black/10 hover:bg-black"
                  >
                    <span>Enter Dashboard</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </motion.button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </form>
      </div>
    </section>
  );
}
