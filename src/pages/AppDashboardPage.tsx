import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { motion } from 'framer-motion';
import type { User as SupabaseUser } from '@supabase/supabase-js';
import { ArrowRight, Loader2, Sparkles, User, X } from 'lucide-react';
import { BorderBeam } from '../components/BorderBeam';
import {
  OnboardingWizard,
  type OnboardingData,
} from '../components/onboarding/OnboardingWizard';
import GlassyDashboard from '../components/ui/glassy-dashboard';
import { supabase } from '../lib/supabase';
import {
  loadWorkspaceFromSupabase,
  saveOnboardingToSupabase,
  saveStyleRuleToSupabase,
} from '../lib/workspace';

interface ProfileRow {
  id: string;
  full_name: string | null;
  email: string | null;
  auth_provider: string | null;
  onboarding_completed: boolean;
  created_at: string;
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

  // Workspace Onboarding state (synced with Supabase + localStorage fallback)
  const [onboardingData, setOnboardingData] = useState<OnboardingData | null>(null);
  const [onboardingStep] = useState<1 | 2 | 3 | 4 | 5>(() => {
    const raw = new URLSearchParams(window.location.search).get('onboardingStep');
    const num = Number(raw);
    return num === 4 || num === 5 ? num : 1;
  });
  const [showOnboarding, setShowOnboarding] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return params.has('reddit') || params.has('onboardingStep');
  });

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

    const [{ data: prof }, workspace] = await Promise.all([
      supabase.from('profiles').select('*').eq('id', currentUser.id).maybeSingle(),
      loadWorkspaceFromSupabase(currentUser.id),
    ]);

    const fallbackName =
      prof?.full_name ||
      currentUser.user_metadata?.full_name ||
      currentUser.user_metadata?.name ||
      '';

    setNameInput(fallbackName);
    setProfile(prof ?? null);

    if (workspace) {
      setOnboardingData(workspace);
      setShowOnboarding(false);
    } else {
      setShowOnboarding(true);
    }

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

  const handleOnboardingComplete = async (data: OnboardingData) => {
    setOnboardingData(data);
    setShowOnboarding(false);
    if (user) {
      await saveOnboardingToSupabase(user.id, data);
    }
  };

  const handleSaveStyleRule = async (ruleText: string, threadRef?: string) => {
    if (!user) return;
    await saveStyleRuleToSupabase(user.id, ruleText, threadRef);
  };

  const handleSignOut = async () => {
    if (supabase) await supabase.auth.signOut();
    onRequireLogin();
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

  // STEP 0: FIRST-TIME NAME GATE
  if (needsNamePrompt) {
    return (
      <section className="relative z-10 flex min-h-screen items-center justify-center px-5 pt-20 pb-16">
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

  // WORKSPACE ONBOARDING WIZARD (runs automatically after name setup for new users)
  if (showOnboarding) {
    return (
      <OnboardingWizard
        userName={profile.full_name || 'Founder'}
        initialData={onboardingData ?? undefined}
        initialStep={onboardingStep}
        onComplete={handleOnboardingComplete}
      />
    );
  }

  return (
    <>
      <GlassyDashboard
        workspaceName={onboardingData?.productName || 'Norva'}
        panelFrost={18}
        initialTheme="light"
        userName={profile.full_name || 'Founder'}
        userEmail={profile.email || user.email || ''}
        authProvider={providerLabel}
        onEditName={() => {
          setNameInput(profile.full_name || '');
          setEditingName(true);
        }}
        onReopenOnboarding={() => setShowOnboarding(true)}
        onSaveStyleRule={handleSaveStyleRule}
        onSignOut={handleSignOut}
      />

      {editingName && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 px-5 backdrop-blur-xs"
          onClick={() => setEditingName(false)}
        >
          <div
            className="liquid-glass-card relative w-full max-w-[400px] rounded-[28px] p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-medium text-[#17171C]">Update your name</h2>
              <button
                type="button"
                onClick={() => setEditingName(false)}
                className="cursor-pointer rounded-full p-1 text-[#5A5A66] hover:text-[#17171C]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveName} className="mt-4 space-y-3">
              <input
                type="text"
                required
                autoFocus
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                className="w-full rounded-xl border border-[#7B5CF0] bg-white px-3.5 py-2.5 text-sm text-[#17171C] focus:outline-none"
              />
              {errorMsg && (
                <p className="rounded-xl bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-700">
                  {errorMsg}
                </p>
              )}
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingName(false)}
                  className="cursor-pointer rounded-full border border-[#E8E6E1] bg-white px-4 py-2 text-xs font-medium text-[#5A5A66]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingName}
                  className="cursor-pointer rounded-full bg-[#17171C] px-5 py-2 text-xs font-medium text-white"
                >
                  {savingName ? 'Saving...' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
