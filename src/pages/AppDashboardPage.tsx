import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { User as SupabaseUser } from '@supabase/supabase-js';
import {
  Activity,
  ArrowRight,
  Check,
  CheckCircle2,
  Download,
  Edit3,
  Loader2,
  LogOut,
  Mail,
  Menu,
  MessageSquare,
  RotateCcw,
  Sliders,
  Sparkles,
  Upload,
  User,
  Users,
  X,
} from 'lucide-react';
import { BorderBeam } from '../components/BorderBeam';
import GlassFolder from '../components/ui/glass-folder-cards';
import { NotificationStack, type NotificationItem } from '../components/ui/notification-stack';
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

type NavId = 'overview' | 'queue' | 'campaign' | 'style' | 'account';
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

const LIVE_PINGS: NotificationItem[] = [
  {
    id: 1,
    app: 'WAITLIST',
    title: '27 signups attributed',
    message: 'From 18 helpful replies via /r/norva-ref',
    time: '4m ago',
    color: '#7B5CF0',
    icon: <Users className="h-4 w-4" />,
    actionBadge: '+3 today',
  },
  {
    id: 2,
    app: 'DOWNLOADS',
    title: '14 app installs tracked',
    message: '10 macOS (.dmg) · 4 Windows (.exe)',
    time: '19m ago',
    color: '#10B981',
    icon: <Download className="h-4 w-4" />,
    actionBadge: 'Verified',
  },
];

