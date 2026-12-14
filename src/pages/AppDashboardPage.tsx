import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { User as SupabaseUser } from '@supabase/supabase-js';
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Download,
  Edit3,
  FileText,
  Globe,
  Layers,
  Loader2,
  LogOut,
  Mail,
  MessageSquare,
  Rocket,
  Send,
  ShieldCheck,
  Sliders,
  Sparkles,
  Target,
  TrendingUp,
  Upload,
  User,
  Users,
  Zap,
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

type DashboardTab = 'overview' | 'campaign' | 'queue' | 'style' | 'account';
type GoalType = 'waitlist' | 'downloads' | 'custom';
type PlatformId = 'reddit' | 'x' | 'linkedin';
type TonePresetId = 'casual' | 'builder' | 'warm';

interface QueueItem {
  id: string;
  platform: PlatformId;
  community: string;
  author: string;
  postTitle: string;
  postExcerpt: string;
  matchScore: number;
  mode: '1-Click Approval' | 'Assisted Open';
  draft: string;
  followUpQuestion?: string;
  followUpDraft?: string;
  status: 'pending' | 'approved' | 'skipped';
}

const INITIAL_QUEUE: QueueItem[] = [
  {
    id: 'q-1',
    platform: 'reddit',
    community: 'r/SaaS',
    author: 'u/indie_maker_24',
    postTitle: 'How are you getting your first 50 beta users without sounding spammy?',
    postExcerpt:
      'Tried cold DMs and got ignored. Posting my landing page link directly in subreddits just gets removed by automod.',
    matchScore: 96,
    mode: '1-Click Approval',
    draft:
      "automod flags direct promo links almost instantly. what worked for us was filtering for threads where people ask how to solve the exact problem, answering their question cleanly first, and only mentioning what we're building if they ask for a tool.",
    followUpQuestion: '"makes sense — are you using something to find those threads automatically?"',
    followUpDraft:
      'yeah, we built Norva for exactly that — it matches relevant threads and drafts replies in your own writing style. happy to send the beta link if you want to test it.',
    status: 'pending',
  },
  {
    id: 'q-2',
    platform: 'x',
    community: 'X · Build in Public',
    author: '@dev_kiran',
    postTitle: 'Spent 2 hours scrolling Reddit & X trying to find people who need an invoice reminder tool.',
    postExcerpt: 'There has to be a cleaner workflow than 15 open tabs and manual keyword searches.',
    matchScore: 93,
    mode: 'Assisted Open',
    draft:
      "keyword search alone misses half the good threads because people describe the pain differently. tracking intent phrases + replying naturally without dropping a link in reply #1 saves hours.",
    status: 'pending',
  },
  {
    id: 'q-3',
    platform: 'linkedin',
    community: 'LinkedIn · Founder Network',
    author: 'Maya Lin · Seed Founder',
    postTitle: 'Looking for a lightweight macOS utility or workflow to track early waitlist attribution.',
    postExcerpt:
      'We get signups from comments and replies, but have no idea which conversations actually converted.',
    matchScore: 89,
    mode: 'Assisted Open',
    draft:
      'We ran into the exact same blind spot during our first cohort. Routing each conversation through a clean /r/ ref link with bot filtering showed us which 3 threads drove 80% of signups. Happy to share the setup!',
    status: 'pending',
  },
];

const TONE_PRESETS: Record<
  TonePresetId,
  { name: string; tagline: string; traits: string[]; sample: string }
