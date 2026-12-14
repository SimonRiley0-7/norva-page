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
  Sparkles,
  Upload,
  Users,
  Wand2,
  X,
} from 'lucide-react';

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
  initialStep?: 1 | 2 | 3 | 4;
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
    sample: 'Totally normal early on. Happy to share the checklist we used if helpful.',
  },
];

const STEPS = [
  { id: 1 as const, label: 'Name' },
  { id: 2 as const, label: 'Product' },
  { id: 3 as const, label: 'Goal & Apps' },
  { id: 4 as const, label: 'How You Talk' },
];

const APPLE_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export function OnboardingWizard({
  userName,
  initialStep = 1,
  initialData,
  onComplete,
}: OnboardingWizardProps) {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(initialStep);

  // Step 1 & 2: Product
  const [productName, setProductName] = useState(initialData?.productName || '');
  const [productLogo, setProductLogo] = useState(initialData?.productLogo || '');
  const [productUrl, setProductUrl] = useState(initialData?.productUrl || '');
  const [oneLiner, setOneLiner] = useState(initialData?.oneLiner || '');
  const [audience, setAudience] = useState(initialData?.audience || '');

  // Step 3: Goal, Platforms & Duration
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

  // Step 4: How You Talk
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
  const activeToneObj = TONE_OPTIONS.find((t) => t.id === tone)!;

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

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) setUploadedFileName(file.name);
  };

  const handleNext = (e: FormEvent) => {
    e.preventDefault();
    setError('');

    if (step === 1) {
      if (!productName.trim()) {
        setError('Please enter your product name.');
        return;
      }
      setStep(2);
      return;
    }

    if (step === 2) {
      if (!oneLiner.trim()) {
        setError('Please add a short 1-2 line description.');
        return;
      }
      setStep(3);
      return;
    }

    if (step === 3) {
      if (platforms.length === 0) {
        setError('Select at least one platform.');
        return;
      }
      if (goal === 'custom' && !customGoal.trim()) {
        setError('Please specify your custom goal.');
        return;
      }
      setStep(4);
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

  const headings: Record<1 | 2 | 3 | 4, { main: string; serif: string }> = {
    1: { main: 'Name your', serif: 'product.' },
    2: { main: 'Describe', serif: productName.trim() || 'your product.' },
    3: { main: 'Goal &', serif: 'channels.' },
    4: { main: 'How you', serif: 'talk.' },
  };

  return (
    <section className="relative z-10 mx-auto max-w-[960px] px-4 pt-24 pb-16 sm:px-6">
      {/* Spatial Glass Stage matching GlassyDashboard */}
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: APPLE_EASE }}
        className="rounded-[34px] border border-white/80 bg-[rgb(250_249_247/58%)] p-6 shadow-[0_24px_72px_rgb(23_23_28/10%),inset_1px_1px_1px_rgb(255_255_255/92%)] backdrop-blur-xl sm:p-9"
      >
        {/* Top Stage Header + Pill Stepper */}
        <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h1 className="text-[30px] leading-[1.06] font-medium tracking-tight text-[#17171C] sm:text-[40px]">
              {headings[step].main}{' '}
              <span className="font-serif font-normal text-[#7B5CF0] italic">
                {headings[step].serif}
              </span>
            </h1>
          </div>

          {/* Dashboard-style .gd-period Pill Stepper */}
          <div className="inline-flex items-center self-start rounded-full border border-white/80 bg-[#F6F4FC]/70 p-1 shadow-[inset_0_1px_0_rgba(255,255,255,0.6)]">
            {STEPS.map((s) => {
              const isCurrent = step === s.id;
              const isDone = step > s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    if (s.id <= step) setStep(s.id);
                  }}
                  className={`relative rounded-full px-3.5 py-1.5 text-[11.5px] font-medium transition-colors ${
                    s.id <= step ? 'cursor-pointer' : 'cursor-default'
                  } ${isCurrent ? 'text-white' : isDone ? 'text-[#17171C]' : 'text-[#8E8E98]'}`}
                >
                  {isCurrent && (
                    <motion.span
                      layoutId="norva-onboard-tab"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-full bg-[#17171C]"
                    />
                  )}
                  <span className="relative z-10 inline-flex items-center gap-1.5">
                    {isDone && <Check className="h-3 w-3 text-emerald-600" />}
                    <span>{s.label}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <form onSubmit={handleNext}>
          <AnimatePresence mode="wait">
            <motion.div
              key={step}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.24, ease: APPLE_EASE }}
            >
              {/* STEP 1: Product Name */}
              {step === 1 && (
                <div className="rounded-[22px] border border-white/80 bg-white/65 p-5 shadow-[0_6px_20px_rgb(23_23_28/6%)] sm:p-6">
                  <label className="mb-2 block text-xs font-medium text-[#5A5A66]">
                    What are you building, {firstName}?
                  </label>
                  <div className="flex items-center gap-3 rounded-2xl border border-[#17171C]/10 bg-[#F6F4FC]/60 px-4 py-3.5 focus-within:border-[#7B5CF0]">
                    <Rocket className="h-4 w-4 shrink-0 text-[#7B5CF0]" />
                    <input
                      type="text"
                      required
                      autoFocus
                      value={productName}
                      onChange={(e) => setProductName(e.target.value)}
                      placeholder="Product name (e.g. Norva)"
                      className="w-full bg-transparent text-base font-medium text-[#17171C] placeholder:text-[#8E8E98] focus:outline-none"
                    />
                  </div>
                </div>
              )}

              {/* STEP 2: Details & Logo */}
              {step === 2 && (
                <div className="grid gap-4 md:grid-cols-12">
                  <div className="rounded-[22px] border border-white/80 bg-white/65 p-5 shadow-[0_6px_20px_rgb(23_23_28/6%)] md:col-span-4">
                    <div className="text-xs font-medium text-[#5A5A66]">Logo (optional)</div>
                    <div className="mt-3 flex items-center gap-3">
                      <div className="relative">
                        <label className="flex h-20 w-20 cursor-pointer items-center justify-center overflow-hidden rounded-2xl border border-dashed border-[#7B5CF0]/40 bg-[#F6F4FC]/70 transition-colors hover:border-[#7B5CF0]">
                          {productLogo ? (
                            <img
                              src={productLogo}
                              alt="Product logo"
                              className="h-full w-full object-contain p-2"
                            />
                          ) : (
                            <ImagePlus className="h-5 w-5 text-[#7B5CF0]" />
                          )}
                          <input
                            type="file"
                            accept="image/png,image/jpeg,image/webp,image/svg+xml"
                            onChange={handleLogoUpload}
                            className="hidden"
                          />
                        </label>
                        {productLogo && (
                          <button
                            type="button"
                            onClick={() => setProductLogo('')}
                            aria-label="Remove logo"
                            className="absolute -top-1.5 -right-1.5 flex h-5 w-5 cursor-pointer items-center justify-center rounded-full bg-[#17171C] text-white"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        )}
                      </div>
                      <div className="text-xs text-[#5A5A66]">
                        {productLogo ? 'Logo uploaded' : 'PNG, SVG, or JPG'}
                      </div>
                    </div>

                    <div className="mt-4">
                      <label className="mb-1.5 block text-xs font-medium text-[#5A5A66]">
                        Website URL
                      </label>
                      <div className="flex items-center gap-2 rounded-xl border border-[#17171C]/10 bg-[#F6F4FC]/60 px-3 py-2 focus-within:border-[#7B5CF0]">
                        <Globe className="h-3.5 w-3.5 shrink-0 text-[#5A5A66]" />
                        <input
                          type="text"
                          value={productUrl}
                          onChange={(e) => setProductUrl(e.target.value)}
                          placeholder="https://yourproduct.com"
                          className="w-full bg-transparent text-xs text-[#17171C] placeholder:text-[#8E8E98] focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="space-y-3.5 rounded-[22px] border border-white/80 bg-white/65 p-5 shadow-[0_6px_20px_rgb(23_23_28/6%)] md:col-span-8">
                    <div>
                      <label className="mb-1.5 block text-xs font-medium text-[#5A5A66]">
                        What does it do? *
                      </label>
                      <textarea
                        rows={3}
                        required
                        autoFocus
                        value={oneLiner}
                        onChange={(e) => setOneLiner(e.target.value)}
                        placeholder="1-2 lines on the problem you solve"
                        className="w-full rounded-xl border border-[#17171C]/10 bg-[#F6F4FC]/60 px-3.5 py-2.5 text-sm text-[#17171C] placeholder:text-[#8E8E98] focus:border-[#7B5CF0] focus:outline-none"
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
                        className="w-full rounded-xl border border-[#17171C]/10 bg-[#F6F4FC]/60 px-3.5 py-2.5 text-sm text-[#17171C] placeholder:text-[#8E8E98] focus:border-[#7B5CF0] focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 3: Goal & Apps (Matches Dashboard .gd-metric[data-tone="teal"] tiles) */}
              {step === 3 && (
                <div className="space-y-4">
                  <div className="grid gap-3 sm:grid-cols-3">
                    {(
                      [
                        { id: 'waitlist', label: 'Waitlist Signups', sub: 'Track signups', icon: Users },
                        { id: 'downloads', label: 'App Downloads', sub: 'Track .dmg / .exe', icon: Download },
                        { id: 'custom', label: 'Custom Goal', sub: 'Demo / Discord', icon: Sparkles },
                      ] as const
                    ).map((g) => {
                      const Icon = g.icon;
                      const active = goal === g.id;
                      return (
                        <motion.button
                          key={g.id}
                          type="button"
                          whileHover={{ y: -2 }}
                          whileTap={{ scale: 0.98 }}
                          onClick={() => setGoal(g.id)}
                          className={`flex min-h-[104px] cursor-pointer flex-col justify-between rounded-[20px] border p-4 text-left transition-all ${
                            active
                              ? 'border-[#C4B0FA]/60 bg-gradient-to-br from-[#7B5CF0] to-[#4C35A8] text-white shadow-[0_8px_20px_rgba(123,92,240,0.24)]'
                              : 'border-white/80 bg-white/65 text-[#17171C] shadow-[0_6px_20px_rgb(23_23_28/6%)] hover:bg-white/85'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-medium">{g.label}</span>
                            <span
                              className={`flex h-7 w-7 items-center justify-center rounded-lg ${
                                active ? 'bg-white/18 text-white' : 'bg-[#F6F4FC] text-[#5A5A66]'
                              }`}
                            >
                              <Icon className="h-3.5 w-3.5" />
                            </span>
                          </div>
                          <div className={`text-[11px] ${active ? 'text-white/80' : 'text-[#5A5A66]'}`}>
                            {g.sub}
                          </div>
                        </motion.button>
                      );
                    })}
                  </div>

                  {goal === 'custom' && (
                    <input
                      type="text"
                      value={customGoal}
                      onChange={(e) => setCustomGoal(e.target.value)}
                      placeholder="Specify your goal (e.g. Book 15m Calendly demo)"
                      className="w-full rounded-xl border border-[#7B5CF0]/50 bg-white/85 px-4 py-2.5 text-xs text-[#17171C] focus:border-[#7B5CF0] focus:outline-none"
                    />
                  )}

                  <div className="grid gap-3 sm:grid-cols-3">
                    {(
                      [
                        { id: 'reddit', name: 'Reddit', note: 'OAuth · 1-Click', icon: RedditIcon },
                        { id: 'x', name: 'X', note: 'Assisted Open', icon: XIcon },
                        { id: 'linkedin', name: 'LinkedIn', note: 'Assisted Open', icon: LinkedInIcon },
                      ] as const
                    ).map((p) => {
                      const Icon = p.icon;
                      const active = platforms.includes(p.id);
                      return (
                        <motion.button
                          key={p.id}
                          type="button"
                          whileHover={{ y: -2 }}
                          whileTap={{ scale: 0.98 }}
                          onClick={() => togglePlatform(p.id)}
                          className={`flex cursor-pointer items-center justify-between rounded-[20px] border p-4 text-left transition-all ${
                            active
                              ? 'border-[#17171C] bg-[#17171C] text-white shadow-md'
                              : 'border-white/80 bg-white/65 text-[#17171C] hover:bg-white/85'
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <span
                              className={`flex h-8 w-8 items-center justify-center rounded-xl ${
                                active ? 'bg-white/15 text-white' : 'bg-[#F6F4FC] text-[#17171C]'
                              }`}
                            >
                              <Icon className="h-4 w-4" />
                            </span>
                            <div>
                              <div className="text-xs font-medium">{p.name}</div>
                              <div className={`text-[10.5px] ${active ? 'text-white/70' : 'text-[#5A5A66]'}`}>
                                {p.note}
                              </div>
                            </div>
                          </div>
                          {active && <Check className="h-4 w-4 text-[#C4B0FA]" />}
                        </motion.button>
                      );
                    })}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-[20px] border border-white/80 bg-white/65 px-4 py-3">
                    <input
                      type="text"
                      value={destinationUrl}
                      onChange={(e) => setDestinationUrl(e.target.value)}
                      placeholder={productUrl || 'Destination link (waitlist / download)'}
                      className="min-w-[200px] flex-1 bg-transparent text-xs text-[#17171C] placeholder:text-[#8E8E98] focus:outline-none"
                    />
                    <div className="flex items-center gap-2">
                      {([3, 7, 14, 30] as const).map((d) => (
                        <button
                          key={d}
                          type="button"
                          onClick={() => setDurationDays(d)}
                          className={`cursor-pointer rounded-full px-2.5 py-1 font-mono text-[11px] font-medium ${
                            durationDays === d
                              ? 'bg-[#7B5CF0] text-white'
                              : 'bg-[#F6F4FC] text-[#5A5A66]'
                          }`}
                        >
                          {d}d
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() =>
                          setPacing((p) => (p === 'conservative' ? 'standard' : 'conservative'))
                        }
                        className="cursor-pointer rounded-full bg-[#17171C] px-3 py-1 text-[11px] font-medium text-white"
                      >
                        {pacing === 'conservative' ? 'Safe Pace (90m)' : 'Standard Pace (45m)'}
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 4: How You Talk */}
              {step === 4 && (
                <div className="space-y-4">
                  <div className="grid gap-3 sm:grid-cols-3">
                    {TONE_OPTIONS.map((t) => {
                      const active = tone === t.id;
                      return (
                        <motion.button
                          key={t.id}
                          type="button"
                          whileHover={{ y: -2 }}
                          whileTap={{ scale: 0.98 }}
                          onClick={() => setTone(t.id)}
                          className={`cursor-pointer rounded-[20px] border p-4 text-left transition-all ${
                            active
                              ? 'border-[#C4B0FA]/60 bg-gradient-to-br from-[#7B5CF0] to-[#4C35A8] text-white shadow-[0_8px_20px_rgba(123,92,240,0.24)]'
                              : 'border-white/80 bg-white/65 text-[#17171C] hover:bg-white/85'
                          }`}
                        >
                          <div className="flex items-center justify-between text-xs font-medium">
                            <span>{t.title}</span>
                            {active && <Check className="h-3.5 w-3.5" />}
                          </div>
                          <div className={`mt-1 text-[11px] ${active ? 'text-white/80' : 'text-[#5A5A66]'}`}>
                            {t.badge}
                          </div>
                        </motion.button>
                      );
                    })}
                  </div>

                  <div className="rounded-[20px] border border-white/80 bg-white/65 p-4">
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

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setRedditConnected((v) => !v)}
                      className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium ${
                        redditConnected
                          ? 'border-emerald-600 bg-emerald-500/10 text-emerald-700'
                          : 'border-white/80 bg-white/75 text-[#17171C]'
                      }`}
                    >
                      <RedditIcon className="h-3.5 w-3.5 text-[#FF4500]" />
                      <span>{redditConnected ? 'Reddit Synced' : 'Sync Reddit'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setShowPasteBox((v) => !v)}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/80 bg-white/75 px-3.5 py-1.5 text-xs font-medium text-[#17171C]"
                    >
                      <MessageSquare className="h-3.5 w-3.5 text-[#7B5CF0]" />
                      <span>Paste X / LinkedIn</span>
                    </button>

                    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/80 bg-white/75 px-3.5 py-1.5 text-xs font-medium text-[#17171C]">
                      <Upload className="h-3.5 w-3.5 text-[#7B5CF0]" />
                      <span>{uploadedFileName || 'Upload .txt / tweets.js'}</span>
                      <input
                        type="file"
                        accept=".txt,.js,.json,.csv,.zip"
                        onChange={handleFileChange}
                        className="hidden"
                      />
                    </label>
                  </div>

                  {showPasteBox && (
                    <textarea
                      rows={2}
                      value={pastedSamples}
                      onChange={(e) => setPastedSamples(e.target.value)}
                      placeholder="Paste 2-3 of your real X, LinkedIn, or Reddit replies..."
                      className="w-full rounded-xl border border-[#17171C]/10 bg-white/80 px-3.5 py-2.5 text-xs text-[#17171C] placeholder:text-[#8E8E98] focus:border-[#7B5CF0] focus:outline-none"
                    />
                  )}

                  <div className="flex items-center gap-2 rounded-xl border border-white/80 bg-white/65 px-3.5 py-2.5">
                    <FileText className="h-3.5 w-3.5 shrink-0 text-[#7B5CF0]" />
                    <input
                      type="text"
                      value={styleRule}
                      onChange={(e) => setStyleRule(e.target.value)}
                      placeholder="Optional Do / Don't rule (e.g. Keep replies under 2 lines)"
                      className="w-full bg-transparent text-xs text-[#17171C] placeholder:text-[#8E8E98] focus:outline-none"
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
          <div className="mt-7 flex items-center justify-between gap-3 pt-2">
            {step > 1 ? (
              <button
                type="button"
                onClick={() => setStep((s) => (s === 4 ? 3 : s === 3 ? 2 : 1))}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/80 bg-white/85 px-4 py-2 text-xs font-medium text-[#17171C] hover:bg-white"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Back</span>
              </button>
            ) : (
              <span />
            )}

            <button
              type="submit"
              className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#17171C] px-6 py-2.5 text-xs font-medium text-white transition-all hover:brightness-110"
            >
              <span>{step === 4 ? 'Enter Dashboard' : 'Continue'}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </form>
      </motion.div>
    </section>
  );
}
