import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { User as SupabaseUser } from '@supabase/supabase-js';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Edit3,
  Loader2,
  LogOut,
  Mail,
  RotateCcw,
  Sparkles,
  Upload,
  User,
  X,
} from 'lucide-react';
import { BorderBeam } from '../components/BorderBeam';
import { supabase } from '../lib/supabase';

interface ProfileRow {
  id: string;
  full_name: string | null;
  email: string | null;
  auth_provider: string | null;
  onboarding_completed: boolean;
  created_at: string;
}

type GoalType = 'waitlist' | 'downloads' | 'custom';
type PlatformId = 'reddit' | 'x' | 'linkedin';
type TonePresetId = 'casual' | 'builder' | 'warm';

interface ThreadCard {
  id: string;
  community: string;
  match: number;
  question: string;
  drafts: Record<TonePresetId, string>;
}

const THREADS: ThreadCard[] = [
  {
    id: 't-1',
    community: 'r/SaaS',
    match: 96,
    question: 'How are you getting your first 50 beta users without sounding spammy?',
    drafts: {
      casual:
        "automod flags direct links fast. answer the thread cleanly first, then share what you're building only if they ask.",
      builder:
        'Filter for intent-heavy Q&A threads, give a concrete answer first, and share your link only on follow-up.',
      warm:
        'Genuinely answering 3–4 founder questions a day works far better than dropping links—happy to share our setup!',
    },
  },
  {
    id: 't-2',
    community: 'X · Build in Public',
    match: 93,
    question: 'Need a cleaner workflow than 15 open tabs to find early users.',
    drafts: {
      casual:
        'keyword search misses half the good threads. matching the pain point + replying in a 90m rhythm saves hours.',
      builder:
        'Semantic intent matching paired with a calm 90m pacing window eliminates manual tab-hopping.',
      warm:
        'Tracking the problem instead of exact keywords saves hours every week without feeling automated.',
    },
  },
  {
    id: 't-3',
    community: 'LinkedIn',
    match: 89,
    question: 'How do you know which social replies actually drive signups?',
    drafts: {
      casual:
        'we route each reply through a clean /r/ tracking link so we can see which threads convert.',
      builder:
        'Use a bot-filtered /r/ redirect per thread + a conversion webhook to attribute every signup or download.',
      warm:
        'Using lightweight /r/ tracking links showed us which 3 conversations drove 80% of our waitlist.',
    },
  },
];

