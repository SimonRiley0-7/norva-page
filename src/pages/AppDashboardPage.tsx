import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { User as SupabaseUser } from '@supabase/supabase-js';
import {
  ArrowRight,
  Check,
  Download,
  Edit3,
  Loader2,
  LogOut,
  Mail,
  MessageSquare,
  Sliders,
  Sparkles,
  Upload,
  User,
  Users,
} from 'lucide-react';
import { BorderBeam } from '../components/BorderBeam';
import { AnimatedTabs, type AnimatedTabItem } from '../components/ui/animated-tabs';
import { CoverflowCarousel, type CoverflowSlide } from '../components/ui/coverflow-carousel';
import GlassFolder from '../components/ui/glass-folder-cards';
import { LiquidGlassCard } from '../components/ui/liquid-weather-glass';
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

type StudioTab = 'studio' | 'campaign' | 'account';
type GoalType = 'waitlist' | 'downloads' | 'custom';
type PlatformId = 'reddit' | 'x' | 'linkedin';
type TonePresetId = 'casual' | 'builder' | 'warm';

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
  {
    id: 3,
    app: 'FOLLOW-UP',
    title: 'u/indie_maker_24 asked for link',
    message: 'Norva drafted a natural 1-line reply',
    time: '32m ago',
    color: '#3B82F6',
    icon: <MessageSquare className="h-4 w-4" />,
    actionBadge: 'Ready',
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

  // Studio State
  const [tab, setTab] = useState<StudioTab>('studio');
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
  const [queuedIds, setQueuedIds] = useState<string[]>([]);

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

  const toggleQueued = (id: string) => {
    setQueuedIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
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

  const tabs: AnimatedTabItem<StudioTab>[] = [
    { id: 'studio', label: 'Studio', icon: <Sparkles className="h-3.5 w-3.5" /> },
    { id: 'campaign', label: 'Campaign', icon: <Sliders className="h-3.5 w-3.5" /> },
    { id: 'account', label: 'Account', icon: <User className="h-3.5 w-3.5" /> },
  ];

  const slides: CoverflowSlide[] = [
    {
      alt: 'Reddit thread',
      app: 'r/SaaS',
      badge: '96% match',
      title: 'First 50 beta users without spam?',
      subtitle: '1-Click Approval · 90m pacing',
      accentGradient:
        'linear-gradient(145deg, rgba(255,255,255,0.96) 0%, rgba(244,240,255,0.92) 100%)',
      mockup: (
        <div className="flex h-full flex-col justify-between p-5 text-left">
          <div>
            <div className="flex items-center justify-between">
              <span className="rounded-full bg-[#7B5CF0]/12 px-2.5 py-0.5 font-mono text-[10.5px] font-semibold text-[#7B5CF0]">
                r/SaaS
              </span>
              <span className="font-mono text-[10.5px] text-emerald-700">96% match</span>
            </div>
            <p className="mt-3 text-[15px] leading-snug font-medium text-[#17171C]">
              &ldquo;How are you getting your first 50 beta users without sounding spammy?&rdquo;
            </p>
            <div className="mt-3 rounded-xl border border-black/[0.06] bg-white/80 p-3 text-xs leading-relaxed text-[#5A5A66]">
              {tone === 'casual'
                ? "automod flags direct links fast. answer the thread cleanly first, then share what you're building only if they ask."
                : tone === 'builder'
                  ? 'Filter for intent Q&A threads, give a concrete answer first, and share your link only on follow-up.'
                  : 'Genuinely answering 3–4 founder questions a day works far better than dropping links.'}
            </div>
          </div>
          <button
            type="button"
            onClick={() => toggleQueued('s1')}
            className={`mt-4 inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-full py-2 text-xs font-medium transition-all ${
              queuedIds.includes('s1')
                ? 'bg-emerald-600 text-white'
                : 'bg-[#17171C] text-white hover:bg-black'
            }`}
          >
            <Check className="h-3.5 w-3.5" />
            <span>{queuedIds.includes('s1') ? 'Queued' : 'Queue Reply'}</span>
          </button>
        </div>
      ),
    },
    {
      alt: 'X thread',
      app: 'X · Build in Public',
      badge: '93% match',
      title: 'Cleaner workflow than 15 open tabs',
      subtitle: 'Assisted Open · Tone matched',
      accentGradient:
        'linear-gradient(145deg, rgba(255,255,255,0.96) 0%, rgba(238,247,255,0.92) 100%)',
      mockup: (
        <div className="flex h-full flex-col justify-between p-5 text-left">
          <div>
            <div className="flex items-center justify-between">
              <span className="rounded-full bg-sky-500/12 px-2.5 py-0.5 font-mono text-[10.5px] font-semibold text-sky-700">
                X · Build in Public
              </span>
              <span className="font-mono text-[10.5px] text-emerald-700">93% match</span>
            </div>
            <p className="mt-3 text-[15px] leading-snug font-medium text-[#17171C]">
              &ldquo;Need a cleaner workflow than 15 open tabs to find early users.&rdquo;
            </p>
            <div className="mt-3 rounded-xl border border-black/[0.06] bg-white/80 p-3 text-xs leading-relaxed text-[#5A5A66]">
              {tone === 'casual'
                ? 'keyword search misses half the good threads. matching the pain point + replying in a 90m rhythm saves hours.'
                : tone === 'builder'
                  ? 'Semantic intent matching paired with a calm 90m pacing window eliminates manual tab-hopping.'
                  : 'Tracking the problem instead of exact keywords saves hours every week.'}
            </div>
          </div>
          <button
            type="button"
            onClick={() => toggleQueued('s2')}
            className={`mt-4 inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-full py-2 text-xs font-medium transition-all ${
              queuedIds.includes('s2')
                ? 'bg-emerald-600 text-white'
                : 'bg-[#17171C] text-white hover:bg-black'
            }`}
          >
            <Check className="h-3.5 w-3.5" />
            <span>{queuedIds.includes('s2') ? 'Queued' : 'Queue Reply'}</span>
          </button>
        </div>
      ),
    },
    {
      alt: 'LinkedIn thread',
      app: 'LinkedIn',
      badge: '89% match',
      title: 'Track which replies drive signups',
      subtitle: 'Assisted Open · /r/ attribution',
      accentGradient:
        'linear-gradient(145deg, rgba(255,255,255,0.96) 0%, rgba(240,253,246,0.92) 100%)',
      mockup: (
        <div className="flex h-full flex-col justify-between p-5 text-left">
          <div>
            <div className="flex items-center justify-between">
              <span className="rounded-full bg-emerald-500/12 px-2.5 py-0.5 font-mono text-[10.5px] font-semibold text-emerald-700">
                LinkedIn
              </span>
              <span className="font-mono text-[10.5px] text-emerald-700">89% match</span>
            </div>
            <p className="mt-3 text-[15px] leading-snug font-medium text-[#17171C]">
              &ldquo;How do you know which social replies actually drive signups?&rdquo;
            </p>
            <div className="mt-3 rounded-xl border border-black/[0.06] bg-white/80 p-3 text-xs leading-relaxed text-[#5A5A66]">
              {tone === 'casual'
                ? 'we route each reply through a clean /r/ tracking link so we can see which threads convert.'
                : tone === 'builder'
                  ? 'Use a bot-filtered /r/ redirect per thread + a conversion webhook to attribute every signup.'
                  : 'Using lightweight /r/ tracking links showed us which 3 conversations drove 80% of signups.'}
            </div>
          </div>
          <button
            type="button"
            onClick={() => toggleQueued('s3')}
            className={`mt-4 inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-full py-2 text-xs font-medium transition-all ${
              queuedIds.includes('s3')
                ? 'bg-emerald-600 text-white'
                : 'bg-[#17171C] text-white hover:bg-black'
            }`}
          >
            <Check className="h-3.5 w-3.5" />
            <span>{queuedIds.includes('s3') ? 'Queued' : 'Queue Reply'}</span>
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="relative min-h-screen overflow-hidden pt-7 pb-20">
      {/* Soft Norva Ambient Aurora */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 opacity-65"
        style={{
          background:
            'radial-gradient(circle at 18% 12%, rgba(123, 92, 240, 0.14), transparent 42%), radial-gradient(circle at 84% 20%, rgba(196, 176, 250, 0.18), transparent 40%), radial-gradient(circle at 50% 88%, rgba(56, 189, 248, 0.08), transparent 45%)',
        }}
      />

      <div className="relative z-10 mx-auto max-w-[1220px] px-5 sm:px-6 md:px-10">
        {/* Draggable Top LiquidGlass Command Bar */}
        <div className="mb-8">
          <LiquidGlassCard
            shadowIntensity="sm"
            borderRadius="999px"
            glowIntensity="sm"
            blurIntensity="xl"
            draggable={true}
            className="liquid-glass-card px-4 py-2.5 select-none sm:px-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <a href="/" className="flex items-center gap-2.5">
                <img src="/logo.png" alt="Norva" className="h-7 w-7 object-contain" />
                <span className="text-[16px] font-semibold tracking-tight text-[#17171C]">
                  Norva
                </span>
                <span className="hidden h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500 sm:inline-block" />
              </a>

              <AnimatedTabs tabs={tabs} activeTab={tab} onChange={setTab} />

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setTab('account')}
                  className="liquid-glass-pill inline-flex cursor-pointer items-center gap-2 rounded-full py-1 pr-3 pl-1.5 text-xs font-medium text-[#17171C]"
                >
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#7B5CF0] text-[10.5px] font-semibold text-white">
                    {firstName.charAt(0).toUpperCase()}
                  </span>
                  <span className="hidden sm:inline">{firstName}</span>
                </button>
                <button
                  type="button"
                  onClick={handleSignOut}
                  aria-label="Sign out"
                  className="liquid-glass-pill inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-[#5A5A66] hover:text-[#17171C]"
                >
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </LiquidGlassCard>
        </div>

        {/* Clean Greeting + Glass Pill Numbers */}
        <div className="mb-8 flex flex-col justify-between gap-5 md:flex-row md:items-end">
          <div>
            <h1 className="text-[34px] leading-[1.06] font-medium tracking-tight text-[#17171C] sm:text-[44px]">
              Welcome,{' '}
              <span className="font-serif font-normal text-[#7B5CF0] italic">{firstName}.</span>
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {[
              { value: 27, label: 'signups', active: goal === 'waitlist' },
              { value: 14, label: 'downloads', active: goal === 'downloads' },
              { value: 18 + queuedIds.length, label: 'replies', active: false },
            ].map((s) => (
              <div
                key={s.label}
                className="liquid-glass-pill inline-flex items-baseline gap-2 rounded-full px-4 py-2"
              >
                <span
                  className={`font-serif text-[24px] leading-none ${
                    s.active ? 'text-[#7B5CF0]' : 'text-[#17171C]'
                  }`}
                >
                  {s.value}
                </span>
                <span className="text-xs font-medium text-[#5A5A66]">{s.label}</span>
              </div>
            ))}
          </div>
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={tab}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.22 }}
          >
            {tab === 'studio' && (
              <div className="space-y-8">
                {/* 21st.dev 3D CoverflowCarousel of Discovered Threads */}
                <SpotlightCard beam beamDuration={10} className="p-5 sm:p-7">
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <Sparkles className="h-4 w-4 text-[#7B5CF0]" />
                      <span className="text-sm font-medium text-[#17171C]">
                        Matched Conversations
                      </span>
                    </div>

                    {/* Live Tone Switcher */}
                    <div className="flex items-center gap-1 rounded-full bg-black/[0.04] p-1">
                      {(['casual', 'builder', 'warm'] as TonePresetId[]).map((t) => (
                        <button
                          key={t}
                          type="button"
                          onClick={() => setTone(t)}
                          className={`cursor-pointer rounded-full px-3 py-1 text-xs font-medium capitalize transition-all ${
                            tone === t
                              ? 'bg-white text-[#17171C] shadow-xs'
                              : 'text-[#5A5A66] hover:text-[#17171C]'
                          }`}
                        >
                          {t}
                        </button>
                      ))}
                    </div>
                  </div>

                  <CoverflowCarousel
                    slides={slides}
                    autoPlay={false}
                    cardWidth="340px"
                  />
                </SpotlightCard>

                {/* Bottom 21st.dev Bento: GlassFolder + NotificationStack */}
                <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
                  <SpotlightCard className="flex flex-col items-center justify-center p-6 sm:flex-row sm:justify-around lg:col-span-6">
                    <GlassFolder
                      label={`${productName} Kit`}
                      meta={`${days}d · ${goal}`}
                      tone="light"
                      art="dusk"
                      width={220}
                      files={[
                        { name: 'style_dna.json', meta: `${tone} tone` },
                        { name: 'product_facts', meta: productUrl },
                        { name: 'tracking_links', meta: '27 signups · 14 .dmg' },
                      ]}
                    />

                    <div className="mt-5 flex flex-col gap-2.5 sm:mt-0">
                      <div className="text-xs font-medium text-[#5A5A66]">Quick Goal</div>
                      <div className="flex flex-col gap-1.5">
                        {(['waitlist', 'downloads', 'custom'] as GoalType[]).map((g) => (
                          <button
                            key={g}
                            type="button"
                            onClick={() => setGoal(g)}
                            className={`cursor-pointer rounded-full px-4 py-1.5 text-left text-xs font-medium capitalize transition-all ${
                              goal === g
                                ? 'bg-[#17171C] text-white'
                                : 'liquid-glass-pill text-[#5A5A66] hover:text-[#17171C]'
                            }`}
                          >
                            {g}
                          </button>
                        ))}
                      </div>
                    </div>
                  </SpotlightCard>

                  <div className="lg:col-span-6">
                    <NotificationStack
                      notifications={LIVE_PINGS}
                      title="Live Results"
                      initialExpanded={true}
                    />
                  </div>
                </div>
              </div>
            )}

            {tab === 'campaign' && (
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                <SpotlightCard beam className="p-6 sm:p-7 lg:col-span-7">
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

                  {goal === 'custom' && (
                    <input
                      type="text"
                      value={customGoal}
                      onChange={(e) => setCustomGoal(e.target.value)}
                      className="mt-4 w-full rounded-xl border border-[#E8E6E1] bg-white/90 px-3.5 py-2 text-xs text-[#17171C] focus:border-[#7B5CF0] focus:outline-none"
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

                <SpotlightCard className="p-6 sm:p-7 lg:col-span-5">
                  <div className="text-sm font-medium text-[#17171C]">Train on your messages</div>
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
              </div>
            )}

            {tab === 'account' && (
              <SpotlightCard beam className="mx-auto max-w-[520px] p-6 sm:p-7">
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
