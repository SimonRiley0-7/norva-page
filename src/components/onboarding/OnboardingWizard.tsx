import { useState, type ChangeEvent, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Download,
  Globe,
  ImagePlus,
  MessageSquare,
  Rocket,
  Sparkles,
  Upload,
  Users,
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

const TONE_OPTIONS: { id: OnboardingTone; title: string; sample: string }[] = [
  {
    id: 'casual',
    title: 'Casual',
    sample: 'automod flags links fast. answer cleanly first, drop link only if they ask.',
  },
  {
    id: 'builder',
    title: 'Builder',
    sample: 'We hit the same pacing limit — 90m gaps fixed drops without touching OAuth.',
  },
  {
    id: 'warm',
    title: 'Warm',
    sample: 'Totally normal early on! Happy to share the checklist we used if helpful.',
  },
];

const APPLE_EASE = [0.22, 1, 0.36, 1] as const;

export function OnboardingWizard({
  userName,
  initialData,
  onComplete,
}: OnboardingWizardProps) {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);

  const [productName, setProductName] = useState(initialData?.productName || '');
  const [productLogo, setProductLogo] = useState(initialData?.productLogo || '');
  const [productUrl, setProductUrl] = useState(initialData?.productUrl || '');
  const [oneLiner, setOneLiner] = useState(initialData?.oneLiner || '');
  const [audience, setAudience] = useState(initialData?.audience || '');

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
        setError('Enter your product name.');
        return;
      }
      setStep(2);
      return;
    }

    if (step === 2) {
      if (!oneLiner.trim()) {
        setError('Add a short description.');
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

  const activeToneObj = TONE_OPTIONS.find((t) => t.id === tone)!;

  return (
    <section className="relative z-10 flex min-h-screen flex-col items-center justify-center px-4 pt-24 pb-16 sm:px-6">
      {/* Apple Progress Dots */}
      <div className="mb-8 flex items-center gap-2" aria-label={`Step ${step} of 4`}>
        {([1, 2, 3, 4] as const).map((dot) => (
          <motion.button
            key={dot}
            type="button"
            layout
            onClick={() => {
              if (dot < step) setStep(dot);
            }}
            transition={{ type: 'spring', stiffness: 450, damping: 30 }}
            className={`h-1.5 rounded-full transition-colors ${
              dot < step ? 'cursor-pointer' : 'cursor-default'
            } ${
              dot === step
                ? 'w-7 bg-[#7B5CF0]'
                : dot < step
                  ? 'w-2.5 bg-[#7B5CF0]/45'
                  : 'w-1.5 bg-black/15'
            }`}
            aria-label={`Step ${dot}`}
          />
        ))}
      </div>

      <div className="w-full max-w-[540px]">
        <form onSubmit={handleNext}>
          <AnimatePresence mode="wait">
            {/* PAGE 1: Animated Orb + Only Product Name */}
            {step === 1 && (
              <motion.div
                key="step-1"
                initial={{ opacity: 0, y: 18, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -16, scale: 0.97 }}
                transition={{ duration: 0.36, ease: APPLE_EASE }}
                className="flex flex-col items-center text-center"
              >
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
                    animate={{ scale: productName.trim() ? 1.06 : 1 }}
                    transition={{ type: 'spring', stiffness: 320, damping: 22 }}
                    className="liquid-glass-card relative flex h-16 w-16 items-center justify-center rounded-[22px] shadow-[0_14px_34px_-10px_rgba(123,92,240,0.42)]"
                  >
                    <Rocket className="h-7 w-7 text-[#7B5CF0]" />
                  </motion.div>
                </div>

                <p className="mb-2 font-mono text-[11px] font-medium tracking-wider text-[#7B5CF0] uppercase">
                  Hey {firstName}
                </p>

                <h1 className="text-[36px] leading-[1.08] font-medium tracking-tight text-[#17171C] sm:text-[46px]">
                  What are you{' '}
                  <span className="font-serif font-normal text-[#7B5CF0] italic">building?</span>
                </h1>

                <div className="mt-8 w-full max-w-[420px]">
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
                </div>

                {error && <p className="mt-3 text-xs font-medium text-rose-600">{error}</p>}

                <motion.button
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.96 }}
                  type="submit"
                  className="mt-7 inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#17171C] px-7 py-3 text-sm font-medium text-white shadow-lg shadow-black/15 hover:bg-black"
                >
                  <span>Continue</span>
                  <ArrowRight className="h-4 w-4" />
                </motion.button>
              </motion.div>
            )}

            {/* PAGE 2: Cardless Minimal Product Details + Logo Upload */}
            {step === 2 && (
              <motion.div
                key="step-2"
                initial={{ opacity: 0, y: 18, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -16, scale: 0.98 }}
                transition={{ duration: 0.34, ease: APPLE_EASE }}
                className="flex flex-col items-center text-center"
              >
                {/* Logo Upload Circle */}
                <div className="relative mb-5">
                  <motion.label
                    whileHover={{ scale: 1.06, rotate: -2 }}
                    whileTap={{ scale: 0.95 }}
                    className="group relative flex h-16 w-16 cursor-pointer items-center justify-center overflow-hidden rounded-[22px] border border-dashed border-[#7B5CF0]/45 bg-white/85 shadow-sm backdrop-blur-md transition-colors hover:border-[#7B5CF0]"
                    title="Upload logo (optional)"
                  >
                    {productLogo ? (
                      <motion.img
                        initial={{ scale: 0.6, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        src={productLogo}
                        alt={productName}
                        className="h-full w-full object-contain p-2"
                      />
                    ) : (
                      <div className="flex flex-col items-center gap-0.5 text-[#7B5CF0]">
                        <ImagePlus className="h-5 w-5" />
                        <span className="font-mono text-[9px] text-[#6B6B78]">Logo</span>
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
                      className="absolute -top-1.5 -right-1.5 flex h-5 w-5 cursor-pointer items-center justify-center rounded-full bg-[#17171C] text-white"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  )}
                </div>

                <h2 className="text-[32px] leading-[1.08] font-medium tracking-tight text-[#17171C] sm:text-[40px]">
                  About{' '}
                  <span className="font-serif font-normal text-[#7B5CF0] italic">
                    {productName}
                  </span>
                </h2>

                <div className="mt-7 w-full space-y-3 text-left">
                  <div className="liquid-glass-pill flex items-center gap-3 rounded-full px-5 py-3">
                    <Globe className="h-4 w-4 shrink-0 text-[#7B5CF0]" />
                    <input
                      type="text"
                      autoFocus
                      value={productUrl}
                      onChange={(e) => setProductUrl(e.target.value)}
                      placeholder="Website URL (optional)"
                      className="w-full bg-transparent text-sm text-[#17171C] placeholder:text-[#8E8E98] focus:outline-none"
                    />
                  </div>

                  <div className="liquid-glass-card rounded-[24px] px-5 py-3.5">
                    <textarea
                      rows={2}
                      required
                      value={oneLiner}
                      onChange={(e) => setOneLiner(e.target.value)}
                      placeholder="What does it do? (1–2 lines)"
                      className="w-full resize-none bg-transparent text-sm text-[#17171C] placeholder:text-[#8E8E98] focus:outline-none"
                    />
                  </div>

                  <div className="liquid-glass-pill flex items-center gap-3 rounded-full px-5 py-3">
                    <Users className="h-4 w-4 shrink-0 text-[#7B5CF0]" />
                    <input
                      type="text"
                      value={audience}
                      onChange={(e) => setAudience(e.target.value)}
                      placeholder="Target audience (e.g. SaaS founders)"
                      className="w-full bg-transparent text-sm text-[#17171C] placeholder:text-[#8E8E98] focus:outline-none"
                    />
                  </div>
                </div>

                {error && <p className="mt-3 text-xs font-medium text-rose-600">{error}</p>}

                <div className="mt-7 flex items-center gap-3">
                  <motion.button
                    whileTap={{ scale: 0.96 }}
                    type="button"
                    onClick={() => setStep(1)}
                    className="liquid-glass-pill inline-flex cursor-pointer items-center gap-1.5 rounded-full px-5 py-3 text-xs font-medium text-[#5A5A66] hover:text-[#17171C]"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    <span>Back</span>
                  </motion.button>
                  <motion.button
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.96 }}
                    type="submit"
                    className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#17171C] px-7 py-3 text-sm font-medium text-white shadow-lg shadow-black/15 hover:bg-black"
                  >
                    <span>Continue</span>
                    <ArrowRight className="h-4 w-4" />
                  </motion.button>
                </div>
              </motion.div>
            )}

            {/* PAGE 3: Cardless Minimal Goal & Channels */}
            {step === 3 && (
              <motion.div
                key="step-3"
                initial={{ opacity: 0, y: 18, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -16, scale: 0.98 }}
                transition={{ duration: 0.34, ease: APPLE_EASE }}
                className="flex flex-col items-center text-center"
              >
                <h2 className="text-[32px] leading-[1.08] font-medium tracking-tight text-[#17171C] sm:text-[40px]">
                  Where should it{' '}
                  <span className="font-serif font-normal text-[#7B5CF0] italic">grow?</span>
                </h2>

                {/* Goal Pills */}
                <div className="mt-7 grid w-full grid-cols-3 gap-2.5">
                  {(
                    [
                      { id: 'waitlist', label: 'Waitlist', icon: Users },
                      { id: 'downloads', label: 'Downloads', icon: Download },
                      { id: 'custom', label: 'Custom', icon: Sparkles },
                    ] as const
                  ).map((g) => {
                    const Icon = g.icon;
                    const active = goal === g.id;
                    return (
                      <motion.button
                        key={g.id}
                        type="button"
                        whileHover={{ y: -2 }}
                        whileTap={{ scale: 0.96 }}
                        onClick={() => setGoal(g.id)}
                        className={`flex cursor-pointer flex-col items-center gap-2 rounded-[22px] p-4 transition-all ${
                          active
                            ? 'bg-[#17171C] text-white shadow-lg shadow-black/15'
                            : 'liquid-glass-card text-[#17171C]'
                        }`}
                      >
                        <Icon
                          className={`h-5 w-5 ${active ? 'text-[#C4B0FA]' : 'text-[#7B5CF0]'}`}
                        />
                        <span className="text-xs font-medium">{g.label}</span>
                      </motion.button>
                    );
                  })}
                </div>

                {goal === 'custom' && (
                  <motion.div
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="liquid-glass-pill mt-3 w-full rounded-full px-5 py-2.5"
                  >
                    <input
                      type="text"
                      value={customGoal}
                      onChange={(e) => setCustomGoal(e.target.value)}
                      placeholder="Describe your goal (e.g. Calendly demo)"
                      className="w-full bg-transparent text-center text-sm text-[#17171C] placeholder:text-[#8E8E98] focus:outline-none"
                    />
                  </motion.div>
                )}

                <div className="liquid-glass-pill mt-3 w-full rounded-full px-5 py-3">
                  <input
                    type="text"
                    value={destinationUrl}
                    onChange={(e) => setDestinationUrl(e.target.value)}
                    placeholder={`Destination link (${productUrl || 'https://...'})`}
                    className="w-full bg-transparent text-center text-sm text-[#17171C] placeholder:text-[#8E8E98] focus:outline-none"
                  />
                </div>

                {/* Platforms */}
                <div className="mt-4 grid w-full grid-cols-3 gap-2.5">
                  {(
                    [
                      { id: 'reddit', name: 'Reddit', icon: RedditIcon, color: 'text-[#FF4500]' },
                      { id: 'x', name: 'X', icon: XIcon, color: 'text-[#17171C]' },
                      { id: 'linkedin', name: 'LinkedIn', icon: LinkedInIcon, color: 'text-[#0A66C2]' },
                    ] as const
                  ).map((p) => {
                    const Icon = p.icon;
                    const active = platforms.includes(p.id);
                    return (
                      <motion.button
                        key={p.id}
                        type="button"
                        whileHover={{ y: -2 }}
                        whileTap={{ scale: 0.96 }}
                        onClick={() => togglePlatform(p.id)}
                        className={`flex cursor-pointer items-center justify-center gap-2 rounded-full py-3 text-xs font-medium transition-all ${
                          active
                            ? 'bg-[#7B5CF0] text-white shadow-md shadow-[#7B5CF0]/25'
                            : 'liquid-glass-pill text-[#5A5A66]'
                        }`}
                      >
                        <Icon className={`h-4 w-4 ${active ? 'text-white' : p.color}`} />
                        <span>{p.name}</span>
                      </motion.button>
                    );
                  })}
                </div>

                {/* Duration & Pacing */}
                <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                  {([3, 7, 14, 30] as const).map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setDurationDays(d)}
                      className={`cursor-pointer rounded-full px-3.5 py-1.5 font-mono text-xs font-medium transition-all ${
                        durationDays === d
                          ? 'bg-[#17171C] text-white'
                          : 'liquid-glass-pill text-[#5A5A66]'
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
                    className="liquid-glass-pill cursor-pointer rounded-full px-3.5 py-1.5 font-mono text-xs font-medium text-[#7B5CF0]"
                  >
                    {pacing === 'conservative' ? '90m Safe' : '45m Standard'}
                  </button>
                </div>

                {error && <p className="mt-3 text-xs font-medium text-rose-600">{error}</p>}

                <div className="mt-7 flex items-center gap-3">
                  <motion.button
                    whileTap={{ scale: 0.96 }}
                    type="button"
                    onClick={() => setStep(2)}
                    className="liquid-glass-pill inline-flex cursor-pointer items-center gap-1.5 rounded-full px-5 py-3 text-xs font-medium text-[#5A5A66] hover:text-[#17171C]"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    <span>Back</span>
                  </motion.button>
                  <motion.button
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.96 }}
                    type="submit"
                    className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#17171C] px-7 py-3 text-sm font-medium text-white shadow-lg shadow-black/15 hover:bg-black"
                  >
                    <span>Continue</span>
                    <ArrowRight className="h-4 w-4" />
                  </motion.button>
                </div>
              </motion.div>
            )}

            {/* PAGE 4: Cardless Minimal How You Talk */}
            {step === 4 && (
              <motion.div
                key="step-4"
                initial={{ opacity: 0, y: 18, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -16, scale: 0.98 }}
                transition={{ duration: 0.34, ease: APPLE_EASE }}
                className="flex flex-col items-center text-center"
              >
                <h2 className="text-[32px] leading-[1.08] font-medium tracking-tight text-[#17171C] sm:text-[40px]">
                  How do you{' '}
                  <span className="font-serif font-normal text-[#7B5CF0] italic">talk?</span>
                </h2>

                <div className="mt-7 grid w-full grid-cols-3 gap-2">
                  {TONE_OPTIONS.map((t) => {
                    const active = tone === t.id;
                    return (
                      <motion.button
                        key={t.id}
                        type="button"
                        whileTap={{ scale: 0.96 }}
                        onClick={() => setTone(t.id)}
                        className={`cursor-pointer rounded-full py-2.5 text-xs font-medium transition-all ${
                          active
                            ? 'bg-[#17171C] text-white shadow-md'
                            : 'liquid-glass-pill text-[#5A5A66]'
                        }`}
                      >
                        {t.title}
                      </motion.button>
                    );
                  })}
                </div>

                {/* Floating Sample Quote */}
                <div className="liquid-glass-card mt-4 w-full rounded-[24px] px-5 py-4 text-left">
                  <AnimatePresence mode="wait">
                    <motion.p
                      key={tone}
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.18 }}
                      className="text-[13px] leading-relaxed text-[#17171C]"
                    >
                      &ldquo;{activeToneObj.sample}&rdquo;
                    </motion.p>
                  </AnimatePresence>
                </div>

                {/* Optional Sources */}
                <div className="mt-4 flex flex-wrap justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => setRedditConnected((v) => !v)}
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-all ${
                      redditConnected
                        ? 'bg-emerald-600 text-white'
                        : 'liquid-glass-pill text-[#17171C]'
                    }`}
                  >
                    <RedditIcon
                      className={`h-3.5 w-3.5 ${redditConnected ? 'text-white' : 'text-[#FF4500]'}`}
                    />
                    <span>{redditConnected ? 'Reddit Synced ✓' : 'Sync Reddit'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowPasteBox((v) => !v)}
                    className="liquid-glass-pill inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium text-[#17171C]"
                  >
                    <MessageSquare className="h-3.5 w-3.5 text-[#7B5CF0]" />
                    <span>Paste posts</span>
                  </button>

                  <label className="liquid-glass-pill inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium text-[#17171C]">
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
                  <motion.textarea
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    rows={2}
                    value={pastedSamples}
                    onChange={(e) => setPastedSamples(e.target.value)}
                    placeholder="Paste 2–3 real X, LinkedIn, or Reddit replies..."
                    className="liquid-glass-card mt-3 w-full rounded-[20px] px-4 py-3 text-xs text-[#17171C] placeholder:text-[#8E8E98] focus:outline-none"
                  />
                )}

                <div className="liquid-glass-pill mt-3 w-full rounded-full px-5 py-2.5">
                  <input
                    type="text"
                    value={styleRule}
                    onChange={(e) => setStyleRule(e.target.value)}
                    placeholder="Optional rule (e.g. Never use emojis)"
                    className="w-full bg-transparent text-center text-xs text-[#17171C] placeholder:text-[#8E8E98] focus:outline-none"
                  />
                </div>

                <div className="mt-7 flex items-center gap-3">
                  <motion.button
                    whileTap={{ scale: 0.96 }}
                    type="button"
                    onClick={() => setStep(3)}
                    className="liquid-glass-pill inline-flex cursor-pointer items-center gap-1.5 rounded-full px-5 py-3 text-xs font-medium text-[#5A5A66] hover:text-[#17171C]"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    <span>Back</span>
                  </motion.button>
                  <motion.button
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.96 }}
                    type="submit"
                    className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#17171C] px-7 py-3 text-sm font-medium text-white shadow-lg shadow-black/15 hover:bg-black"
                  >
                    <span>Enter Dashboard</span>
                    <Check className="h-4 w-4" />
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
