import { useState, type ChangeEvent, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  FileText,
  Globe,
  MessageSquare,
  Rocket,
  ShieldCheck,
  Sparkles,
  Upload,
} from 'lucide-react';
import { BorderBeam } from '../BorderBeam';

export type OnboardingGoal = 'waitlist' | 'downloads' | 'custom';
export type OnboardingPlatform = 'reddit' | 'x' | 'linkedin';
export type OnboardingTone = 'casual' | 'builder' | 'warm';

export interface OnboardingData {
  productName: string;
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

const TONE_OPTIONS: { id: OnboardingTone; title: string; sample: string }[] = [
  {
    id: 'casual',
    title: 'Casual & Direct',
    sample: '"automod flags links fast. answer cleanly first, drop link only if asked."',
  },
  {
    id: 'builder',
    title: 'Builder-to-Builder',
    sample: '"We hit the same pacing limit — 90m gaps fixed drops without touching OAuth."',
  },
  {
    id: 'warm',
    title: 'Warm & Concise',
    sample: '"Totally normal early on! Happy to share the checklist we used if helpful."',
  },
];

export function OnboardingWizard({
  userName,
  initialData,
  onComplete,
}: OnboardingWizardProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1);

  // Step 1: Product
  const [productName, setProductName] = useState(initialData?.productName || '');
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

