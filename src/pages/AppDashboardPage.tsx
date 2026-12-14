import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { User as SupabaseUser } from '@supabase/supabase-js';
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  CheckCircle2,
  CornerDownRight,
  Edit3,
  FileText,
  Globe,
  Layers,
  Loader2,
  LogOut,
  Mail,
  MessageSquare,
  RotateCcw,
  ShieldCheck,
  Sliders,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import { BorderBeam } from '../components/BorderBeam';
import { AnimatedTabs, type AnimatedTabItem } from '../components/ui/animated-tabs';
import { SpotlightCard } from '../components/ui/spotlight-card';
import { supabase } from '../lib/supabase';

interface ProfileRow {
  id: string;
  full_name: string | null;
  email: string | null;
  auth_provider: string | null;
  onboarding_completed: boolean;
  created_at: string;
}

type DockView = 'stage' | 'campaign' | 'style' | 'account';
type GoalType = 'waitlist' | 'downloads' | 'custom';
type PlatformId = 'reddit' | 'x' | 'linkedin';
type TonePresetId = 'casual' | 'builder' | 'warm';

interface ConversationCard {
  id: string;
  platform: PlatformId;
  community: string;
  author: string;
  timeAgo: string;
  question: string;
  context: string;
  matchScore: number;
  mode: 'Auto / 1-Click' | 'Assisted Open';
  drafts: Record<TonePresetId, string>;
  followUpUser?: string;
  followUpReply?: string;
}

const CONVERSATIONS: ConversationCard[] = [
  {
    id: 'c-1',
    platform: 'reddit',
    community: 'r/SaaS',
    author: 'u/indie_maker_24',
    timeAgo: '18m ago',
    question: 'How are you getting your first 50 beta users without sounding spammy?',
    context:
      'Tried cold DMs and got ignored. Posting my landing page link directly in subreddits just gets removed by automod.',
    matchScore: 96,
    mode: 'Auto / 1-Click',
    drafts: {
      casual:
        "automod flags direct promo links almost instantly. what worked for us was replying to threads where people ask how to solve the exact pain, answering cleanly first, and only mentioning what we're building if they ask.",
      builder:
        'Direct links trigger automod filters immediately. Filtering for intent-heavy Q&A threads, giving a concrete answer first, and waiting for a follow-up before sharing a link keeps engagement organic and unflagged.',
      warm:
        'Totally feel this — direct links get caught by automod right away. What helped us most was genuinely answering 3–4 questions a day where founders hit that exact problem, and only sharing our tool if they asked for a link.',
    },
    followUpUser: '"makes sense — are you using something to find those threads automatically?"',
    followUpReply:
      'yeah, we built Norva for exactly that — it surfaces relevant threads and drafts replies in your own writing style. happy to send the beta link if you want to try.',
  },
  {
    id: 'c-2',
    platform: 'x',
    community: 'X · Build in Public',
    author: '@dev_kiran',
    timeAgo: '41m ago',
    question: 'Spent 2 hours scrolling Reddit & X trying to find people who need an invoice tool.',
    context: 'There has to be a cleaner workflow than 15 open tabs and manual keyword searches.',
    matchScore: 93,
    mode: 'Assisted Open',
    drafts: {
      casual:
        'keyword search alone misses half the good threads because people describe the pain differently. tracking intent phrases + replying naturally without dropping a link in reply #1 saves hours.',
      builder:
        'Pure keyword matching misses ~50% of intent because founders phrase problems differently. Pairing semantic thread matching with a calm 90m reply cadence cuts the manual tab-hopping completely.',
      warm:
        'Manual tab-hopping gets exhausting fast! Tracking the underlying pain point instead of exact keywords — and leading with a helpful answer — saves hours every week.',
    },
  },
  {
    id: 'c-3',
    platform: 'linkedin',
    community: 'LinkedIn · Founders',
    author: 'Maya Lin · Seed Founder',
    timeAgo: '1h ago',
    question: 'Looking for a lightweight workflow to track which comments actually drive signups.',
    context: 'We get signups from social replies, but have no idea which conversations converted.',
    matchScore: 89,
    mode: 'Assisted Open',
    drafts: {
      casual:
        'we hit the exact same blind spot early on. routing each reply through a clean /r/ tracking ref showed us which 3 threads drove 80% of our waitlist signups.',
      builder:
        'Routing each conversation through a lightweight /r/<ref> redirect with bot filtering + a conversion webhook tells you the exact thread and platform behind every signup or .dmg download.',
      warm:
        'We ran into the exact same blind spot during our first cohort. Turning each thread into a lightweight /r/ tracking link cut out all the guesswork — happy to share how we set it up!',
    },
  },
];