export function AppDashboardPage({ onRequireLogin }: { onRequireLogin: () => void }) {
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<SupabaseUser | null>(null);
  const [profile, setProfile] = useState<ProfileRow | null>(null);

  // Name onboarding / edit
  const [nameInput, setNameInput] = useState('');
  const [savingName, setSavingName] = useState(false);
  const [editingName, setEditingName] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Minimal interactive state
  const [productName, setProductName] = useState('Norva');
  const [productUrl, setProductUrl] = useState('meetnorva.com');
  const [goal, setGoal] = useState<GoalType>('waitlist');
  const [customGoal, setCustomGoal] = useState('Calendly Demo');
  const [platforms, setPlatforms] = useState<Record<PlatformId, boolean>>({
    reddit: true,
    x: true,
    linkedin: false,
  });
  const [days, setDays] = useState<7 | 14 | 30>(14);
  const [tone, setTone] = useState<TonePresetId>('casual');

  // Thread stack
  const [threads, setThreads] = useState<ThreadCard[]>(THREADS);
  const [queuedCount, setQueuedCount] = useState(0);
  const [editingDraft, setEditingDraft] = useState(false);
  const [customDrafts, setCustomDrafts] = useState<Record<string, string>>({});

  const loadSessionAndProfile = useCallback(async () => {
    if (!supabase) {
      setLoading(false);
      return;
    }

    const { data: sessionData } = await supabase.auth.getSession();
    const currentUser = sessionData.session?.user ?? null;

    if (!currentUser) {
      onRequireLogin();
      return;
    }

    setUser(currentUser);

    const { data: prof } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', currentUser.id)
      .maybeSingle();

    const fallbackName =
      prof?.full_name ||
      currentUser.user_metadata?.full_name ||
      currentUser.user_metadata?.name ||
      '';

    setNameInput(fallbackName);
    setProfile(prof ?? null);
    setLoading(false);
  }, [onRequireLogin]);

  useEffect(() => {
    loadSessionAndProfile();
  }, [loadSessionAndProfile]);

  const handleSaveName = async (e: FormEvent) => {
    e.preventDefault();
    if (!supabase || !user || savingName) return;

    const trimmed = nameInput.trim();
    if (!trimmed) {
      setErrorMsg('Please enter your name.');
      return;
    }

    setSavingName(true);
    setErrorMsg('');

    const provider = String(user.app_metadata?.provider || 'email');
    const { data, error } = await supabase
      .from('profiles')
      .upsert({
        id: user.id,
        full_name: trimmed,
        email: user.email || null,
        auth_provider: provider,
        onboarding_completed: true,
        updated_at: new Date().toISOString(),
      })
      .select()
      .single();

    setSavingName(false);

    if (error) {
      setErrorMsg(error.message);
      return;
    }

    setProfile(data);
    setEditingName(false);
  };

  const handleSignOut = async () => {
    if (supabase) await supabase.auth.signOut();
    onRequireLogin();
  };

  const handleQueue = (id: string) => {
    setQueuedCount((n) => n + 1);
    setThreads((prev) => prev.filter((t) => t.id !== id));
    setEditingDraft(false);
  };

  const handleSkip = (id: string) => {
    setThreads((prev) => prev.filter((t) => t.id !== id));
    setEditingDraft(false);
  };

  if (loading) {
    return (
      <section className="relative z-10 flex min-h-[75vh] items-center justify-center px-5 pt-24">
        <div className="liquid-glass-pill inline-flex items-center gap-2.5 rounded-full px-5 py-2.5 text-sm font-medium text-[#5A5A66]">
          <Loader2 className="h-4 w-4 animate-spin text-[#7B5CF0]" />
          <span>Loading...</span>
        </div>
      </section>
    );
  }

  if (!user) return null;

  const needsNamePrompt = !profile || !profile.onboarding_completed || !profile.full_name;
  const providerLabel = String(
    profile?.auth_provider || user.app_metadata?.provider || 'email',
  ).toUpperCase();

  // FIRST-TIME NAME GATE
  if (needsNamePrompt) {
    return (
      <section className="relative z-10 flex min-h-[82vh] items-center justify-center px-5 pt-24 pb-16">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="liquid-glass-card relative w-full max-w-[440px] overflow-hidden rounded-[32px] p-7 text-center sm:p-9"
        >
          <BorderBeam duration={6} colorFrom="#7B5CF0" colorTo="#C4B0FA" />

          <div className="liquid-glass-pill mb-4 inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-mono text-[11px] font-medium text-[#7B5CF0]">
            <Sparkles className="h-3.5 w-3.5" />
            <span>One quick step</span>
          </div>

          <h1 className="text-[28px] leading-tight font-medium tracking-tight text-[#17171C]">
            What&apos;s your{' '}
            <span className="font-serif font-normal text-[#7B5CF0] italic">name?</span>
          </h1>
          <p className="mt-2 text-[14px] text-[#5A5A66]">{user.email}</p>

          <form onSubmit={handleSaveName} className="mt-6 space-y-4 text-left">
            <div className="flex items-center gap-2 rounded-xl border border-[#E8E6E1] bg-white/90 px-3.5 py-2.5 focus-within:border-[#7B5CF0]">
              <User className="h-4 w-4 shrink-0 text-[#6B6B78]" />
              <input
                type="text"
                required
                autoFocus
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                placeholder="Your name"
                className="w-full bg-transparent text-sm text-[#17171C] placeholder:text-[#6B6B78] focus:outline-none"
              />
            </div>

            {errorMsg && (
              <p className="rounded-xl bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-700">
                {errorMsg}
              </p>
            )}

            <button
              type="submit"
              disabled={savingName}
              className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#17171C] px-5 py-3 text-sm font-medium text-white transition-all hover:bg-black disabled:opacity-60"
            >
              <span>{savingName ? 'Saving...' : 'Continue'}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        </motion.div>
      </section>
    );
  }

  const firstName = (profile.full_name || 'Founder').split(' ')[0];
  const top = threads[0];
  const draftText = top ? (customDrafts[top.id] ?? top.drafts[tone]) : '';

  return (
    <section className="relative z-10 pt-28 pb-20 md:pt-32">
      <div className="mx-auto max-w-[1180px] px-5 sm:px-6 md:px-10">
        {/* Clean Minimal Header */}
        <div className="mb-10 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <div className="liquid-glass-pill mb-3 inline-flex items-center gap-2 rounded-full px-3 py-1 text-[12px] font-medium text-[#5A5A66]">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
              <span>90m calm pacing</span>
            </div>
            <h1 className="text-[36px] leading-[1.06] font-medium tracking-tight text-[#17171C] sm:text-[46px]">
              Welcome,{' '}
              <span className="font-serif font-normal text-[#7B5CF0] italic">{firstName}.</span>
            </h1>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="liquid-glass-pill inline-flex items-center gap-2 rounded-full py-1.5 pr-3.5 pl-2 text-xs font-medium text-[#17171C]">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#7B5CF0] text-[11px] font-semibold text-white">
                {firstName.charAt(0).toUpperCase()}
              </span>
              <span>{profile.full_name}</span>
            </div>
            <button
              type="button"
              onClick={handleSignOut}
              aria-label="Sign out"
              className="liquid-glass-pill inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-[#5A5A66] transition-colors hover:text-[#17171C]"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Main 2-Card Minimal Bento */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* LEFT 4 COLS: Product & Goal */}
          <div className="liquid-glass-card flex flex-col justify-between rounded-[28px] p-6 lg:col-span-4">
            <div className="space-y-5">
              <div className="flex items-center justify-between gap-2">
                <input
                  type="text"
                  value={productName}
                  onChange={(e) => setProductName(e.target.value)}
                  className="w-28 bg-transparent text-[22px] font-medium tracking-tight text-[#17171C] focus:outline-none"
                />
                <input
                  type="text"
                  value={productUrl}
                  onChange={(e) => setProductUrl(e.target.value)}
                  className="w-32 text-right font-mono text-xs text-[#6B6B78] bg-transparent focus:text-[#17171C] focus:outline-none"
                />
              </div>

              {/* Goal Segmented Pill */}
              <div className="grid grid-cols-3 gap-1 rounded-2xl bg-black/[0.04] p-1">
                {(
                  [
                    { id: 'waitlist', label: 'Waitlist' },
                    { id: 'downloads', label: 'Downloads' },
                    { id: 'custom', label: 'Custom' },
                  ] as const
                ).map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => setGoal(g.id)}
                    className={`cursor-pointer rounded-xl py-1.5 text-xs font-medium transition-all ${
                      goal === g.id
                        ? 'bg-white text-[#17171C] shadow-xs'
                        : 'text-[#5A5A66] hover:text-[#17171C]'
                    }`}
                  >
                    {g.label}
                  </button>
                ))}
              </div>

              {goal === 'custom' && (
                <input
                  type="text"
                  value={customGoal}
                  onChange={(e) => setCustomGoal(e.target.value)}
                  className="w-full rounded-xl border border-[#E8E6E1] bg-white/80 px-3 py-2 text-xs text-[#17171C] focus:border-[#7B5CF0] focus:outline-none"
                />
              )}

              {/* Platforms + Duration Pills */}
              <div className="flex flex-wrap items-center gap-1.5">
                {(['reddit', 'x', 'linkedin'] as PlatformId[]).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPlatforms((prev) => ({ ...prev, [p]: !prev[p] }))}
                    className={`cursor-pointer rounded-full px-3 py-1 text-xs font-medium capitalize transition-all ${
                      platforms[p]
                        ? 'bg-[#17171C] text-white'
                        : 'border border-[#E8E6E1] bg-white/70 text-[#5A5A66]'
                    }`}
                  >
                    {p === 'x' ? 'X' : p}
                  </button>
                ))}

                <button
                  type="button"
                  onClick={() => setDays((d) => (d === 7 ? 14 : d === 14 ? 30 : 7))}
                  className="cursor-pointer rounded-full bg-[#7B5CF0]/12 px-3 py-1 font-mono text-xs font-medium text-[#7B5CF0]"
                >
                  {days}d
                </button>
              </div>
            </div>

            {/* Quiet Serif Outcome */}
            <div className="mt-8 flex items-baseline justify-between border-t border-[#E8E6E1] pt-4">
              <div>
                <span className="font-serif text-[38px] leading-none text-[#17171C]">
                  {goal === 'downloads' ? 14 : goal === 'custom' ? 9 : 27}
                </span>
                <span className="ml-2 text-xs text-[#5A5A66]">
                  {goal === 'downloads'
                    ? 'downloads'
                    : goal === 'custom'
                      ? 'conversions'
                      : 'signups'}
                </span>
              </div>
              <span className="font-mono text-[11px] text-emerald-700">
                {18 + queuedCount} sent
              </span>
            </div>
          </div>

          {/* RIGHT 8 COLS: Focused Reply Card */}
          <div className="lg:col-span-8">
            {top ? (
              <AnimatePresence mode="wait">
                <motion.div
                  key={top.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                  className="liquid-glass-card relative flex h-full flex-col justify-between overflow-hidden rounded-[28px] p-6 sm:p-7"
                >
                  <BorderBeam duration={8} colorFrom="#7B5CF0" colorTo="#C4B0FA" />

                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-full bg-[#7B5CF0]/12 px-3 py-0.5 font-mono text-[11px] font-semibold text-[#7B5CF0]">
                        {top.community}
                      </span>
                      <span className="font-mono text-[11px] text-emerald-700">
                        {top.match}% match
                      </span>
                    </div>

                    <h2 className="mt-4 text-[21px] leading-snug font-medium tracking-tight text-[#17171C] sm:text-[23px]">
                      &ldquo;{top.question}&rdquo;
                    </h2>

                    {/* Reply Stage */}
                    <div className="liquid-glass-stage mt-5 rounded-2xl p-4">
                      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5A5A66]">
                          <Sparkles className="h-3.5 w-3.5 text-[#7B5CF0]" />
                          Your reply
                        </span>

                        <div className="flex items-center gap-1 rounded-full bg-white/80 p-0.5">
                          {(['casual', 'builder', 'warm'] as TonePresetId[]).map((t) => (
                            <button
                              key={t}
                              type="button"
                              onClick={() => {
                                setTone(t);
                                setEditingDraft(false);
                              }}
                              className={`cursor-pointer rounded-full px-2.5 py-0.5 text-[11px] font-medium capitalize transition-all ${
                                tone === t
                                  ? 'bg-[#17171C] text-white'
                                  : 'text-[#5A5A66] hover:text-[#17171C]'
                              }`}
                            >
                              {t}
                            </button>
                          ))}
                        </div>
                      </div>

                      {editingDraft ? (
                        <textarea
                          rows={3}
                          autoFocus
                          value={draftText}
                          onChange={(e) =>
                            setCustomDrafts((prev) => ({ ...prev, [top.id]: e.target.value }))
                          }
                          className="w-full rounded-xl border border-[#7B5CF0] bg-white p-3 text-[13.5px] leading-relaxed text-[#17171C] focus:outline-none"
                        />
                      ) : (
                        <p className="text-[14px] leading-relaxed text-[#17171C]">{draftText}</p>
                      )}
                    </div>
                  </div>

                  <div className="mt-6 flex flex-wrap items-center justify-between gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => setEditingDraft((v) => !v)}
                      className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-[#5A5A66] hover:text-[#7B5CF0]"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      <span>{editingDraft ? 'Done' : 'Edit'}</span>
                    </button>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleSkip(top.id)}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#E8E6E1] bg-white px-4 py-2 text-xs font-medium text-[#5A5A66] hover:text-[#17171C]"
                      >
                        <X className="h-3.5 w-3.5" />
                        <span>Skip</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleQueue(top.id)}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#17171C] px-5 py-2 text-xs font-medium text-white transition-all hover:bg-black"
                      >
                        <Check className="h-3.5 w-3.5" />
                        <span>Queue Reply</span>
                      </button>
                    </div>
                  </div>
                </motion.div>
              </AnimatePresence>
            ) : (
              <div className="liquid-glass-card flex h-full flex-col items-center justify-center rounded-[28px] p-10 text-center">
                <CheckCircle2 className="h-8 w-8 text-emerald-600" />
                <h2 className="mt-3 text-[22px] font-medium text-[#17171C]">
                  {queuedCount} replies queued
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    setThreads(THREADS);
                    setQueuedCount(0);
                  }}
                  className="liquid-glass-pill mt-4 inline-flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-2 text-xs font-medium text-[#17171C]"
                >
                  <RotateCcw className="h-3.5 w-3.5 text-[#7B5CF0]" />
                  <span>Replay</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Quiet Bottom Strip: Style Import + Account */}
        <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2">
          <div className="liquid-glass-card flex flex-wrap items-center justify-between gap-3 rounded-[24px] px-6 py-4">
            <span className="text-xs font-medium text-[#17171C]">Train on your messages</span>
            <div className="flex flex-wrap items-center gap-2">
              {['WhatsApp .txt', 'X tweets.js', 'Reddit'].map((s) => (
                <span
                  key={s}
                  className="liquid-glass-pill inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11.5px] font-medium text-[#5A5A66]"
                >
                  <Upload className="h-3 w-3 text-[#7B5CF0]" />
                  {s}
                </span>
              ))}
            </div>
          </div>

          <div className="liquid-glass-card flex flex-wrap items-center justify-between gap-3 rounded-[24px] px-6 py-4">
            {editingName ? (
              <form onSubmit={handleSaveName} className="flex w-full items-center gap-2">
                <input
                  type="text"
                  required
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  className="min-w-0 flex-1 rounded-xl border border-[#7B5CF0] bg-white px-3 py-1.5 text-xs text-[#17171C] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={savingName}
                  className="cursor-pointer rounded-full bg-[#17171C] px-3.5 py-1.5 text-xs font-medium text-white"
                >
                  {savingName ? '...' : 'Save'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setNameInput(profile.full_name || '');
                    setEditingName(false);
                  }}
                  className="cursor-pointer text-xs text-[#5A5A66]"
                >
                  Cancel
                </button>
              </form>
            ) : (
              <>
                <span className="inline-flex items-center gap-2 text-xs text-[#5A5A66]">
                  <Mail className="h-3.5 w-3.5 text-[#7B5CF0]" />
                  <strong className="font-medium text-[#17171C]">
                    {profile.email || user.email}
                  </strong>
                  <span className="rounded-full bg-[#7B5CF0]/12 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#7B5CF0]">
                    {providerLabel}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => setEditingName(true)}
                  className="inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-[#7B5CF0] hover:underline"
                >
                  <Edit3 className="h-3 w-3" />
                  <span>Edit name</span>
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