  return (
    <section className="relative z-10 flex min-h-screen items-center justify-center px-4 pt-24 pb-16 sm:px-6">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="liquid-glass-card relative w-full max-w-[600px] overflow-hidden rounded-[32px] p-6 sm:p-9"
      >
        <BorderBeam duration={8} colorFrom="#7B5CF0" colorTo="#C4B0FA" />

        {/* Progress Header */}
        <div className="mb-6">
          <div className="flex items-center justify-between gap-3">
            <span className="liquid-glass-pill inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-mono text-[11px] font-medium text-[#7B5CF0]">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Setup · Step {step} of 3</span>
            </span>

            <span className="font-mono text-[11px] text-[#6B6B78]">
              {step === 1 ? 'Product' : step === 2 ? 'Goal & Channels' : 'How You Talk'}
            </span>
          </div>

          <div className="mt-3.5 h-1 w-full overflow-hidden rounded-full bg-black/[0.06]">
            <motion.div
              className="h-full rounded-full bg-[#7B5CF0]"
              initial={false}
              animate={{ width: `${(step / 3) * 100}%` }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            />
          </div>
        </div>

        <form onSubmit={handleNext}>
          <AnimatePresence mode="wait">
            <motion.div
              key={step}
              initial={{ opacity: 0, x: 12 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -12 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            >
              {step === 1 && (
                <div className="space-y-4">
                  <div>
                    <h1 className="text-[28px] leading-tight font-medium tracking-tight text-[#17171C] sm:text-[32px]">
                      Tell us about your{' '}
                      <span className="font-serif font-normal text-[#7B5CF0] italic">
                        product,
                      </span>{' '}
                      {firstName}.
                    </h1>
                    <p className="mt-1 text-xs text-[#5A5A66]">
                      Norva uses this to find relevant questions without fabricating claims.
                    </p>
                  </div>

                  <div className="grid gap-3.5 sm:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block text-xs font-medium text-[#5A5A66]">
                        Product Name *
                      </label>
                      <div className="flex items-center gap-2 rounded-xl border border-[#E8E6E1] bg-white/90 px-3.5 py-2.5 focus-within:border-[#7B5CF0]">
                        <Rocket className="h-4 w-4 shrink-0 text-[#6B6B78]" />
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
                      <div className="flex items-center gap-2 rounded-xl border border-[#E8E6E1] bg-white/90 px-3.5 py-2.5 focus-within:border-[#7B5CF0]">
                        <Globe className="h-4 w-4 shrink-0 text-[#6B6B78]" />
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
                      className="w-full rounded-xl border border-[#E8E6E1] bg-white/90 px-3.5 py-2.5 text-sm text-[#17171C] placeholder:text-[#8E8E98] focus:border-[#7B5CF0] focus:outline-none"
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
                      className="w-full rounded-xl border border-[#E8E6E1] bg-white/90 px-3.5 py-2.5 text-sm text-[#17171C] placeholder:text-[#8E8E98] focus:border-[#7B5CF0] focus:outline-none"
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
                        goal &amp; channels.
                      </span>
                    </h1>
                  </div>

                  <div>
                    <label className="mb-2 block text-xs font-medium text-[#5A5A66]">
                      Campaign Objective
                    </label>
                    <div className="grid gap-2 sm:grid-cols-3">
                      {(
                        [
                          { id: 'waitlist', label: 'Waitlist Signups', sub: 'Count signups' },
                          { id: 'downloads', label: 'App Downloads', sub: 'Count .dmg / .exe' },
                          { id: 'custom', label: 'Custom Goal', sub: 'Demo / Discord' },
                        ] as const
                      ).map((g) => (
                        <button
                          key={g.id}
                          type="button"
                          onClick={() => setGoal(g.id)}
                          className={`cursor-pointer rounded-2xl border p-3 text-left transition-all ${
                            goal === g.id
                              ? 'border-[#7B5CF0] bg-[#7B5CF0]/8'
                              : 'border-[#E8E6E1] bg-white/80 hover:bg-white'
                          }`}
                        >
                          <div className="flex items-center justify-between text-xs font-semibold text-[#17171C]">
                            <span>{g.label}</span>
                            {goal === g.id && <Check className="h-3.5 w-3.5 text-[#7B5CF0]" />}
                          </div>
                          <div className="mt-0.5 text-[11px] text-[#5A5A66]">{g.sub}</div>
                        </button>
                      ))}
                    </div>

                    {goal === 'custom' && (
                      <input
                        type="text"
                        value={customGoal}
                        onChange={(e) => setCustomGoal(e.target.value)}
                        placeholder="Specify your goal (e.g. Book 15m Calendly demo)"
                        className="mt-2.5 w-full rounded-xl border border-[#7B5CF0]/50 bg-white px-3.5 py-2 text-xs text-[#17171C] focus:border-[#7B5CF0] focus:outline-none"
                      />
                    )}
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-[#5A5A66]">
                      Destination Link (Waitlist / Download / Custom)
                    </label>
                    <input
                      type="text"
                      value={destinationUrl}
                      onChange={(e) => setDestinationUrl(e.target.value)}
                      placeholder={productUrl || 'https://yourproduct.com/waitlist'}
                      className="w-full rounded-xl border border-[#E8E6E1] bg-white/90 px-3.5 py-2.5 text-sm text-[#17171C] placeholder:text-[#8E8E98] focus:border-[#7B5CF0] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-xs font-medium text-[#5A5A66]">
                      Platforms
                    </label>
                    <div className="grid gap-2 sm:grid-cols-3">
                      {(
                        [
                          { id: 'reddit', name: 'Reddit', note: 'OAuth · 1-Click' },
                          { id: 'x', name: 'X', note: 'Assisted Open' },
                          { id: 'linkedin', name: 'LinkedIn', note: 'Assisted Open' },
                        ] as const
                      ).map((p) => {
                        const active = platforms.includes(p.id);
                        return (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => togglePlatform(p.id)}
                            className={`cursor-pointer rounded-2xl border p-3 text-left transition-all ${
                              active
                                ? 'border-[#17171C] bg-[#17171C] text-white'
                                : 'border-[#E8E6E1] bg-white/80 text-[#17171C]'
                            }`}
                          >
                            <div className="flex items-center justify-between text-xs font-semibold">
                              <span>{p.name}</span>
                              {active && <Check className="h-3.5 w-3.5 text-[#C4B0FA]" />}
                            </div>
                            <div
                              className={`mt-0.5 text-[10.5px] ${
                                active ? 'text-white/70' : 'text-[#6B6B78]'
                              }`}
                            >
                              {p.note}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-1.5">
                      {([3, 7, 14, 30] as const).map((d) => (
                        <button
                          key={d}
                          type="button"
                          onClick={() => setDurationDays(d)}
                          className={`cursor-pointer rounded-full px-3 py-1 font-mono text-xs font-medium transition-all ${
                            durationDays === d
                              ? 'bg-[#7B5CF0] text-white'
                              : 'border border-[#E8E6E1] bg-white text-[#5A5A66]'
                          }`}
                        >
                          {d}d
                        </button>
                      ))}
                    </div>

                    <div className="inline-flex items-center gap-1 rounded-full bg-black/[0.04] p-0.5 text-[11px]">
                      <button
                        type="button"
                        onClick={() => setPacing('conservative')}
                        className={`cursor-pointer rounded-full px-3 py-1 font-medium ${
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
                        className={`cursor-pointer rounded-full px-3 py-1 font-medium ${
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
                    <p className="mt-1 text-xs text-[#5A5A66]">
                      Pick a starter tone now, and refine it anytime with real posts or feedback.
                    </p>
                  </div>

                  <div className="space-y-2">
                    {TONE_OPTIONS.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setTone(t.id)}
                        className={`w-full cursor-pointer rounded-2xl border p-3.5 text-left transition-all ${
                          tone === t.id
                            ? 'border-[#7B5CF0] bg-[#7B5CF0]/8'
                            : 'border-[#E8E6E1] bg-white/80 hover:bg-white'
                        }`}
                      >
                        <div className="flex items-center justify-between text-xs font-semibold text-[#17171C]">
                          <span>{t.title}</span>
                          {tone === t.id && <Check className="h-3.5 w-3.5 text-[#7B5CF0]" />}
                        </div>
                        <div className="mt-1 text-[11.5px] text-[#5A5A66]">{t.sample}</div>
                      </button>
                    ))}
                  </div>

                  {/* Optional Real Style Sources */}
                  <div className="liquid-glass-stage space-y-2.5 rounded-2xl p-4">
                    <div className="flex items-center justify-between text-xs font-medium text-[#17171C]">
                      <span>Optional · Learn from your real posts &amp; chats</span>
                      <span className="font-mono text-[10px] text-[#6B6B78]">Skip-able</span>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => setRedditConnected((v) => !v)}
                        className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-all ${
                          redditConnected
                            ? 'border-emerald-600 bg-emerald-500/10 text-emerald-700'
                            : 'border-[#E8E6E1] bg-white text-[#17171C]'
                        }`}
                      >
                        {redditConnected ? (
                          <Check className="h-3 w-3" />
                        ) : (
                          <Globe className="h-3 w-3 text-[#7B5CF0]" />
                        )}
                        <span>{redditConnected ? 'Reddit Synced' : 'Connect Reddit'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setShowPasteBox((v) => !v)}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#E8E6E1] bg-white px-3 py-1.5 text-xs font-medium text-[#17171C]"
                      >
                        <MessageSquare className="h-3 w-3 text-[#7B5CF0]" />
                        <span>Paste X / LinkedIn posts</span>
                      </button>

                      <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#E8E6E1] bg-white px-3 py-1.5 text-xs font-medium text-[#17171C]">
                        <Upload className="h-3 w-3 text-[#7B5CF0]" />
                        <span>
                          {uploadedFileName ? uploadedFileName : 'Upload .txt / tweets.js'}
                        </span>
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
                        placeholder="Paste 2–3 of your real X, LinkedIn, or Reddit replies..."
                        className="w-full rounded-xl border border-[#E8E6E1] bg-white px-3 py-2 text-xs text-[#17171C] placeholder:text-[#8E8E98] focus:border-[#7B5CF0] focus:outline-none"
                      />
                    )}
                  </div>

                  {/* Continuous Learning Rule */}
                  <div>
                    <label className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-[#5A5A66]">
                      <FileText className="h-3.5 w-3.5 text-[#7B5CF0]" />
                      <span>Any Do / Don&apos;t rule? (Optional)</span>
                    </label>
                    <input
                      type="text"
                      value={styleRule}
                      onChange={(e) => setStyleRule(e.target.value)}
                      placeholder="e.g. Never use emojis or exclamation marks; keep under 2 lines"
                      className="w-full rounded-xl border border-[#E8E6E1] bg-white/90 px-3.5 py-2 text-xs text-[#17171C] placeholder:text-[#8E8E98] focus:border-[#7B5CF0] focus:outline-none"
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
              <button
                type="button"
                onClick={() => setStep((s) => (s === 3 ? 2 : 1))}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#E8E6E1] bg-white px-4 py-2.5 text-xs font-medium text-[#5A5A66] hover:text-[#17171C]"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Back</span>
              </button>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-[11.5px] text-[#6B6B78]">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                Takes &lt;60 seconds
              </span>
            )}

            <button
              type="submit"
              className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#17171C] px-6 py-2.5 text-xs font-medium text-white shadow-md shadow-black/10 transition-all hover:bg-black"
            >
              <span>{step === 3 ? 'Enter Dashboard' : 'Continue'}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </form>
      </motion.div>
    </section>
  );
}