const TONE_LABELS: Record<TonePresetId, { label: string; vibe: string }> = {
  casual: { label: 'Casual', vibe: 'lowercase, direct, zero-fluff' },
  builder: { label: 'Builder', vibe: 'concrete, technical, peer-level' },
  warm: { label: 'Warm', vibe: 'empathetic, concise, B2B-friendly' },
};

export function AppDashboardPage({ onRequireLogin }: { onRequireLogin: () => void }) {
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<SupabaseUser | null>(null);
  const [profile, setProfile] = useState<ProfileRow | null>(null);

  // First-time / edit name state
  const [nameInput, setNameInput] = useState('');
  const [savingName, setSavingName] = useState(false);
  const [editingName, setEditingName] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Spatial Dashboard State
  const [view, setView] = useState<DockView>('stage');
  const [tone, setTone] = useState<TonePresetId>('casual');
  const [goal, setGoal] = useState<GoalType>('waitlist');
  const [customGoal, setCustomGoal] = useState('Book 15-min demo via Calendly');
  const [productName, setProductName] = useState('Norva');
  const [productUrl, setProductUrl] = useState('meetnorva.com');
  const [platforms, setPlatforms] = useState<Record<PlatformId, boolean>>({
    reddit: true,
    x: true,
    linkedin: false,
  });
  const [durationDays, setDurationDays] = useState<3 | 7 | 14 | 30>(14);

  // Card Stack State
  const [cards, setCards] = useState<ConversationCard[]>(CONVERSATIONS);
  const [approvedIds, setApprovedIds] = useState<string[]>([]);
  const [customDrafts, setCustomDrafts] = useState<Record<string, string>>({});
  const [editingCardId, setEditingCardId] = useState<string | null>(null);
  const [showFollowUp, setShowFollowUp] = useState(false);
  const [campaignSaved, setCampaignSaved] = useState(false);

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
      setErrorMsg('Please enter your name to continue.');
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

  const handleApproveTop = (id: string) => {
    setApprovedIds((prev) => [...prev, id]);
    setCards((prev) => prev.filter((c) => c.id !== id));
    setEditingCardId(null);
    setShowFollowUp(false);
  };

  const handleSkipTop = (id: string) => {
    setCards((prev) => prev.filter((c) => c.id !== id));
    setEditingCardId(null);
    setShowFollowUp(false);
  };

  const handleResetStack = () => {
    setCards(CONVERSATIONS);
    setApprovedIds([]);
    setEditingCardId(null);
    setShowFollowUp(false);
  };

  if (loading) {
    return (
      <section className="relative z-10 flex min-h-[75vh] items-center justify-center px-5 pt-24">
        <div className="liquid-glass-pill inline-flex items-center gap-2.5 rounded-full px-5 py-2.5 text-sm font-medium text-[#5A5A66]">
          <Loader2 className="h-4 w-4 animate-spin text-[#7B5CF0]" />
          <span>Opening your studio...</span>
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
          className="liquid-glass-card relative w-full max-w-[460px] overflow-hidden rounded-[32px] p-7 text-center sm:p-9"
        >
          <BorderBeam duration={6} colorFrom="#7B5CF0" colorTo="#C4B0FA" />

          <div className="liquid-glass-pill mb-4 inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-mono text-[11px] font-medium text-[#7B5CF0]">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Step 1 · Personalize Your Account</span>
          </div>

          <h1 className="text-[28px] leading-tight font-medium tracking-tight text-[#17171C]">
            What should we{' '}
            <span className="font-serif font-normal text-[#7B5CF0] italic">call you?</span>
          </h1>
          <p className="mt-2 text-[14px] text-[#5A5A66]">
            Signed in as <strong className="text-[#17171C]">{user.email}</strong> via{' '}
            <span className="font-mono text-xs text-[#7B5CF0]">{providerLabel}</span>. Confirm your
            name to enter your studio.
          </p>

          <form onSubmit={handleSaveName} className="mt-6 space-y-4 text-left">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#5A5A66]">Your Name</label>
              <div className="flex items-center gap-2 rounded-xl border border-black/[0.08] bg-white/90 px-3.5 py-2.5 focus-within:border-[#7B5CF0]">
                <User className="h-4 w-4 shrink-0 text-[#8E8E98]" />
                <input
                  type="text"
                  required
                  autoFocus
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  placeholder="Enter your full name"
                  className="w-full bg-transparent text-sm text-[#17171C] placeholder:text-[#8E8E98] focus:outline-none"
                />
              </div>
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
  const topCard = cards[0];
  const activeDraft = topCard
    ? customDrafts[topCard.id] ?? topCard.drafts[tone]
    : '';
  const activePlatforms = (Object.keys(platforms) as PlatformId[]).filter((p) => platforms[p]);

  const dockTabs: AnimatedTabItem<DockView>[] = [
    {
      id: 'stage',
      label: 'Conversations',
      icon: <MessageSquare className="h-3.5 w-3.5" />,
      badge: cards.length,
    },
    { id: 'campaign', label: 'Campaign', icon: <Sliders className="h-3.5 w-3.5" /> },
    { id: 'style', label: 'How You Sound', icon: <Sparkles className="h-3.5 w-3.5" /> },
    { id: 'account', label: 'Account', icon: <User className="h-3.5 w-3.5" /> },
  ];

  return (
    <section className="relative z-10 mx-auto max-w-[1120px] px-4 pt-26 pb-28 sm:px-6">
      {/* Minimal Editorial Header */}
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="mb-1.5 inline-flex items-center gap-2 text-xs text-[#5A5A66]">
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-emerald-700">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
              Calm 90m Pacing
            </span>
            <span className="text-black/20">·</span>
            <span className="font-mono text-[11px] text-[#7B5CF0]">
              {goal === 'waitlist'
                ? '27 waitlist signups'
                : goal === 'downloads'
                  ? '14 app downloads'
                  : '18 replies queued'}
            </span>
          </div>

          <h1 className="text-[30px] leading-tight font-medium tracking-tight text-[#17171C] sm:text-[36px]">
            Ready when you are,{' '}
            <span className="font-serif font-normal text-[#7B5CF0] italic">{firstName}.</span>
          </h1>
        </div>

        {/* Quiet User Pill */}
        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setView('account')}
            className="liquid-glass-pill inline-flex cursor-pointer items-center gap-2 rounded-full py-1.5 pr-3.5 pl-2 text-xs font-medium text-[#17171C] transition-transform hover:scale-[1.02]"
          >
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#7B5CF0] text-[11px] font-semibold text-white">
              {firstName.charAt(0).toUpperCase()}
            </span>
            <span>{profile.full_name}</span>
          </button>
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

      {/* Main Spatial Canvas */}
      <AnimatePresence mode="wait">
        <motion.div
          key={view}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
        >
          {view === 'stage' && (
            <div className="grid items-start gap-7 lg:grid-cols-12">
              {/* LEFT: Interactive Conversation Card Stack (7 cols) */}
              <div className="lg:col-span-7">
                {topCard ? (
                  <div className="relative pb-6">
                    {/* Depth-stacked background cards peeking underneath */}
                    {cards.length > 2 && (
                      <div
                        aria-hidden="true"
                        className="liquid-glass-card pointer-events-none absolute inset-x-6 -bottom-1 h-16 rounded-[28px] opacity-45"
                      />
                    )}
                    {cards.length > 1 && (
                      <div
                        aria-hidden="true"
                        className="liquid-glass-card pointer-events-none absolute inset-x-3 bottom-2 h-16 rounded-[28px] opacity-75"
                      />
                    )}

                    <AnimatePresence mode="wait">
                      <motion.div
                        key={topCard.id}
                        initial={{ opacity: 0, scale: 0.97, y: 12 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, x: 36, scale: 0.96 }}
                        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                      >
                        <SpotlightCard beam beamDuration={9} className="p-6 sm:p-7">
                          {/* Top Meta Strip */}
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span className="rounded-full bg-[#7B5CF0]/12 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#7B5CF0]">
                                {topCard.community}
                              </span>
                              <span className="text-xs text-[#8E8E98]">
                                {topCard.author} · {topCard.timeAgo}
                              </span>
                            </div>
                            <span className="rounded-full bg-emerald-500/10 px-2.5 py-0.5 font-mono text-[10.5px] font-semibold text-emerald-700">
                              {topCard.matchScore}% fit
                            </span>
                          </div>

                          {/* The Question */}
                          <h2 className="mt-4 text-[19px] leading-snug font-medium text-[#17171C]">
                            &ldquo;{topCard.question}&rdquo;
                          </h2>
                          <p className="mt-1.5 text-xs leading-relaxed text-[#5A5A66]">
                            {topCard.context}
                          </p>

                          {/* Reply Composer Area */}
                          <div className="mt-5 rounded-2xl border border-black/[0.06] bg-white/75 p-4">
                            <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-1.5">
                                <Sparkles className="h-3.5 w-3.5 text-[#7B5CF0]" />
                                <span className="text-xs font-semibold text-[#17171C]">
                                  Your Reply
                                </span>
                              </div>

                              {/* Live 1-Click Tone Switcher inside the card */}
                              <div className="flex items-center gap-1 rounded-full bg-black/[0.04] p-0.5">
                                {(['casual', 'builder', 'warm'] as TonePresetId[]).map((t) => (
                                  <button
                                    key={t}
                                    type="button"
                                    onClick={() => {
                                      setTone(t);
                                      setEditingCardId(null);
                                    }}
                                    className={`cursor-pointer rounded-full px-2.5 py-0.5 text-[10.5px] font-medium transition-all ${
                                      tone === t
                                        ? 'bg-white text-[#17171C] shadow-xs'
                                        : 'text-[#5A5A66] hover:text-[#17171C]'
                                    }`}
                                  >
                                    {TONE_LABELS[t].label}
                                  </button>
                                ))}
                              </div>
                            </div>

                            {editingCardId === topCard.id ? (
                              <textarea
                                rows={3}
                                autoFocus
                                value={activeDraft}
                                onChange={(e) =>
                                  setCustomDrafts((prev) => ({
                                    ...prev,
                                    [topCard.id]: e.target.value,
                                  }))
                                }
                                className="w-full rounded-xl border border-[#7B5CF0] bg-white p-3 text-[13px] leading-relaxed text-[#17171C] focus:outline-none"
                              />
                            ) : (
                              <p className="text-[13px] leading-relaxed text-[#17171C]">
                                {activeDraft}
                              </p>
                            )}

                            <div className="mt-3 flex items-center justify-between text-[11px] text-[#8E8E98]">
                              <span className="inline-flex items-center gap-1 text-emerald-700">
                                <ShieldCheck className="h-3.5 w-3.5" />
                                Rules &amp; tone verified
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  setEditingCardId(
                                    editingCardId === topCard.id ? null : topCard.id,
                                  )
                                }
                                className="inline-flex cursor-pointer items-center gap-1 font-medium text-[#7B5CF0] hover:underline"
                              >
                                <Edit3 className="h-3 w-3" />
                                <span>{editingCardId === topCard.id ? 'Done' : 'Tweak'}</span>
                              </button>
                            </div>
                          </div>

                          {/* Optional Follow-Up Simulation */}
                          {topCard.followUpReply && (
                            <div className="mt-3">
                              <button
                                type="button"
                                onClick={() => setShowFollowUp((v) => !v)}
                                className="inline-flex cursor-pointer items-center gap-1.5 text-[11.5px] font-medium text-[#5A5A66] transition-colors hover:text-[#7B5CF0]"
                              >
                                <CornerDownRight className="h-3.5 w-3.5 text-[#7B5CF0]" />
                                <span>
                                  {showFollowUp
                                    ? 'Hide follow-up link drop'
                                    : 'See what happens when they reply'}
                                </span>
                              </button>

                              <AnimatePresence>
                                {showFollowUp && (
                                  <motion.div
                                    initial={{ opacity: 0, height: 0 }}
                                    animate={{ opacity: 1, height: 'auto' }}
                                    exit={{ opacity: 0, height: 0 }}
                                    className="overflow-hidden"
                                  >
                                    <div className="mt-2.5 rounded-2xl border border-[#7B5CF0]/20 bg-[#7B5CF0]/[0.04] p-3.5 text-xs">
                                      <div className="text-[#5A5A66]">{topCard.followUpUser}</div>
                                      <div className="mt-1.5 font-medium text-[#17171C]">
                                        {topCard.followUpReply}
                                      </div>
                                    </div>
                                  </motion.div>
                                )}
                              </AnimatePresence>
                            </div>
                          )}

                          {/* Action Footer */}
                          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-black/[0.06] pt-4">
                            <span className="font-mono text-[11px] text-[#8E8E98]">
                              {cards.length} remaining · {topCard.mode}
                            </span>

                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => handleSkipTop(topCard.id)}
                                className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-black/[0.08] bg-white px-4 py-2 text-xs font-medium text-[#5A5A66] transition-colors hover:text-[#17171C]"
                              >
                                <X className="h-3.5 w-3.5" />
                                <span>Skip</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleApproveTop(topCard.id)}
                                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#17171C] px-5 py-2 text-xs font-medium text-white transition-all hover:scale-[1.02] hover:bg-black"
                              >
                                <Check className="h-3.5 w-3.5" />
                                <span>Queue Reply</span>
                              </button>
                            </div>
                          </div>
                        </SpotlightCard>
                      </motion.div>
                    </AnimatePresence>
                  </div>
                ) : (
                  /* Empty / Inbox Zero State */
                  <SpotlightCard beam className="p-10 text-center">
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/12 text-emerald-700">
                      <CheckCircle2 className="h-6 w-6" />
                    </div>
                    <h2 className="mt-4 text-xl font-medium text-[#17171C]">
                      All caught up — {approvedIds.length} queued calmly.
                    </h2>
                    <p className="mx-auto mt-1.5 max-w-sm text-xs leading-relaxed text-[#5A5A66]">
                      Norva spaces your replies across 90-minute windows so your accounts stay warm
                      and human.
                    </p>
                    <button
                      type="button"
                      onClick={handleResetStack}
                      className="liquid-glass-pill mt-5 inline-flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-2 text-xs font-medium text-[#17171C]"
                    >
                      <RotateCcw className="h-3.5 w-3.5 text-[#7B5CF0]" />
                      <span>Replay Sample Threads</span>
                    </button>
                  </SpotlightCard>
                )}
              </div>

              {/* RIGHT: Minimal Context Rail (5 cols) */}
              <div className="space-y-4 lg:col-span-5">
                {/* Product & Goal Summary Card */}
                <SpotlightCard className="p-5">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[10.5px] font-semibold tracking-wider text-[#7B5CF0] uppercase">
                      Active Focus
                    </span>
                    <button
                      type="button"
                      onClick={() => setView('campaign')}
                      className="inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-[#5A5A66] hover:text-[#17171C]"
                    >
                      <span>Edit</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="mt-3 flex items-baseline justify-between">
                    <div className="text-lg font-semibold text-[#17171C]">{productName}</div>
                    <span className="font-mono text-xs text-[#8E8E98]">{productUrl}</span>
                  </div>

                  {/* Segmented Goal Pill */}
                  <div className="mt-4 grid grid-cols-3 gap-1.5 rounded-2xl bg-black/[0.04] p-1">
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
                      className="mt-2.5 w-full rounded-xl border border-black/[0.08] bg-white/80 px-3 py-2 text-xs text-[#17171C] focus:border-[#7B5CF0] focus:outline-none"
                    />
                  )}

                  {/* Platform & Duration Pills */}
                  <div className="mt-4 flex flex-wrap items-center gap-1.5">
                    {activePlatforms.map((p) => (
                      <span
                        key={p}
                        className="rounded-full border border-black/[0.06] bg-white/80 px-2.5 py-1 text-[11px] font-medium capitalize text-[#17171C]"
                      >
                        {p === 'x' ? 'X' : p}
                      </span>
                    ))}
                    <span className="rounded-full bg-[#7B5CF0]/10 px-2.5 py-1 font-mono text-[11px] font-medium text-[#7B5CF0]">
                      {durationDays}d run
                    </span>
                  </div>
                </SpotlightCard>

                {/* Quiet Outcome Strip (Replaces generic 4-box KPI wall) */}
                <SpotlightCard className="p-5">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-xs text-[#5A5A66]">
                        {goal === 'downloads'
                          ? 'Tracked App Downloads'
                          : goal === 'custom'
                            ? 'Custom Goal Clicks'
                            : 'Attributed Waitlist Signups'}
                      </div>
                      <div className="mt-1 flex items-baseline gap-2">
                        <span className="font-serif text-3xl text-[#17171C]">
                          {goal === 'downloads' ? 14 : goal === 'custom' ? 9 : 27}
                        </span>
                        <span className="text-xs text-emerald-700">
                          from {18 + approvedIds.length} human replies
                        </span>
                      </div>
                    </div>
                    <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#7B5CF0]/10 text-[#7B5CF0]">
                      <Layers className="h-4 w-4" />
                    </div>
                  </div>
                </SpotlightCard>

                {/* Quiet Communication Vibe Card */}
                <SpotlightCard className="p-5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#17171C]">
                      Style: {TONE_LABELS[tone].label}
                    </span>
                    <button
                      type="button"
                      onClick={() => setView('style')}
                      className="cursor-pointer text-xs font-medium text-[#7B5CF0] hover:underline"
                    >
                      Train on chats
                    </button>
                  </div>
                  <p className="mt-1 text-xs text-[#5A5A66]">{TONE_LABELS[tone].vibe}</p>
                </SpotlightCard>
              </div>
            </div>
          )}

          {view === 'campaign' && (
            <SpotlightCard beam className="mx-auto max-w-[720px] p-6 sm:p-8">
              <div className="flex items-center justify-between border-b border-black/[0.06] pb-4">
                <div>
                  <span className="font-mono text-[10.5px] font-semibold tracking-wider text-[#7B5CF0] uppercase">
                    Campaign Setup
                  </span>
                  <h2 className="mt-0.5 text-xl font-medium text-[#17171C]">
                    Product, channels &amp; pacing
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setView('stage')}
                  className="liquid-glass-pill cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-medium text-[#17171C]"
                >
                  Back to Stack
                </button>
              </div>

              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#5A5A66]">
                    Product Name
                  </label>
                  <input
                    type="text"
                    value={productName}
                    onChange={(e) => {
                      setProductName(e.target.value);
                      setCampaignSaved(false);
                    }}
                    className="w-full rounded-xl border border-black/[0.08] bg-white/90 px-3.5 py-2.5 text-sm text-[#17171C] focus:border-[#7B5CF0] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#5A5A66]">
                    Website / Link
                  </label>
                  <input
                    type="text"
                    value={productUrl}
                    onChange={(e) => {
                      setProductUrl(e.target.value);
                      setCampaignSaved(false);
                    }}
                    className="w-full rounded-xl border border-black/[0.08] bg-white/90 px-3.5 py-2.5 text-sm text-[#17171C] focus:border-[#7B5CF0] focus:outline-none"
                  />
                </div>
              </div>

              <div className="mt-5">
                <label className="mb-2 block text-xs font-medium text-[#5A5A66]">
                  Platforms (T&amp;C Safe Modes)
                </label>
                <div className="grid gap-2.5 sm:grid-cols-3">
                  {(
                    [
                      { id: 'reddit', name: 'Reddit', sub: 'OAuth / 1-Click' },
                      { id: 'x', name: 'X', sub: 'Search + Assisted' },
                      { id: 'linkedin', name: 'LinkedIn', sub: 'Assisted Open' },
                    ] as const
                  ).map((p) => {
                    const active = platforms[p.id];
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() =>
                          setPlatforms((prev) => ({ ...prev, [p.id]: !prev[p.id] }))
                        }
                        className={`cursor-pointer rounded-2xl border p-3.5 text-left transition-all ${
                          active
                            ? 'border-[#7B5CF0] bg-[#7B5CF0]/8'
                            : 'border-black/[0.08] bg-white/70 opacity-70'
                        }`}
                      >
                        <div className="flex items-center justify-between text-xs font-semibold text-[#17171C]">
                          <span>{p.name}</span>
                          {active && <Check className="h-3.5 w-3.5 text-[#7B5CF0]" />}
                        </div>
                        <div className="mt-0.5 text-[11px] text-[#5A5A66]">{p.sub}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="mt-5">
                <label className="mb-2 block text-xs font-medium text-[#5A5A66]">Duration</label>
                <div className="grid grid-cols-4 gap-2">
                  {([3, 7, 14, 30] as const).map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setDurationDays(d)}
                      className={`cursor-pointer rounded-xl py-2 font-mono text-xs font-semibold transition-all ${
                        durationDays === d
                          ? 'bg-[#17171C] text-white'
                          : 'border border-black/[0.08] bg-white/80 text-[#5A5A66]'
                      }`}
                    >
                      {d} days
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={() => setCampaignSaved(true)}
                className="mt-6 inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#17171C] px-5 py-3 text-xs font-medium text-white transition-all hover:bg-black"
              >
                {campaignSaved ? (
                  <>
                    <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                    <span>Saved to Workspace Preview</span>
                  </>
                ) : (
                  <>
                    <span>Save Campaign</span>
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </SpotlightCard>
          )}

          {view === 'style' && (
            <SpotlightCard beam className="mx-auto max-w-[720px] p-6 sm:p-8">
              <span className="font-mono text-[10.5px] font-semibold tracking-wider text-[#7B5CF0] uppercase">
                How You Sound
              </span>
              <h2 className="mt-0.5 text-xl font-medium text-[#17171C]">
                Teach Norva your natural messaging rhythm
              </h2>
              <p className="mt-1 text-xs text-[#5A5A66]">
                Norva studies how you write messages to other people — never your voice audio.
              </p>

              <div className="mt-5 grid gap-3 sm:grid-cols-3">
                {(['casual', 'builder', 'warm'] as TonePresetId[]).map((key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setTone(key)}
                    className={`cursor-pointer rounded-2xl border p-4 text-left transition-all ${
                      tone === key
                        ? 'border-[#7B5CF0] bg-[#7B5CF0]/8'
                        : 'border-black/[0.08] bg-white/75'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs font-semibold text-[#17171C]">
                      <span>{TONE_LABELS[key].label}</span>
                      {tone === key && <Check className="h-3.5 w-3.5 text-[#7B5CF0]" />}
                    </div>
                    <p className="mt-1 text-[11px] text-[#5A5A66]">{TONE_LABELS[key].vibe}</p>
                  </button>
                ))}
              </div>

              <div className="mt-5 grid gap-3 sm:grid-cols-3">
                {[
                  { title: 'WhatsApp .txt', icon: <FileText className="h-4 w-4 text-[#7B5CF0]" /> },
                  { title: 'X tweets.js', icon: <Globe className="h-4 w-4 text-[#7B5CF0]" /> },
                  { title: 'Reddit OAuth', icon: <Sparkles className="h-4 w-4 text-[#7B5CF0]" /> },
                ].map((s) => (
                  <div
                    key={s.title}
                    className="liquid-glass-stage flex items-center justify-between rounded-2xl px-4 py-3"
                  >
                    <span className="inline-flex items-center gap-2 text-xs font-medium text-[#17171C]">
                      {s.icon}
                      {s.title}
                    </span>
                    <span className="font-mono text-[10px] text-[#8E8E98]">Soon</span>
                  </div>
                ))}
              </div>
            </SpotlightCard>
          )}

          {view === 'account' && (
            <SpotlightCard beam className="mx-auto max-w-[600px] p-6 sm:p-8">
              <div className="flex items-center justify-between border-b border-black/[0.06] pb-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#7B5CF0]/12 text-[#7B5CF0]">
                    <User className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-[#17171C]">Account Details</div>
                    <div className="text-xs text-[#8E8E98]">Saved in Supabase profiles</div>
                  </div>
                </div>

                {!editingName && (
                  <button
                    type="button"
                    onClick={() => setEditingName(true)}
                    className="liquid-glass-pill inline-flex cursor-pointer items-center gap-1 rounded-full px-3 py-1 text-xs font-medium text-[#5A5A66] hover:text-[#17171C]"
                  >
                    <Edit3 className="h-3 w-3" />
                    <span>Edit Name</span>
                  </button>
                )}
              </div>

              {editingName ? (
                <form onSubmit={handleSaveName} className="mt-4 space-y-3">
                  <input
                    type="text"
                    required
                    value={nameInput}
                    onChange={(e) => setNameInput(e.target.value)}
                    className="w-full rounded-xl border border-[#7B5CF0] bg-white px-3.5 py-2 text-sm text-[#17171C] focus:outline-none"
                  />
                  <div className="flex gap-2">
                    <button
                      type="submit"
                      disabled={savingName}
                      className="cursor-pointer rounded-full bg-[#17171C] px-4 py-1.5 text-xs font-medium text-white"
                    >
                      {savingName ? 'Saving...' : 'Save Name'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setNameInput(profile.full_name || '');
                        setEditingName(false);
                      }}
                      className="cursor-pointer rounded-full border border-black/10 px-4 py-1.5 text-xs font-medium text-[#5A5A66]"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              ) : (
                <dl className="mt-4 space-y-2.5 text-sm">
                  <div className="liquid-glass-stage flex items-center justify-between rounded-xl px-4 py-2.5">
                    <dt className="text-xs text-[#5A5A66]">Name</dt>
                    <dd className="font-semibold text-[#17171C]">{profile.full_name}</dd>
                  </div>
                  <div className="liquid-glass-stage flex items-center justify-between rounded-xl px-4 py-2.5">
                    <dt className="inline-flex items-center gap-1.5 text-xs text-[#5A5A66]">
                      <Mail className="h-3.5 w-3.5" />
                      Email
                    </dt>
                    <dd className="font-medium text-[#17171C]">{profile.email || user.email}</dd>
                  </div>
                  <div className="liquid-glass-stage flex items-center justify-between rounded-xl px-4 py-2.5">
                    <dt className="text-xs text-[#5A5A66]">Provider</dt>
                    <dd className="rounded-full bg-[#7B5CF0]/12 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#7B5CF0]">
                      {providerLabel}
                    </dd>
                  </div>
                </dl>
              )}
            </SpotlightCard>
          )}
        </motion.div>
      </AnimatePresence>

      {/* Floating Bottom Command Dock */}
      <div className="pointer-events-none fixed inset-x-0 bottom-5 z-40 flex justify-center px-4">
        <div className="pointer-events-auto shadow-[0_18px_48px_-12px_rgba(23,23,28,0.22)] rounded-full">
          <AnimatedTabs
            tabs={dockTabs}
            activeTab={view}
            onChange={setView}
            layoutId="norva-floating-dock"
          />
        </div>
      </div>
    </section>
  );
}
