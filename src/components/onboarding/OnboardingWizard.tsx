import { useState, type ChangeEvent, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Download,
  FileText,
  Globe,
  ImagePlus,
  MessageSquare,
  Rocket,
  ShieldCheck,
  Sparkles,
  Upload,
  Users,
  Wand2,
  X,
} from 'lucide-react';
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
  durationDays: 3 | 7 | 14 | 30;
  pacing: 'conservative' | 'standard';
  tone: OnboardingTone;
  redditConnected: boolean;
  pastedSamples: string;
  uploadedFileName: string;
  styleRule: string;
}

interface OnboardingWizardProps {
  userName: string;
  initialData?: Partial<OnboardingData>;
  onComplete: (data: OnboardingData) => void;
}

function RedditIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm5.78 11.44c.03.18.05.37.05.56 0 2.86-3.33 5.18-7.43 5.18s-7.43-2.32-7.43-5.18c0-.19.02-.38.05-.56a1.42 1.42 0 0 1-.56-1.13c0-.79.64-1.43 1.43-1.43.38 0 .73.15.99.4 1.01-.72 2.38-1.18 3.91-1.24l.83-3.91a.42.42 0 0 1 .5-.32l2.76.58a.98.98 0 0 1 1.84.47.98.98 0 0 1-.98.98.98.98 0 0 1-.95-.76l-2.37-.5-.72 3.41c1.49.08 2.83.53 3.82 1.24.26-.25.61-.4.99-.4.79 0 1.43.64 1.43 1.43 0 .46-.22.87-.56 1.13zM9.2 13.08a1.12 1.12 0 1 0 0 2.24 1.12 1.12 0 0 0 0-2.24zm5.6 0a1.12 1.12 0 1 0 0 2.24 1.12 1.12 0 0 0 0-2.24zm-4.88 3.74a.36.36 0 0 0 0 .51c.66.66 1.56.98 2.08.98s1.42-.32 2.08-.98a.36.36 0 0 0-.51-.51c-.5.5-1.2.76-1.57.76s-1.07-.26-1.57-.76a.36.36 0 0 0-.51 0z" />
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
    sample: "automod flags links fast. answer cleanly first, drop link only if they ask.",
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

const STEPS = [
  { id: 1 as const, label: 'Product', icon: Rocket },
  { id: 2 as const, label: 'Goal & Apps', icon: Sparkles },
  { id: 3 as const, label: 'How You Talk', icon: Wand2 },
];