> = {
  casual: {
    name: 'Casual & Direct',
    tagline: 'Lowercase friendly, zero fluff, straight to the answer.',
    traits: ['Lowercase natural', 'Zero emojis', 'Short sentences', 'Help-first'],
    sample:
      "always assume they just missed it, not that they're dodging you. bumping with a quick 1-line check-in usually gets a reply same day.",
  },
  builder: {
    name: 'Builder-to-Builder',
    tagline: 'Technical, practical, peer-level founder tone.',
    traits: ['Concrete details', 'No marketing buzzwords', 'Actionable steps'],
    sample:
      'We hit the exact same rate limit wall last month. Moving the pacing queue to a 90m window fixed drops completely without touching OAuth scopes.',
  },
  warm: {
    name: 'Warm & Concise',
    tagline: 'Polished and empathetic, ideal for LinkedIn & B2B.',
    traits: ['Warm opening', 'Clear takeaway', 'Soft CTA only on ask'],
    sample:
      'Totally normal at early stage! Focusing on 3–5 genuine conversations a day beats blasting 100 cold messages every time. Happy to share our checklist if useful.',
  },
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

  // Interactive Dashboard State
  const [activeTab, setActiveTab] = useState<DashboardTab>('overview');
  const [goal, setGoal] = useState<GoalType>('waitlist');
  const [customGoalText, setCustomGoalText] = useState('Book 15-min founder demo via Calendly');
  const [productName, setProductName] = useState('Norva');
  const [productUrl, setProductUrl] = useState('https://meetnorva.com');
  const [productOneLiner, setProductOneLiner] = useState(
    'Finds relevant conversations and drafts human-like Q&A replies in your writing style.',
  );
  const [platforms, setPlatforms] = useState<Record<PlatformId, boolean>>({
    reddit: true,
    x: true,
    linkedin: false,
  });
  const [durationDays, setDurationDays] = useState<3 | 7 | 14 | 30>(14);
  const [pacingMode, setPacingMode] = useState<'conservative' | 'standard'>('conservative');
  const [campaignSaved, setCampaignSaved] = useState(false);

  // Queue & Style DNA state
  const [queue, setQueue] = useState<QueueItem[]>(INITIAL_QUEUE);
  const [editingDraftId, setEditingDraftId] = useState<string | null>(null);
  const [tonePreset, setTonePreset] = useState<TonePresetId>('casual');
  const [showFollowUpId, setShowFollowUpId] = useState<string | null>('q-1');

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
    const payload = {
      id: user.id,
      full_name: trimmed,
      email: user.email || null,
      auth_provider: provider,
      onboarding_completed: true,
      updated_at: new Date().toISOString(),
    };

    const { data, error } = await supabase
      .from('profiles')
      .upsert(payload)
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

  const handleQueueAction = (id: string, status: 'approved' | 'skipped') => {
    setQueue((prev) => prev.map((item) => (item.id === id ? { ...item, status } : item)));
    setEditingDraftId(null);
  };

  const handleDraftChange = (id: string, nextDraft: string) => {
    setQueue((prev) => prev.map((item) => (item.id === id ? { ...item, draft: nextDraft } : item)));
  };

  const togglePlatform = (p: PlatformId) => {
    setPlatforms((prev) => ({ ...prev, [p]: !prev[p] }));
  };

  if (loading) {
    return (
      <section className="relative z-10 flex min-h-[75vh] items-center justify-center px-5 pt-24">
        <div className="liquid-glass-pill inline-flex items-center gap-2.5 rounded-full px-5 py-2.5 text-sm font-medium text-[#5A5A66]">
          <Loader2 className="h-4 w-4 animate-spin text-[#7B5CF0]" />
          <span>Loading your workspace...</span>
        </div>
      </section>
    );
  }

  if (!user) return null;

  const needsNamePrompt = !profile || !profile.onboarding_completed || !profile.full_name;
  const providerLabel = String(
    profile?.auth_provider || user.app_metadata?.provider || 'email',
  ).toUpperCase();

  // FIRST-TIME NAME GATE (runs for Google, GitHub, and Email users on first sign-in)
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
            name to enter your dashboard.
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
              <span>{savingName ? 'Saving...' : 'Continue to Dashboard'}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        </motion.div>
      </section>
    );
  }

  const pendingCount = queue.filter((q) => q.status === 'pending').length;
  const approvedCount = queue.filter((q) => q.status === 'approved').length;
  const selectedPlatformsCount = Object.values(platforms).filter(Boolean).length;

  const tabs: AnimatedTabItem<DashboardTab>[] = [
    { id: 'overview', label: 'Overview', icon: <Activity className="h-3.5 w-3.5" /> },
    { id: 'campaign', label: 'Campaign Setup', icon: <Sliders className="h-3.5 w-3.5" /> },
    {
      id: 'queue',
      label: 'Approval Queue',
      icon: <MessageSquare className="h-3.5 w-3.5" />,
      badge: pendingCount,
    },
    { id: 'style', label: 'Messaging Style', icon: <Sparkles className="h-3.5 w-3.5" /> },
    { id: 'account', label: 'Account', icon: <User className="h-3.5 w-3.5" /> },
  ];

  const activePreset = TONE_PRESETS[tonePreset];

  return (
    <section className="relative z-10 mx-auto max-w-[1200px] px-4 pt-26 pb-24 sm:px-6">
      {/* Top Header */}
      <div className="mb-7 flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
        <div>
          <div className="mb-2.5 flex flex-wrap items-center gap-2">
            <span className="liquid-glass-pill inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-mono text-[11px] font-medium text-emerald-700">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
              <span>Workspace Active · {providerLabel}</span>
            </span>
            <span className="liquid-glass-pill inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-mono text-[11px] font-medium text-[#7B5CF0]">
              <Clock className="h-3 w-3" />
              <span>
                {pacingMode === 'conservative' ? '90m Safe Pacing' : '45m Standard Pacing'}
              </span>
            </span>
          </div>

          <h1 className="text-[32px] leading-tight font-medium tracking-tight text-[#17171C] sm:text-[40px]">
            Welcome back,{' '}
            <span className="font-serif font-normal text-[#7B5CF0] italic">
              {profile.full_name}
            </span>
          </h1>
          <p className="mt-1 text-sm text-[#5A5A66]">
            Discover high-intent threads, match your messaging style, and track waitlist or app
            download conversions.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setActiveTab('queue')}
            className="liquid-glass-pill inline-flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-2 text-xs font-medium text-[#17171C] transition-transform hover:scale-[1.02]"
          >
            <Zap className="h-3.5 w-3.5 text-[#7B5CF0]" />
            <span>{pendingCount} Drafts Ready</span>
          </button>
          <button
            type="button"
            onClick={handleSignOut}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#17171C] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-black"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      {/* 21st.dev Sliding Pill Navigation Dock */}
      <div className="mb-8 flex items-center justify-between gap-4 overflow-x-auto pb-1">
        <AnimatedTabs tabs={tabs} activeTab={activeTab} onChange={setActiveTab} />
        <span className="hidden font-mono text-[11px] text-[#8E8E98] xl:inline">
          Preview Mode · Interactive Workflow Sandbox
        </span>
      </div>

      {/* KPI Bento Grid (Always visible on Overview, compact summary on top) */}
      <div className="mb-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <SpotlightCard beam beamDuration={8} className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#5A5A66]">Discovered Threads</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#7B5CF0]/12 text-[#7B5CF0]">
              <Target className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-semibold tracking-tight text-[#17171C]">42</span>
            <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 font-mono text-[10.5px] font-semibold text-emerald-700">
              +12 today
            </span>
          </div>
          <p className="mt-1.5 text-[11.5px] text-[#8E8E98]">
            Across {selectedPlatformsCount || 1} active platform
            {selectedPlatformsCount === 1 ? '' : 's'}
          </p>
        </SpotlightCard>

        <SpotlightCard className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#5A5A66]">Helpful Replies</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#7B5CF0]/12 text-[#7B5CF0]">
              <Send className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-semibold tracking-tight text-[#17171C]">
              {18 + approvedCount}
            </span>
            <span className="rounded-full bg-[#7B5CF0]/10 px-2 py-0.5 font-mono text-[10.5px] font-semibold text-[#7B5CF0]">
              {approvedCount > 0 ? `+${approvedCount} queued` : '4 gates passed'}
            </span>
          </div>
          <p className="mt-1.5 text-[11.5px] text-[#8E8E98]">Zero bulk spam · T&amp;C safe</p>
        </SpotlightCard>

        <SpotlightCard className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#5A5A66]">Waitlist Signups</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-500/12 text-emerald-700">
              <Users className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-semibold tracking-tight text-[#17171C]">27</span>
            <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-500/10 px-2 py-0.5 font-mono text-[10.5px] font-semibold text-emerald-700">
              <TrendingUp className="h-3 w-3" /> 18.4%
            </span>
          </div>
          <p className="mt-1.5 text-[11.5px] text-[#8E8E98]">Attributed via /r/norva-ref</p>
        </SpotlightCard>

        <SpotlightCard className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#5A5A66]">App Downloads</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#17171C]/8 text-[#17171C]">
              <Download className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-semibold tracking-tight text-[#17171C]">14</span>
            <span className="rounded-full bg-black/[0.06] px-2 py-0.5 font-mono text-[10.5px] font-medium text-[#5A5A66]">
              10 .dmg · 4 .exe
            </span>
          </div>
          <p className="mt-1.5 text-[11.5px] text-[#8E8E98]">Bot-filtered download tracking</p>
        </SpotlightCard>
      </div>

      {/* Tab Content */}
      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
        >
          {activeTab === 'overview' && (
            <div className="grid gap-6 lg:grid-cols-12">
              {/* Left 7 cols: Active Campaign Summary + Top Approval Draft */}
              <div className="space-y-6 lg:col-span-7">
                <SpotlightCard beam beamDuration={10} className="p-6">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-black/[0.06] pb-4">
                    <div>
                      <span className="font-mono text-[11px] font-semibold tracking-wider text-[#7B5CF0] uppercase">
                        Active Growth Pipeline
                      </span>
                      <h2 className="mt-0.5 text-lg font-semibold text-[#17171C]">
                        {productName} ·{' '}
                        <span className="font-normal text-[#5A5A66]">
                          {goal === 'waitlist'
                            ? 'Waitlist Signups'
                            : goal === 'downloads'
                              ? 'App Downloads'
                              : customGoalText}
                        </span>
                      </h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveTab('campaign')}
                      className="liquid-glass-pill inline-flex cursor-pointer items-center gap-1 rounded-full px-3 py-1.5 text-xs font-medium text-[#17171C]"
                    >
                      <Sliders className="h-3.5 w-3.5 text-[#7B5CF0]" />
                      <span>Configure</span>
                    </button>
                  </div>

                  {/* 4-step live pipeline strip */}
                  <div className="mt-5 grid gap-3 sm:grid-cols-4">
                    {[
                      {
                        step: '01',
                        title: 'Product Facts',
                        desc: 'Verified & grounded',
                        done: true,
                      },
                      {
                        step: '02',
                        title: 'Style DNA',
                        desc: activePreset.name,
                        done: true,
                      },
                      {
                        step: '03',
                        title: 'Platforms',
                        desc: `${durationDays}d · ${selectedPlatformsCount} active`,
                        done: selectedPlatformsCount > 0,
                      },
                      {
                        step: '04',
                        title: 'Attribution',
                        desc: '/r/ link + webhook',
                        done: true,
                      },
                    ].map((s) => (
                      <div key={s.step} className="liquid-glass-stage rounded-2xl p-3.5">
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-[10px] font-semibold text-[#7B5CF0]">
                            {s.step}
                          </span>
                          <CheckCircle2
                            className={`h-3.5 w-3.5 ${
                              s.done ? 'text-emerald-600' : 'text-[#8E8E98]'
                            }`}
                          />
                        </div>
                        <div className="mt-2 text-xs font-semibold text-[#17171C]">{s.title}</div>
                        <div className="mt-0.5 truncate text-[11px] text-[#5A5A66]">{s.desc}</div>
                      </div>
                    ))}
                  </div>

                  {/* Quick Approval Preview */}
                  <div className="mt-5 rounded-2xl border border-black/[0.06] bg-white/60 p-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#17171C]">
                        <Sparkles className="h-3.5 w-3.5 text-[#7B5CF0]" />
                        Next Draft in Approval Queue
                      </span>
                      <button
                        type="button"
                        onClick={() => setActiveTab('queue')}
                        className="inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-[#7B5CF0] hover:underline"
                      >
                        <span>Open Queue ({pendingCount})</span>
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    {queue.find((q) => q.status === 'pending') ? (
                      (() => {
                        const first = queue.find((q) => q.status === 'pending')!;
                        return (
                          <div className="mt-2.5 space-y-2">
                            <div className="flex items-center gap-2 text-[11px] text-[#5A5A66]">
                              <span className="rounded-full bg-[#7B5CF0]/12 px-2 py-0.5 font-mono font-semibold text-[#7B5CF0]">
                                {first.community}
                              </span>
                              <span className="truncate font-medium text-[#17171C]">
                                {first.postTitle}
                              </span>
                            </div>
                            <p className="rounded-xl bg-[#FAF9F7] px-3.5 py-2.5 text-xs leading-relaxed text-[#17171C]">
                              &ldquo;{first.draft}&rdquo;
                            </p>
                          </div>
                        );
                      })()
                    ) : (
                      <p className="mt-2 text-xs text-[#5A5A66]">
                        All drafts reviewed! Norva is scanning for the next 90-minute pacing window.
                      </p>
                    )}
                  </div>
                </SpotlightCard>
              </div>

              {/* Right 5 cols: Style DNA Snapshot + Account Card */}
              <div className="space-y-6 lg:col-span-5">
                <SpotlightCard className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="font-mono text-[11px] font-semibold tracking-wider text-[#7B5CF0] uppercase">
                        Communication DNA
                      </span>
                      <h3 className="mt-0.5 text-base font-semibold text-[#17171C]">
                        {activePreset.name}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveTab('style')}
                      className="liquid-glass-pill cursor-pointer rounded-full px-3 py-1 text-xs font-medium text-[#17171C]"
                    >
                      Customize
                    </button>
                  </div>
                  <p className="mt-1.5 text-xs text-[#5A5A66]">{activePreset.tagline}</p>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {activePreset.traits.map((trait) => (
                      <span
                        key={trait}
                        className="rounded-full border border-black/[0.06] bg-white/80 px-2.5 py-1 text-[11px] font-medium text-[#17171C]"
                      >
                        {trait}
                      </span>
                    ))}
                  </div>
                </SpotlightCard>

                <SpotlightCard className="p-6">
                  <div className="flex items-center justify-between border-b border-black/[0.06] pb-3.5">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#7B5CF0]/12 text-[#7B5CF0]">
                        <User className="h-4 w-4" />
                      </div>
                      <div>
                        <div className="text-sm font-semibold text-[#17171C]">
                          {profile.full_name}
                        </div>
                        <div className="text-xs text-[#8E8E98]">{profile.email || user.email}</div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveTab('account')}
                      className="cursor-pointer text-xs font-medium text-[#7B5CF0] hover:underline"
                    >
                      Manage
                    </button>
                  </div>
                  <div className="mt-3.5 flex items-center justify-between text-xs text-[#5A5A66]">
                    <span>Auth Provider</span>
                    <span className="rounded-full bg-[#7B5CF0]/12 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#7B5CF0]">
                      {providerLabel}
                    </span>
                  </div>
                </SpotlightCard>
              </div>
            </div>
          )}

          {activeTab === 'campaign' && (
            <div className="grid gap-6 lg:grid-cols-12">
              {/* Product Data & Goal */}
              <SpotlightCard beam beamDuration={9} className="p-6 lg:col-span-7">
                <div className="mb-5 flex items-center justify-between">
                  <div>
                    <span className="font-mono text-[11px] font-semibold tracking-wider text-[#7B5CF0] uppercase">
                      Step 1 &amp; 2 · Product &amp; Goal
                    </span>
                    <h2 className="mt-0.5 text-xl font-semibold text-[#17171C]">
                      What are we growing?
                    </h2>
                  </div>
                  <Rocket className="h-5 w-5 text-[#7B5CF0]" />
                </div>

                <div className="space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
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
                        Product / Waitlist URL
                      </label>
                      <div className="flex items-center gap-2 rounded-xl border border-black/[0.08] bg-white/90 px-3.5 py-2.5 focus-within:border-[#7B5CF0]">
                        <Globe className="h-4 w-4 shrink-0 text-[#8E8E98]" />
                        <input
                          type="url"
                          value={productUrl}
                          onChange={(e) => {
                            setProductUrl(e.target.value);
                            setCampaignSaved(false);
                          }}
                          className="w-full bg-transparent text-sm text-[#17171C] focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-[#5A5A66]">
                      Verified One-Liner (Grounded Facts Only)
                    </label>
                    <textarea
                      rows={2}
                      value={productOneLiner}
                      onChange={(e) => {
                        setProductOneLiner(e.target.value);
                        setCampaignSaved(false);
                      }}
                      className="w-full rounded-xl border border-black/[0.08] bg-white/90 px-3.5 py-2.5 text-sm text-[#17171C] focus:border-[#7B5CF0] focus:outline-none"
                    />
                  </div>

                  {/* 3-Way Goal Selector */}
                  <div>
                    <label className="mb-2 block text-xs font-medium text-[#5A5A66]">
                      Campaign Objective
                    </label>
                    <div className="grid gap-2.5 sm:grid-cols-3">
                      {(
                        [
                          { id: 'waitlist', label: 'Waitlist Signups', sub: 'Track /r/ signups' },
                          { id: 'downloads', label: 'App Downloads', sub: 'Track .dmg / .exe' },
                          { id: 'custom', label: 'Custom Goal', sub: 'Demo / Discord / Link' },
                        ] as const
                      ).map((g) => (
                        <button
                          key={g.id}
                          type="button"
                          onClick={() => {
                            setGoal(g.id);
                            setCampaignSaved(false);
                          }}
                          className={`cursor-pointer rounded-2xl border p-3.5 text-left transition-all ${
                            goal === g.id
                              ? 'border-[#7B5CF0] bg-[#7B5CF0]/8 shadow-sm'
                              : 'border-black/[0.07] bg-white/70 hover:border-black/15'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-semibold text-[#17171C]">{g.label}</span>
                            {goal === g.id && <Check className="h-3.5 w-3.5 text-[#7B5CF0]" />}
                          </div>
                          <div className="mt-0.5 text-[11px] text-[#5A5A66]">{g.sub}</div>
                        </button>
                      ))}
                    </div>

                    {goal === 'custom' && (
                      <input
                        type="text"
                        value={customGoalText}
                        onChange={(e) => setCustomGoalText(e.target.value)}
                        placeholder="Specify your custom goal (e.g. Calendly demo or Discord invite)"
                        className="mt-3 w-full rounded-xl border border-[#7B5CF0]/50 bg-white px-3.5 py-2.5 text-sm text-[#17171C] focus:border-[#7B5CF0] focus:outline-none"
                      />
                    )}
                  </div>
                </div>
              </SpotlightCard>

              {/* Platforms, Duration & Pacing */}
              <SpotlightCard className="p-6 lg:col-span-5">
                <span className="font-mono text-[11px] font-semibold tracking-wider text-[#7B5CF0] uppercase">
                  Step 3 · Platforms &amp; Duration
                </span>
                <h2 className="mt-0.5 text-xl font-semibold text-[#17171C]">
                  Where should Norva listen?
                </h2>

                <div className="mt-4 space-y-2.5">
                  {(
                    [
                      {
                        id: 'reddit',
                        name: 'Reddit',
                        mode: 'Official OAuth · 1-Click Approval / Auto API',
                      },
                      {
                        id: 'x',
                        name: 'X (Twitter)',
                        mode: 'Search Discovery · Assisted Open',
                      },
                      {
                        id: 'linkedin',
                        name: 'LinkedIn',
                        mode: 'Assisted Open · Manual Click-to-Send',
                      },
                    ] as const
                  ).map((p) => {
                    const active = platforms[p.id];
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => togglePlatform(p.id)}
                        className={`flex w-full cursor-pointer items-center justify-between rounded-2xl border px-4 py-3 text-left transition-all ${
                          active
                            ? 'border-[#7B5CF0] bg-[#7B5CF0]/8'
                            : 'border-black/[0.07] bg-white/70 opacity-75 hover:opacity-100'
                        }`}
                      >
                        <div>
                          <div className="text-xs font-semibold text-[#17171C]">{p.name}</div>
                          <div className="text-[11px] text-[#5A5A66]">{p.mode}</div>
                        </div>
                        <span
                          className={`flex h-5 w-5 items-center justify-center rounded-full border ${
                            active
                              ? 'border-[#7B5CF0] bg-[#7B5CF0] text-white'
                              : 'border-black/20 bg-white'
                          }`}
                        >
                          {active && <Check className="h-3 w-3" />}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Duration Pills */}
                <div className="mt-5">
                  <label className="mb-2 inline-flex items-center gap-1.5 text-xs font-medium text-[#5A5A66]">
                    <Calendar className="h-3.5 w-3.5 text-[#7B5CF0]" />
                    <span>Campaign Duration</span>
                  </label>
                  <div className="grid grid-cols-4 gap-2">
                    {([3, 7, 14, 30] as const).map((d) => (
                      <button
                        key={d}
                        type="button"
                        onClick={() => setDurationDays(d)}
                        className={`cursor-pointer rounded-xl py-2 font-mono text-xs font-semibold transition-all ${
                          durationDays === d
                            ? 'bg-[#17171C] text-white'
                            : 'border border-black/[0.08] bg-white/80 text-[#5A5A66] hover:text-[#17171C]'
                        }`}
                      >
                        {d}d
                      </button>
                    ))}
                  </div>
                </div>

                {/* Pacing Mode */}
                <div className="mt-5">
                  <label className="mb-2 inline-flex items-center gap-1.5 text-xs font-medium text-[#5A5A66]">
                    <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                    <span>Pacing Safety</span>
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setPacingMode('conservative')}
                      className={`cursor-pointer rounded-xl px-3 py-2 text-xs font-medium transition-all ${
                        pacingMode === 'conservative'
                          ? 'bg-[#7B5CF0] text-white'
                          : 'border border-black/[0.08] bg-white/80 text-[#5A5A66]'
                      }`}
                    >
                      Conservative (90m)
                    </button>
                    <button
                      type="button"
                      onClick={() => setPacingMode('standard')}
                      className={`cursor-pointer rounded-xl px-3 py-2 text-xs font-medium transition-all ${
                        pacingMode === 'standard'
                          ? 'bg-[#7B5CF0] text-white'
                          : 'border border-black/[0.08] bg-white/80 text-[#5A5A66]'
                      }`}
                    >
                      Standard (45m)
                    </button>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setCampaignSaved(true)}
                  className="mt-6 inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#17171C] px-5 py-3 text-xs font-semibold text-white transition-all hover:bg-black"
                >
                  {campaignSaved ? (
                    <>
                      <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                      <span>Campaign Config Saved in Preview</span>
                    </>
                  ) : (
                    <>
                      <span>Save Campaign Setup</span>
                      <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </button>
              </SpotlightCard>
            </div>
          )}

          {activeTab === 'queue' && (
            <div className="space-y-4">
              {queue.map((item) => {
                const isEditing = editingDraftId === item.id;
                const showingFollowUp = showFollowUpId === item.id && Boolean(item.followUpDraft);
                return (
                  <SpotlightCard key={item.id} beam={item.status === 'pending'} className="p-6">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-[#7B5CF0]/12 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#7B5CF0]">
                          {item.community}
                        </span>
                        <span className="font-mono text-[11px] text-[#8E8E98]">
                          {item.author}
                        </span>
                        <span className="rounded-full bg-emerald-500/10 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-emerald-700">
                          {item.matchScore}% match
                        </span>
                        <span className="rounded-full border border-black/[0.08] bg-white px-2.5 py-0.5 text-[11px] font-medium text-[#5A5A66]">
                          {item.mode}
                        </span>
                      </div>

                      {item.status !== 'pending' && (
                        <span
                          className={`rounded-full px-3 py-1 font-mono text-[11px] font-semibold ${
                            item.status === 'approved'
                              ? 'bg-emerald-500/12 text-emerald-700'
                              : 'bg-black/[0.06] text-[#8E8E98]'
                          }`}
                        >
                          {item.status === 'approved'
                            ? 'Queued for next 90m window'
                            : 'Skipped'}
                        </span>
                      )}
                    </div>

                    <h3 className="mt-3 text-base font-semibold text-[#17171C]">
                      {item.postTitle}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-[#5A5A66]">
                      {item.postExcerpt}
                    </p>

                    {/* 4 Safety Gates */}
                    <div className="mt-3 flex flex-wrap gap-2">
                      {[
                        'Community Rules ✓',
                        'Help-First (No Spam Link) ✓',
                        'Rate Limit Safe ✓',
                        'Style DNA Match ✓',
                      ].map((gate) => (
                        <span
                          key={gate}
                          className="rounded-full bg-emerald-500/8 px-2.5 py-0.5 text-[10.5px] font-medium text-emerald-700"
                        >
                          {gate}
                        </span>
                      ))}
                    </div>

                    {/* Draft Reply Box */}
                    <div className="mt-4 rounded-2xl border border-black/[0.07] bg-white/80 p-4">
                      <div className="mb-2 flex items-center justify-between">
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#17171C]">
                          <Sparkles className="h-3.5 w-3.5 text-[#7B5CF0]" />
                          Norva Draft ({activePreset.name})
                        </span>
                        {item.status === 'pending' && (
                          <button
                            type="button"
                            onClick={() => setEditingDraftId(isEditing ? null : item.id)}
                            className="inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-[#7B5CF0] hover:underline"
                          >
                            <Edit3 className="h-3 w-3" />
                            <span>{isEditing ? 'Done Editing' : 'Edit Draft'}</span>
                          </button>
                        )}
                      </div>

                      {isEditing ? (
                        <textarea
                          rows={3}
                          value={item.draft}
                          onChange={(e) => handleDraftChange(item.id, e.target.value)}
                          className="w-full rounded-xl border border-[#7B5CF0] bg-white p-3 text-xs leading-relaxed text-[#17171C] focus:outline-none"
                        />
                      ) : (
                        <p className="text-xs leading-relaxed text-[#17171C]">{item.draft}</p>
                      )}
                    </div>

                    {/* Follow-Up Reply Preview (Step 7b) */}
                    {item.followUpDraft && (
                      <div className="mt-3">
                        <button
                          type="button"
                          onClick={() =>
                            setShowFollowUpId(showingFollowUp ? null : item.id)
                          }
                          className="inline-flex cursor-pointer items-center gap-1.5 text-[11.5px] font-medium text-[#7B5CF0] hover:underline"
                        >
                          <Layers className="h-3.5 w-3.5" />
                          <span>
                            {showingFollowUp
                              ? 'Hide Follow-Up Reply Simulation'
                              : 'Preview Follow-Up Reply (when user asks for link)'}
                          </span>
                        </button>

                        {showingFollowUp && (
                          <div className="mt-2 rounded-2xl border border-[#7B5CF0]/20 bg-[#7B5CF0]/[0.04] p-3.5 text-xs">
                            <div className="font-medium text-[#5A5A66]">
                              User replies: {item.followUpQuestion}
                            </div>
                            <div className="mt-1.5 font-medium text-[#17171C]">
                              Norva Follow-Up: &ldquo;{item.followUpDraft}&rdquo;
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Action Buttons */}
                    {item.status === 'pending' && (
                      <div className="mt-4 flex flex-wrap items-center gap-2.5">
                        <button
                          type="button"
                          onClick={() => handleQueueAction(item.id, 'approved')}
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#17171C] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-black"
                        >
                          <Check className="h-3.5 w-3.5" />
                          <span>
                            {item.mode === '1-Click Approval'
                              ? 'Approve & Queue'
                              : 'Copy & Assisted Open'}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleQueueAction(item.id, 'skipped')}
                          className="cursor-pointer rounded-full border border-black/[0.1] bg-white px-4 py-2 text-xs font-medium text-[#5A5A66] hover:text-[#17171C]"
                        >
                          Skip Thread
                        </button>
                      </div>
                    )}
                  </SpotlightCard>
                );
              })}
            </div>
          )}

          {activeTab === 'style' && (
            <div className="grid gap-6 lg:grid-cols-12">
              <SpotlightCard beam beamDuration={9} className="p-6 lg:col-span-7">
                <span className="font-mono text-[11px] font-semibold tracking-wider text-[#7B5CF0] uppercase">
                  1-Click Tone Presets
                </span>
                <h2 className="mt-0.5 text-xl font-semibold text-[#17171C]">
                  Sound like yourself in under 60 seconds
                </h2>
                <p className="mt-1 text-xs text-[#5A5A66]">
                  Start with a preset right away, or upload your own messages below so Norva learns
                  your exact phrasing.
                </p>

                <div className="mt-5 space-y-3">
                  {(Object.keys(TONE_PRESETS) as TonePresetId[]).map((key) => {
                    const preset = TONE_PRESETS[key];
                    const selected = tonePreset === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setTonePreset(key)}
                        className={`w-full cursor-pointer rounded-2xl border p-4 text-left transition-all ${
                          selected
                            ? 'border-[#7B5CF0] bg-[#7B5CF0]/8'
                            : 'border-black/[0.07] bg-white/75 hover:border-black/15'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-semibold text-[#17171C]">{preset.name}</span>
                          {selected && (
                            <span className="rounded-full bg-[#7B5CF0] px-2.5 py-0.5 text-[10px] font-semibold text-white">
                              Active
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 text-xs text-[#5A5A66]">{preset.tagline}</p>
                        <div className="mt-2.5 rounded-xl bg-white/90 px-3 py-2 text-[11.5px] italic text-[#17171C]">
                          &ldquo;{preset.sample}&rdquo;
                        </div>
                      </button>
                    );
                  })}
                </div>
              </SpotlightCard>

              <SpotlightCard className="p-6 lg:col-span-5">
                <span className="font-mono text-[11px] font-semibold tracking-wider text-[#7B5CF0] uppercase">
                  Optional Upgrade · Your Real Messages
                </span>
                <h3 className="mt-0.5 text-lg font-semibold text-[#17171C]">
                  Import how you actually talk
                </h3>
                <p className="mt-1 text-xs text-[#5A5A66]">
                  Norva analyzes your sentence rhythm, slang, and formatting — never your audio
                  voice.
                </p>

                <div className="mt-5 space-y-3">
                  {[
                    {
                      title: 'WhatsApp Chat Export (.txt)',
                      desc: 'Export any chat without media to extract your natural phrasing.',
                      icon: <FileText className="h-4 w-4 text-[#7B5CF0]" />,
                    },
                    {
                      title: 'X Archive (tweets.js)',
                      desc: 'Upload your X archive to match your builder-to-builder posts.',
                      icon: <Upload className="h-4 w-4 text-[#7B5CF0]" />,
                    },
                    {
                      title: 'Reddit OAuth History',
                      desc: 'Sync your public Reddit comment history in 1 click.',
                      icon: <Globe className="h-4 w-4 text-[#7B5CF0]" />,
                    },
                  ].map((src) => (
                    <div
                      key={src.title}
                      className="liquid-glass-stage flex items-start gap-3 rounded-2xl p-3.5"
                    >
                      <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white">
                        {src.icon}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-semibold text-[#17171C]">{src.title}</div>
                        <div className="mt-0.5 text-[11px] text-[#5A5A66]">{src.desc}</div>
                      </div>
                      <span className="rounded-full border border-black/[0.08] bg-white px-2.5 py-1 text-[10.5px] font-medium text-[#5A5A66]">
                        Soon
                      </span>
                    </div>
                  ))}
                </div>
              </SpotlightCard>
            </div>
          )}

          {activeTab === 'account' && (
            <div className="grid gap-6 lg:grid-cols-12">
              <SpotlightCard beam beamDuration={7} className="p-6 lg:col-span-6">
                <div className="flex items-center justify-between border-b border-black/[0.06] pb-4">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#7B5CF0]/12 text-[#7B5CF0]">
                      <User className="h-5 w-5" />
                    </div>
                    <div>
                      <div className="text-sm font-semibold text-[#17171C]">
                        Your Account Details
                      </div>
                      <div className="text-xs text-[#8E8E98]">Saved in Supabase profiles</div>
                    </div>
                  </div>

                  {!editingName && (
                    <button
                      type="button"
                      onClick={() => setEditingName(true)}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-black/[0.08] bg-white px-3 py-1 text-xs font-medium text-[#5A5A66] hover:text-[#17171C]"
                    >
                      <Edit3 className="h-3 w-3" />
                      <span>Edit</span>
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
                  <dl className="mt-4 space-y-3 text-sm">
                    <div className="liquid-glass-stage flex items-center justify-between rounded-xl px-4 py-2.5">
                      <dt className="text-xs text-[#5A5A66]">Name</dt>
                      <dd className="font-semibold text-[#17171C]">{profile.full_name}</dd>
                    </div>
                    <div className="liquid-glass-stage flex items-center justify-between rounded-xl px-4 py-2.5">
                      <dt className="inline-flex items-center gap-1.5 text-xs text-[#5A5A66]">
                        <Mail className="h-3.5 w-3.5" />
                        Email
                      </dt>
                      <dd className="font-medium text-[#17171C]">
                        {profile.email || user.email}
                      </dd>
                    </div>
                    <div className="liquid-glass-stage flex items-center justify-between rounded-xl px-4 py-2.5">
                      <dt className="text-xs text-[#5A5A66]">Auth Provider</dt>
                      <dd className="rounded-full bg-[#7B5CF0]/12 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#7B5CF0]">
                        {providerLabel}
                      </dd>
                    </div>
                    <div className="liquid-glass-stage flex items-center justify-between rounded-xl px-4 py-2.5">
                      <dt className="text-xs text-[#5A5A66]">User ID</dt>
                      <dd className="max-w-[200px] truncate font-mono text-[11px] text-[#8E8E98]">
                        {user.id}
                      </dd>
                    </div>
                  </dl>
                )}
              </SpotlightCard>

              <SpotlightCard className="p-6 lg:col-span-6">
                <span className="font-mono text-[11px] font-semibold tracking-wider text-emerald-700 uppercase">
                  Data Isolation &amp; RLS
                </span>
                <h3 className="mt-1 text-lg font-semibold text-[#17171C]">
                  Your workspace is tenant-isolated
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#5A5A66]">
                  All Supabase tables enforce Row-Level Security (<code className="font-mono">user_id = auth.uid()</code>),
                  so your product facts, messaging style samples, and conversion tracking remain
                  strictly private to your account.
                </p>
              </SpotlightCard>
            </div>
          )}
        </motion.div>
      </AnimatePresence>
    </section>
  );
}
