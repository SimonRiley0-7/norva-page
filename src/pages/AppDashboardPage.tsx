import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { motion } from 'framer-motion';
import type { User as SupabaseUser } from '@supabase/supabase-js';
import {
  ArrowRight,
  CheckCircle2,
  Edit3,
  Loader2,
  LogOut,
  Mail,
  MessageSquare,
  ShieldCheck,
  Sparkles,
  User,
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

export function AppDashboardPage({ onRequireLogin }: { onRequireLogin: () => void }) {
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<SupabaseUser | null>(null);
  const [profile, setProfile] = useState<ProfileRow | null>(null);

  // First-time / edit name state
  const [nameInput, setNameInput] = useState('');
  const [savingName, setSavingName] = useState(false);
  const [editingName, setEditingName] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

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
              <label className="mb-1.5 block text-xs font-medium text-[#5A5A66]">
                Your Name
              </label>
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

  // SAMPLE DASHBOARD WITH CAPTURED DETAILS
  return (
    <section className="relative z-10 mx-auto max-w-[1160px] px-5 pt-28 pb-20 sm:px-6">
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="liquid-glass-pill mb-2 inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-mono text-[11px] font-medium text-emerald-700">
            <CheckCircle2 className="h-3.5 w-3.5" />
            <span>Signed In · {providerLabel}</span>
          </div>
          <h1 className="text-[32px] leading-tight font-medium tracking-tight text-[#17171C] sm:text-[40px]">
            Welcome,{' '}
            <span className="font-serif font-normal text-[#7B5CF0] italic">
              {profile.full_name}
            </span>
          </h1>
        </div>

        <button
          type="button"
          onClick={handleSignOut}
          className="inline-flex cursor-pointer items-center gap-1.5 self-start rounded-full bg-[#17171C] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-black sm:self-center"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span>Sign Out</span>
        </button>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Account Details Card (Captured on Sign Up / First Sign In) */}
        <div className="liquid-glass-card relative overflow-hidden rounded-[28px] p-6 lg:col-span-5">
          <BorderBeam duration={7} colorFrom="#7B5CF0" colorTo="#C4B0FA" />

          <div className="flex items-center justify-between border-b border-black/[0.06] pb-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#7B5CF0]/12 text-[#7B5CF0]">
                <User className="h-5 w-5" />
              </div>
              <div>
                <div className="text-sm font-semibold text-[#17171C]">Your Account Details</div>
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
                <dd className="font-medium text-[#17171C]">{profile.email || user.email}</dd>
              </div>
              <div className="liquid-glass-stage flex items-center justify-between rounded-xl px-4 py-2.5">
                <dt className="text-xs text-[#5A5A66]">Auth Provider</dt>
                <dd className="rounded-full bg-[#7B5CF0]/12 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#7B5CF0]">
                  {providerLabel}
                </dd>
              </div>
              <div className="liquid-glass-stage flex items-center justify-between rounded-xl px-4 py-2.5">
                <dt className="text-xs text-[#5A5A66]">User ID</dt>
                <dd className="max-w-[180px] truncate font-mono text-[11px] text-[#8E8E98]">
                  {user.id}
                </dd>
              </div>
            </dl>
          )}
        </div>

        {/* Sample Workspace Preview Cards */}
        <div className="space-y-5 lg:col-span-7">
          <div className="liquid-glass-card rounded-[28px] p-6">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] font-semibold tracking-wider text-[#7B5CF0] uppercase">
                Sample Dashboard Preview
              </span>
              <span className="rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                Ready for Onboarding
              </span>
            </div>

            <h2 className="mt-2 text-xl font-semibold text-[#17171C]">
              Next: Connect your product &amp; messaging style
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-[#5A5A66]">
              Your account is set up. Next, you&apos;ll add your product URL, pick your goal
              (Waitlist Signups, App Downloads, or Custom), and review helpful Q&amp;A drafts.
            </p>

            <div className="mt-5 grid gap-3 sm:grid-cols-3">
              <div className="liquid-glass-stage rounded-2xl p-4">
                <Sparkles className="h-4 w-4 text-[#7B5CF0]" />
                <div className="mt-2 text-xs font-semibold text-[#17171C]">Messaging Style</div>
                <div className="mt-0.5 text-[11.5px] text-[#5A5A66]">1-click preset or import</div>
              </div>
              <div className="liquid-glass-stage rounded-2xl p-4">
                <MessageSquare className="h-4 w-4 text-[#7B5CF0]" />
                <div className="mt-2 text-xs font-semibold text-[#17171C]">Approval Queue</div>
                <div className="mt-0.5 text-[11.5px] text-[#5A5A66]">Reddit · X · LinkedIn</div>
              </div>
              <div className="liquid-glass-stage rounded-2xl p-4">
                <ShieldCheck className="h-4 w-4 text-[#7B5CF0]" />
                <div className="mt-2 text-xs font-semibold text-[#17171C]">90m Safe Pacing</div>
                <div className="mt-0.5 text-[11.5px] text-[#5A5A66]">Zero bulk spam</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