function MiniSparkline({ color, points }: { color: string; points: string }) {
  const gradId = `spark-${color.replace('#', '')}`;
  return (
    <svg viewBox="0 0 120 36" className="h-9 w-24 overflow-visible" aria-hidden="true">
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.28" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={`${points} L 120 36 L 0 36 Z`} fill={`url(#${gradId})`} />
      <path
        d={points}
        fill="none"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function AppDashboardPage({ onRequireLogin }: { onRequireLogin: () => void }) {
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<SupabaseUser | null>(null);
  const [profile, setProfile] = useState<ProfileRow | null>(null);

  // Name onboarding / edit
  const [nameInput, setNameInput] = useState('');
  const [savingName, setSavingName] = useState(false);
  const [editingName, setEditingName] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // App Shell & Workspace State
  const [nav, setNav] = useState<NavId>('overview');
  const [mobileMenu, setMobileMenu] = useState(false);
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
      <section className="relative z-10 flex min-h-screen items-center justify-center px-5">
        <div className="liquid-glass-pill inline-flex items-center gap-2.5 rounded-full px-5 py-2.5 text-sm font-medium text-[#5A5A66]">
          <Loader2 className="h-4 w-4 animate-spin text-[#7B5CF0]" />
          <span>Opening Norva...</span>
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
      <section className="relative z-10 flex min-h-screen items-center justify-center px-5 py-16">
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

  const navItems: { id: NavId; label: string; icon: ReactNode; badge?: number }[] = [
    { id: 'overview', label: 'Overview', icon: <Activity className="h-4 w-4" /> },
    {
      id: 'queue',
      label: 'Approval Queue',
      icon: <MessageSquare className="h-4 w-4" />,
      badge: threads.length,
    },
    { id: 'campaign', label: 'Campaign', icon: <Sliders className="h-4 w-4" /> },
    { id: 'style', label: 'How You Sound', icon: <Sparkles className="h-4 w-4" /> },
    { id: 'account', label: 'Account', icon: <User className="h-4 w-4" /> },
  ];

  const SidebarContent = (
    <div className="flex h-full flex-col justify-between p-4">
      <div>
        {/* Brand */}
        <a href="/" className="flex items-center gap-2.5 px-2.5 py-2">
          <img src="/logo.png" alt="Norva" className="h-7 w-7 object-contain" />
          <span className="text-[17px] font-semibold tracking-tight text-[#17171C]">Norva</span>
          <span className="rounded-full bg-[#7B5CF0]/12 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#7B5CF0]">
            BETA
          </span>
        </a>

        {/* Navigation */}
        <nav className="mt-6 space-y-1">
          {navItems.map((item) => {
            const active = nav === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setNav(item.id);
                  setMobileMenu(false);
                }}
                className={`relative flex w-full cursor-pointer items-center justify-between rounded-xl px-3 py-2.5 text-[13px] font-medium transition-colors ${
                  active ? 'text-[#17171C]' : 'text-[#5A5A66] hover:text-[#17171C]'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="norva-sidebar-active"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="liquid-glass-pill absolute inset-0 rounded-xl"
                  />
                )}
                <span className="relative z-10 flex items-center gap-2.5">
                  <span className={active ? 'text-[#7B5CF0]' : 'text-[#6B6B78]'}>
                    {item.icon}
                  </span>
                  <span>{item.label}</span>
                </span>
                {item.badge !== undefined && (
                  <span className="relative z-10 rounded-full bg-[#7B5CF0]/12 px-2 py-0.5 font-mono text-[10.5px] font-semibold text-[#7B5CF0]">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom User Card */}
      <div className="liquid-glass-stage rounded-2xl p-3">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#7B5CF0] text-xs font-semibold text-white">
            {firstName.charAt(0).toUpperCase()}
          </span>
          <div className="min-w-0 flex-1">
            <div className="truncate text-xs font-semibold text-[#17171C]">
              {profile.full_name}
            </div>
            <div className="truncate text-[11px] text-[#6B6B78]">
              {profile.email || user.email}
            </div>
          </div>
          <button
            type="button"
            onClick={handleSignOut}
            aria-label="Sign out"
            className="cursor-pointer rounded-lg p-1.5 text-[#5A5A66] hover:bg-black/5 hover:text-[#17171C]"
          >
            <LogOut className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );

  const ReplyCard = top ? (
    <AnimatePresence mode="wait">
      <motion.div
        key={top.id}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, x: 20 }}
        transition={{ duration: 0.22 }}
      >
        <SpotlightCard beam beamDuration={8} className="p-6 sm:p-7">
          <div className="flex items-center justify-between gap-2">
            <span className="rounded-full bg-[#7B5CF0]/12 px-3 py-0.5 font-mono text-[11px] font-semibold text-[#7B5CF0]">
              {top.community}
            </span>
            <span className="font-mono text-[11px] text-emerald-700">{top.match}% match</span>
          </div>

          <h2 className="mt-4 text-[20px] leading-snug font-medium tracking-tight text-[#17171C] sm:text-[22px]">
            &ldquo;{top.question}&rdquo;
          </h2>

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

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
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
        </SpotlightCard>
      </motion.div>
    </AnimatePresence>
  ) : (
    <SpotlightCard beam className="p-10 text-center">
      <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-600" />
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
    </SpotlightCard>
  );

  return (
    <div className="relative z-10 flex min-h-screen">
      {/* Desktop Frosted Sidebar */}
      <aside className="hidden w-[252px] shrink-0 border-r border-[#E8E6E1]/80 bg-white/55 backdrop-blur-2xl lg:block">
        <div className="sticky top-0 h-screen">{SidebarContent}</div>
      </aside>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileMenu && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/25 backdrop-blur-xs lg:hidden"
            onClick={() => setMobileMenu(false)}
          >
            <motion.aside
              initial={{ x: -260 }}
              animate={{ x: 0 }}
              exit={{ x: -260 }}
              transition={{ type: 'spring', stiffness: 380, damping: 32 }}
              onClick={(e) => e.stopPropagation()}
              className="h-full w-[252px] border-r border-[#E8E6E1] bg-[#FAF9F7]"
            >
              {SidebarContent}
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main App Canvas */}
      <div className="min-w-0 flex-1 px-5 py-6 sm:px-8 lg:px-10 lg:py-8">
        {/* Top App Bar */}
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-[#E8E6E1]/70 pb-5">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenu(true)}
              className="liquid-glass-pill inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl text-[#17171C] lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div>
              <h1 className="text-[26px] leading-tight font-medium tracking-tight text-[#17171C] sm:text-[32px]">
                {nav === 'overview' ? (
                  <>
                    Good evening,{' '}
                    <span className="font-serif font-normal text-[#7B5CF0] italic">
                      {firstName}.
                    </span>
                  </>
                ) : (
                  navItems.find((n) => n.id === nav)?.label
                )}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="liquid-glass-pill inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 font-mono text-[11px] font-medium text-[#5A5A66]">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
              90m calm pacing
            </span>
            <button
              type="button"
              onClick={() => setNav('campaign')}
              className="cursor-pointer rounded-full bg-[#17171C] px-4 py-1.5 text-xs font-medium text-white transition-colors hover:bg-black"
            >
              {productName} · {goal}
            </button>
          </div>
        </header>

        {/* Active View */}
        <AnimatePresence mode="wait">
          <motion.div
            key={nav}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
          >
            {nav === 'overview' && (
              <div className="space-y-6">
                {/* Row 1: 3 Sleek Sparkline Metric Cards */}
                <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
                  <SpotlightCard className="p-5">
                    <div className="flex items-end justify-between gap-3">
                      <div>
                        <div className="text-xs font-medium text-[#5A5A66]">Waitlist Signups</div>
                        <div className="mt-1.5 flex items-baseline gap-2">
                          <span className="font-serif text-[36px] leading-none text-[#17171C]">
                            27
                          </span>
                          <span className="font-mono text-[11px] text-emerald-700">+18.4%</span>
                        </div>
                      </div>
                      <MiniSparkline
                        color="#7B5CF0"
                        points="M 0 30 Q 25 26, 45 20 T 85 12 T 120 4"
                      />
                    </div>
                  </SpotlightCard>

                  <SpotlightCard className="p-5">
                    <div className="flex items-end justify-between gap-3">
                      <div>
                        <div className="text-xs font-medium text-[#5A5A66]">App Downloads</div>
                        <div className="mt-1.5 flex items-baseline gap-2">
                          <span className="font-serif text-[36px] leading-none text-[#17171C]">
                            14
                          </span>
                          <span className="font-mono text-[11px] text-[#6B6B78]">
                            10 .dmg · 4 .exe
                          </span>
                        </div>
                      </div>
                      <MiniSparkline
                        color="#10B981"
                        points="M 0 32 Q 30 28, 55 22 T 95 14 T 120 6"
                      />
                    </div>
                  </SpotlightCard>

                  <SpotlightCard className="p-5">
                    <div className="flex items-end justify-between gap-3">
                      <div>
                        <div className="text-xs font-medium text-[#5A5A66]">Helpful Replies</div>
                        <div className="mt-1.5 flex items-baseline gap-2">
                          <span className="font-serif text-[36px] leading-none text-[#17171C]">
                            {18 + queuedCount}
                          </span>
                          <span className="font-mono text-[11px] text-[#7B5CF0]">
                            42 threads
                          </span>
                        </div>
                      </div>
                      <MiniSparkline
                        color="#17171C"
                        points="M 0 28 Q 30 22, 60 18 T 95 11 T 120 7"
                      />
                    </div>
                  </SpotlightCard>
                </div>

                {/* Row 2: Reply Stage (7) + GlassFolder & NotificationStack (5) */}
                <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-12">
                  <div className="xl:col-span-7">{ReplyCard}</div>

                  <div className="space-y-6 xl:col-span-5">
                    <div className="liquid-glass-card flex flex-col items-center justify-center rounded-[28px] py-6">
                      <GlassFolder
                        label={`${productName} Kit`}
                        meta={`${days}d · ${goal}`}
                        tone="light"
                        art="dusk"
                        width={235}
                        files={[
                          { name: 'style_dna.json', meta: `${tone} tone` },
                          { name: 'product_facts', meta: productUrl },
                          { name: 'tracking_links', meta: '27 signups · 14 .dmg' },
                        ]}
                      />
                    </div>

                    <NotificationStack
                      notifications={LIVE_PINGS}
                      title="Live Results"
                      initialExpanded={false}
                    />
                  </div>
                </div>
              </div>
            )}

            {nav === 'queue' && <div className="max-w-[760px]">{ReplyCard}</div>}

            {nav === 'campaign' && (
              <SpotlightCard beam className="max-w-[680px] p-6 sm:p-7">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-[#5A5A66]">
                      Product
                    </label>
                    <input
                      type="text"
                      value={productName}
                      onChange={(e) => setProductName(e.target.value)}
                      className="w-full rounded-xl border border-[#E8E6E1] bg-white/90 px-3.5 py-2.5 text-sm text-[#17171C] focus:border-[#7B5CF0] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-[#5A5A66]">
                      URL
                    </label>
                    <input
                      type="text"
                      value={productUrl}
                      onChange={(e) => setProductUrl(e.target.value)}
                      className="w-full rounded-xl border border-[#E8E6E1] bg-white/90 px-3.5 py-2.5 text-sm text-[#17171C] focus:border-[#7B5CF0] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="mt-5 grid grid-cols-3 gap-1.5 rounded-2xl bg-black/[0.04] p-1">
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
                      className={`cursor-pointer rounded-xl py-2 text-xs font-medium transition-all ${
                        goal === g.id ? 'bg-white text-[#17171C] shadow-xs' : 'text-[#5A5A66]'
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
                    className="mt-3 w-full rounded-xl border border-[#E8E6E1] bg-white/90 px-3.5 py-2 text-xs text-[#17171C] focus:border-[#7B5CF0] focus:outline-none"
                  />
                )}

                <div className="mt-5 flex flex-wrap items-center gap-2">
                  {(['reddit', 'x', 'linkedin'] as PlatformId[]).map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setPlatforms((prev) => ({ ...prev, [p]: !prev[p] }))}
                      className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-medium capitalize transition-all ${
                        platforms[p]
                          ? 'bg-[#17171C] text-white'
                          : 'border border-[#E8E6E1] bg-white text-[#5A5A66]'
                      }`}
                    >
                      {p === 'x' ? 'X' : p}
                    </button>
                  ))}
                  {([7, 14, 30] as const).map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setDays(d)}
                      className={`cursor-pointer rounded-full px-3 py-1.5 font-mono text-xs font-medium ${
                        days === d
                          ? 'bg-[#7B5CF0] text-white'
                          : 'border border-[#E8E6E1] bg-white text-[#5A5A66]'
                      }`}
                    >
                      {d}d
                    </button>
                  ))}
                </div>
              </SpotlightCard>
            )}

            {nav === 'style' && (
              <SpotlightCard beam className="max-w-[600px] p-6 sm:p-7">
                <div className="grid grid-cols-3 gap-2">
                  {(['casual', 'builder', 'warm'] as TonePresetId[]).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setTone(t)}
                      className={`cursor-pointer rounded-2xl border py-3 text-xs font-semibold capitalize transition-all ${
                        tone === t
                          ? 'border-[#7B5CF0] bg-[#7B5CF0]/8 text-[#17171C]'
                          : 'border-[#E8E6E1] bg-white text-[#5A5A66]'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
                <div className="mt-4 space-y-2.5">
                  {['WhatsApp .txt', 'X tweets.js', 'Reddit OAuth'].map((s) => (
                    <div
                      key={s}
                      className="liquid-glass-stage flex items-center justify-between rounded-xl px-4 py-3"
                    >
                      <span className="inline-flex items-center gap-2 text-xs font-medium text-[#17171C]">
                        <Upload className="h-3.5 w-3.5 text-[#7B5CF0]" />
                        {s}
                      </span>
                      <span className="font-mono text-[10.5px] text-[#6B6B78]">Soon</span>
                    </div>
                  ))}
                </div>
              </SpotlightCard>
            )}

            {nav === 'account' && (
              <SpotlightCard beam className="max-w-[520px] p-6 sm:p-7">
                {editingName ? (
                  <form onSubmit={handleSaveName} className="space-y-3">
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
                        {savingName ? 'Saving...' : 'Save'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setNameInput(profile.full_name || '');
                          setEditingName(false);
                        }}
                        className="cursor-pointer rounded-full border border-[#E8E6E1] px-4 py-1.5 text-xs text-[#5A5A66]"
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="space-y-3">
                    <div className="liquid-glass-stage flex items-center justify-between rounded-xl px-4 py-3 text-xs">
                      <span className="text-[#5A5A66]">Name</span>
                      <span className="font-semibold text-[#17171C]">{profile.full_name}</span>
                    </div>
                    <div className="liquid-glass-stage flex items-center justify-between rounded-xl px-4 py-3 text-xs">
                      <span className="inline-flex items-center gap-1.5 text-[#5A5A66]">
                        <Mail className="h-3.5 w-3.5" />
                        Email
                      </span>
                      <span className="font-medium text-[#17171C]">
                        {profile.email || user.email}
                      </span>
                    </div>
                    <div className="liquid-glass-stage flex items-center justify-between rounded-xl px-4 py-3 text-xs">
                      <span className="text-[#5A5A66]">Provider</span>
                      <span className="rounded-full bg-[#7B5CF0]/12 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#7B5CF0]">
                        {providerLabel}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setEditingName(true)}
                      className="inline-flex cursor-pointer items-center gap-1.5 pt-1 text-xs font-medium text-[#7B5CF0] hover:underline"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      <span>Edit name</span>
                    </button>
                  </div>
                )}
              </SpotlightCard>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