export function OnboardingWizard({
  userName,
  initialData,
  onComplete,
}: OnboardingWizardProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1);

  // Step 1: Product + Optional Logo
  const [productName, setProductName] = useState(initialData?.productName || '');
  const [productLogo, setProductLogo] = useState(initialData?.productLogo || '');
  const [productUrl, setProductUrl] = useState(initialData?.productUrl || '');
  const [oneLiner, setOneLiner] = useState(initialData?.oneLiner || '');
  const [audience, setAudience] = useState(initialData?.audience || '');

  // Step 2: Goal, Platforms & Duration
  const [goal, setGoal] = useState<OnboardingGoal>(initialData?.goal || 'waitlist');
  const [customGoal, setCustomGoal] = useState(initialData?.customGoal || '');
  const [destinationUrl, setDestinationUrl] = useState(initialData?.destinationUrl || '');
  const [platforms, setPlatforms] = useState<OnboardingPlatform[]>(
    initialData?.platforms?.length ? initialData.platforms : ['reddit', 'x'],
  );
  const [durationDays, setDurationDays] = useState<3 | 7 | 14 | 30>(
    initialData?.durationDays || 14,
  );
  const [pacing, setPacing] = useState<'conservative' | 'standard'>(
    initialData?.pacing || 'conservative',
  );

  // Step 3: How You Talk
  const [tone, setTone] = useState<OnboardingTone>(initialData?.tone || 'casual');
  const [redditConnected, setRedditConnected] = useState(
    initialData?.redditConnected || false,
  );
  const [showPasteBox, setShowPasteBox] = useState(Boolean(initialData?.pastedSamples));
  const [pastedSamples, setPastedSamples] = useState(initialData?.pastedSamples || '');
  const [uploadedFileName, setUploadedFileName] = useState(
    initialData?.uploadedFileName || '',
  );
  const [styleRule, setStyleRule] = useState(initialData?.styleRule || '');
  const [error, setError] = useState('');

  const firstName = (userName || 'Founder').split(' ')[0];

  const handleLogoUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setProductLogo(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const togglePlatform = (p: OnboardingPlatform) => {
    setPlatforms((prev) =>
      prev.includes(p) ? prev.filter((item) => item !== p) : [...prev, p],
    );
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) setUploadedFileName(file.name);
  };

  const handleNext = (e: FormEvent) => {
    e.preventDefault();
    setError('');

    if (step === 1) {
      if (!productName.trim() || !oneLiner.trim()) {
        setError('Please enter your product name and a short description.');
        return;
      }
      setStep(2);
      return;
    }

    if (step === 2) {
      if (platforms.length === 0) {
        setError('Select at least one platform.');
        return;
      }
      if (goal === 'custom' && !customGoal.trim()) {
        setError('Please describe your custom goal.');
        return;
      }
      setStep(3);
      return;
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
      pacing,
      tone,
      redditConnected,
      pastedSamples: pastedSamples.trim(),
      uploadedFileName,
      styleRule: styleRule.trim(),
    });
  };

  const activeToneObj = TONE_OPTIONS.find((t) => t.id === tone)!;

  return (
    <section className="relative z-10 flex min-h-screen items-center justify-center px-4 pt-24 pb-16 sm:px-6">
      <motion.div
        initial={{ opacity: 0, y: 14, scale: 0.985 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        className="liquid-glass-card relative w-full max-w-[640px] overflow-hidden rounded-[34px] p-6 sm:p-9"
      >
        <BorderBeam duration={8} colorFrom="#7B5CF0" colorTo="#C4B0FA" />

        {/* Animated 3-Node Pill Stepper */}
        <div className="mb-7 flex items-center justify-between gap-2 rounded-full border border-white/80 bg-white/60 p-1.5 backdrop-blur-md">
          {STEPS.map((s) => {
            const Icon = s.icon;
            const isCurrent = step === s.id;
            const isDone = step > s.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  if (s.id < step) setStep(s.id);
                }}
                className={`relative flex flex-1 items-center justify-center gap-2 rounded-full py-2 text-xs font-medium transition-colors ${
                  s.id < step ? 'cursor-pointer' : 'cursor-default'
                } ${isCurrent ? 'text-white' : isDone ? 'text-[#17171C]' : 'text-[#8E8E98]'}`}
              >
                {isCurrent && (
                  <motion.span
                    layoutId="norva-onboard-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-full bg-[#17171C] shadow-sm"
                  />
                )}
                <span className="relative z-10 inline-flex items-center gap-1.5">
                  {isDone ? (
                    <span className="flex h-4 w-4 items-center justify-center rounded-full bg-emerald-500 text-white">
                      <Check className="h-2.5 w-2.5" />
                    </span>
                  ) : (
                    <Icon
                      className={`h-3.5 w-3.5 ${
                        isCurrent ? 'text-[#C4B0FA]' : 'text-current'
                      }`}
                    />
                  )}
                  <span className="hidden sm:inline">{s.label}</span>
                  <span className="sm:hidden">{s.id}</span>
                </span>
              </button>
            );
          })}
        </div>

        <form onSubmit={handleNext}>
          <AnimatePresence mode="wait">
            <motion.div
              key={step}
              initial={{ opacity: 0, y: 10, scale: 0.99 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.99 }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            >
              {step === 1 && (
                <div className="space-y-4">
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div>
                      <h1 className="text-[28px] leading-tight font-medium tracking-tight text-[#17171C] sm:text-[32px]">
                        Your{' '}
                        <span className="font-serif font-normal text-[#7B5CF0] italic">
                          product,
                        </span>{' '}
                        {firstName}.
                      </h1>
                      <p className="mt-1 text-xs text-[#5A5A66]">
                        Upload your logo if you have one and tell Norva what you&apos;re building.
                      </p>
                    </div>

                    {/* Interactive Product Logo Uploader */}
                    <div className="relative shrink-0 self-start sm:self-auto">
                      <motion.label
                        whileHover={{ scale: 1.04 }}
                        whileTap={{ scale: 0.96 }}
                        className="group relative flex h-16 w-16 cursor-pointer items-center justify-center overflow-hidden rounded-2xl border border-dashed border-[#7B5CF0]/45 bg-white/85 shadow-sm transition-colors hover:border-[#7B5CF0]"
                        title="Upload product logo (optional)"
                      >
                        {productLogo ? (
                          <motion.img
                            initial={{ scale: 0.7, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            src={productLogo}
                            alt="Product logo"
                            className="h-full w-full object-contain p-1.5"
                          />
                        ) : (
                          <div className="flex flex-col items-center gap-0.5 text-[#7B5CF0]">
                            <ImagePlus className="h-5 w-5 transition-transform group-hover:scale-110" />
                            <span className="font-mono text-[9px] font-medium text-[#5A5A66]">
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
                        <button
                          type="button"
                          onClick={() => setProductLogo('')}
                          aria-label="Remove logo"
                          className="absolute -top-1.5 -right-1.5 flex h-5 w-5 cursor-pointer items-center justify-center rounded-full bg-[#17171C] text-white shadow-sm hover:bg-black"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="grid gap-3.5 sm:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block text-xs font-medium text-[#5A5A66]">
                        Product Name *
                      </label>
                      <div className="flex items-center gap-2.5 rounded-2xl border border-[#E8E6E1] bg-white/90 px-3.5 py-2.5 transition-colors focus-within:border-[#7B5CF0]">
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[#7B5CF0]/12 text-[#7B5CF0]">
                          <Rocket className="h-3.5 w-3.5" />
                        </span>
                        <input
                          type="text"
                          required
                          autoFocus
                          value={productName}
                          onChange={(e) => setProductName(e.target.value)}
                          placeholder="e.g. Norva"
                          className="w-full bg-transparent text-sm text-[#17171C] placeholder:text-[#8E8E98] focus:outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="mb-1.5 block text-xs font-medium text-[#5A5A66]">
                        Website URL
                      </label>
                      <div className="flex items-center gap-2.5 rounded-2xl border border-[#E8E6E1] bg-white/90 px-3.5 py-2.5 transition-colors focus-within:border-[#7B5CF0]">
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-sky-500/12 text-sky-600">
                          <Globe className="h-3.5 w-3.5" />
                        </span>
                        <input
                          type="text"
                          value={productUrl}
                          onChange={(e) => setProductUrl(e.target.value)}
                          placeholder="https://yourproduct.com"
                          className="w-full bg-transparent text-sm text-[#17171C] placeholder:text-[#8E8E98] focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-[#5A5A66]">
                      What does it do? *
                    </label>
                    <textarea
                      rows={2}
                      required
                      value={oneLiner}
                      onChange={(e) => setOneLiner(e.target.value)}
                      placeholder="1–2 lines on the problem you solve and who it helps"
                      className="w-full rounded-2xl border border-[#E8E6E1] bg-white/90 px-4 py-3 text-sm text-[#17171C] placeholder:text-[#8E8E98] transition-colors focus:border-[#7B5CF0] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-[#5A5A66]">
                      Target Audience
                    </label>
                    <input
                      type="text"
                      value={audience}
                      onChange={(e) => setAudience(e.target.value)}
                      placeholder="e.g. Early-stage SaaS founders, indie hackers"
                      className="w-full rounded-2xl border border-[#E8E6E1] bg-white/90 px-4 py-2.5 text-sm text-[#17171C] placeholder:text-[#8E8E98] transition-colors focus:border-[#7B5CF0] focus:outline-none"
                    />
                  </div>
                </div>
              )}

              {step === 2 && (
                <div className="space-y-5">
                  <div>
                    <h1 className="text-[28px] leading-tight font-medium tracking-tight text-[#17171C] sm:text-[32px]">
                      Pick your{' '}
                      <span className="font-serif font-normal text-[#7B5CF0] italic">
                        goal &amp; apps.
                      </span>
                    </h1>
                  </div>

                  {/* Animated Goal Cards */}
                  <div className="grid gap-2.5 sm:grid-cols-3">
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
                        {
                          id: 'custom',
                          label: 'Custom Goal',
                          sub: 'Demo / Discord',
                          icon: Sparkles,
                          color: 'bg-amber-500/12 text-amber-600',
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
                          className={`cursor-pointer rounded-2xl border p-3.5 text-left transition-all ${
                            active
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
                      className="w-full rounded-2xl border border-[#7B5CF0]/50 bg-white px-4 py-2.5 text-xs text-[#17171C] focus:border-[#7B5CF0] focus:outline-none"
                    />
                  )}

                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-[#5A5A66]">
                      Destination Link
                    </label>
                    <input
                      type="text"
                      value={destinationUrl}
                      onChange={(e) => setDestinationUrl(e.target.value)}
                      placeholder={productUrl || 'https://yourproduct.com/waitlist'}
                      className="w-full rounded-2xl border border-[#E8E6E1] bg-white/90 px-4 py-2.5 text-sm text-[#17171C] placeholder:text-[#8E8E98] focus:border-[#7B5CF0] focus:outline-none"
                    />
                  </div>

                  {/* Animated Brand Platform Cards */}
                  <div>
                    <label className="mb-2 block text-xs font-medium text-[#5A5A66]">
                      Platforms
                    </label>
                    <div className="grid gap-2.5 sm:grid-cols-3">
                      {(
                        [
                          {
                            id: 'reddit',
                            name: 'Reddit',
                            note: 'OAuth · 1-Click',
                            icon: RedditIcon,
                            badgeClass: 'bg-[#FF4500]/12 text-[#FF4500]',
                          },
                          {
                            id: 'x',
                            name: 'X',
                            note: 'Assisted Open',
                            icon: XIcon,
                            badgeClass: 'bg-black/8 text-[#17171C]',
                          },
                          {
                            id: 'linkedin',
                            name: 'LinkedIn',
                            note: 'Assisted Open',
                            icon: LinkedInIcon,
                            badgeClass: 'bg-[#0A66C2]/12 text-[#0A66C2]',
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
                            className={`cursor-pointer rounded-2xl border p-3.5 text-left transition-all ${
                              active
                                ? 'border-[#17171C] bg-[#17171C] text-white shadow-md'
                                : 'border-[#E8E6E1] bg-white/85 text-[#17171C] hover:bg-white'
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <span
                                className={`flex h-8 w-8 items-center justify-center rounded-xl ${
                                  active ? 'bg-white/15 text-white' : p.badgeClass
                                }`}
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
                            <div className="mt-2.5 text-xs font-semibold">{p.name}</div>
                            <div
                              className={`mt-0.5 text-[10.5px] ${
                                active ? 'text-white/70' : 'text-[#6B6B78]'
                              }`}
                            >
                              {p.note}
                            </div>
                          </motion.button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-1.5">
                      {([3, 7, 14, 30] as const).map((d) => (
                        <motion.button
                          key={d}
                          type="button"
                          whileTap={{ scale: 0.94 }}
                          onClick={() => setDurationDays(d)}
                          className={`cursor-pointer rounded-full px-3 py-1 font-mono text-xs font-medium transition-all ${
                            durationDays === d
                              ? 'bg-[#7B5CF0] text-white'
                              : 'border border-[#E8E6E1] bg-white text-[#5A5A66]'
                          }`}
                        >
                          {d}d
                        </motion.button>
                      ))}
                    </div>

                    <div className="inline-flex items-center gap-1 rounded-full bg-black/[0.04] p-0.5 text-[11px]">
                      <button
                        type="button"
                        onClick={() => setPacing('conservative')}
                        className={`cursor-pointer rounded-full px-3 py-1 font-medium transition-all ${
                          pacing === 'conservative'
                            ? 'bg-white text-[#17171C] shadow-2xs'
                            : 'text-[#5A5A66]'
                        }`}
                      >
                        90m Safe
                      </button>
                      <button
                        type="button"
                        onClick={() => setPacing('standard')}
                        className={`cursor-pointer rounded-full px-3 py-1 font-medium transition-all ${
                          pacing === 'standard'
                            ? 'bg-white text-[#17171C] shadow-2xs'
                            : 'text-[#5A5A66]'
                        }`}
                      >
                        45m Standard
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {step === 3 && (
                <div className="space-y-4">
                  <div>
                    <h1 className="text-[28px] leading-tight font-medium tracking-tight text-[#17171C] sm:text-[32px]">
                      How do you{' '}
                      <span className="font-serif font-normal text-[#7B5CF0] italic">talk?</span>
                    </h1>
                  </div>

                  {/* Animated Tone Selector Pills + Live Morphing Reply Preview */}
                  <div className="grid grid-cols-3 gap-2">
                    {TONE_OPTIONS.map((t) => {
                      const active = tone === t.id;
                      return (
                        <motion.button
                          key={t.id}
                          type="button"
                          whileHover={{ y: -1 }}
                          whileTap={{ scale: 0.97 }}
                          onClick={() => setTone(t.id)}
                          className={`cursor-pointer rounded-2xl border p-3 text-left transition-all ${
                            active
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

                  {/* Live Animated Reply Preview */}
                  <div className="liquid-glass-stage rounded-2xl p-4">
                    <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-medium text-[#7B5CF0]">
                      <Wand2 className="h-3.5 w-3.5" />
                      <span>Sample reply in {activeToneObj.title}</span>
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

                  {/* Optional Real Style Sources */}
                  <div className="flex flex-wrap gap-2">
                    <motion.button
                      whileTap={{ scale: 0.96 }}
                      type="button"
                      onClick={() => setRedditConnected((v) => !v)}
                      className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-all ${
                        redditConnected
                          ? 'border-emerald-600 bg-emerald-500/10 text-emerald-700'
                          : 'border-[#E8E6E1] bg-white text-[#17171C]'
                      }`}
                    >
                      <RedditIcon className="h-3.5 w-3.5 text-[#FF4500]" />
                      <span>{redditConnected ? 'Reddit Synced ✓' : 'Sync Reddit'}</span>
                    </motion.button>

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
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#E8E6E1] bg-white px-3 py-1.5 text-xs font-medium text-[#17171C]"
                    >
                      <Upload className="h-3.5 w-3.5 text-[#7B5CF0]" />
                      <span>{uploadedFileName || 'Upload .txt / tweets.js'}</span>
                      <input
                        type="file"
                        accept=".txt,.js,.json,.csv,.zip"
                        onChange={handleFileChange}
                        className="hidden"
                      />
                    </motion.label>
                  </div>

                  {showPasteBox && (
                    <motion.textarea
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      rows={2}
                      value={pastedSamples}
                      onChange={(e) => setPastedSamples(e.target.value)}
                      placeholder="Paste 2–3 of your real X, LinkedIn, or Reddit replies..."
                      className="w-full rounded-2xl border border-[#E8E6E1] bg-white px-3.5 py-2.5 text-xs text-[#17171C] placeholder:text-[#8E8E98] focus:border-[#7B5CF0] focus:outline-none"
                    />
                  )}

                  {/* Initial Do / Don't Rule */}
                  <div>
                    <label className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-[#5A5A66]">
                      <FileText className="h-3.5 w-3.5 text-[#7B5CF0]" />
                      <span>Do / Don&apos;t rule (Optional)</span>
                    </label>
                    <input
                      type="text"
                      value={styleRule}
                      onChange={(e) => setStyleRule(e.target.value)}
                      placeholder="e.g. Never use emojis or exclamation marks"
                      className="w-full rounded-2xl border border-[#E8E6E1] bg-white/90 px-4 py-2.5 text-xs text-[#17171C] placeholder:text-[#8E8E98] focus:border-[#7B5CF0] focus:outline-none"
                    />
                  </div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>

          {error && (
            <p className="mt-4 rounded-xl bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-700">
              {error}
            </p>
          )}

          {/* Footer Navigation */}
          <div className="mt-7 flex items-center justify-between gap-3 border-t border-[#E8E6E1] pt-5">
            {step > 1 ? (
              <motion.button
                whileTap={{ scale: 0.96 }}
                type="button"
                onClick={() => setStep((s) => (s === 3 ? 2 : 1))}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#E8E6E1] bg-white px-4 py-2.5 text-xs font-medium text-[#5A5A66] hover:text-[#17171C]"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Back</span>
              </motion.button>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-[11.5px] text-[#6B6B78]">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                Takes &lt;60s
              </span>
            )}

            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.97 }}
              type="submit"
              className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#17171C] px-6 py-2.5 text-xs font-medium text-white shadow-md shadow-black/10 transition-colors hover:bg-black"
            >
              <span>{step === 3 ? 'Enter Dashboard' : 'Continue'}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </motion.button>
          </div>
        </form>
      </motion.div>
    </section>
  );
}
