import { useEffect, useState, type FormEvent } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, CheckCircle2, Eye, EyeOff, Loader2, Lock, Mail, User } from 'lucide-react';
import { BorderBeam } from '../components/BorderBeam';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

function GoogleIcon() {
  return (
    <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  );
}

function GithubIcon() {
  return (
    <svg className="h-4 w-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 0C5.37 0 0 5.37 0 12c0 5.3 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 21.795 24 17.295 24 12c0-6.63-5.37-12-12-12Z" />
    </svg>
  );
}

export function LoginPage({ onSuccess }: { onSuccess: () => void }) {
  const [mode, setMode] = useState<'signin' | 'signup'>('signup');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [oauthLoading, setOauthLoading] = useState<'google' | 'github' | null>(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [confirmationSent, setConfirmationSent] = useState(false);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) onSuccess();
    });
  }, [onSuccess]);

  const handleOAuth = async (provider: 'google' | 'github') => {
    if (!supabase) {
      setErrorMsg('Supabase client is not configured (missing VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY).');
      return;
    }
    setOauthLoading(provider);
    setErrorMsg('');
    const { error } = await supabase.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo: `${window.location.origin}/app`,
      },
    });
    if (error) {
      setErrorMsg(error.message);
      setOauthLoading(null);
    }
  };

  const handleManualSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!supabase) {
      setErrorMsg('Supabase client is not configured (missing VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY).');
      return;
    }
    if (loading) return;

    setLoading(true);
    setErrorMsg('');

    try {
      if (mode === 'signup') {
        const trimmedName = fullName.trim();
        if (!trimmedName) {
          setErrorMsg('Please enter your name.');
          return;
        }
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: { full_name: trimmedName },
            emailRedirectTo: `${window.location.origin}/app`,
          },
        });
        if (error) {
          setErrorMsg(error.message);
          return;
        }
        if (data.session) {
          onSuccess();
        } else {
          setConfirmationSent(true);
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (error) {
          setErrorMsg(error.message);
          return;
        }
        onSuccess();
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="relative z-10 flex min-h-[84vh] items-center justify-center px-5 pt-28 pb-16">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="liquid-glass-card relative w-full max-w-[460px] overflow-hidden rounded-[32px] p-6 sm:p-9"
      >
        <BorderBeam duration={6} colorFrom="#7B5CF0" colorTo="#C4B0FA" />

        <div className="text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border border-black/[0.06] bg-white p-2 shadow-xs">
            <img src="/logo.png" alt="Norva" className="h-full w-full object-contain" />
          </div>
          <h1 className="text-[28px] leading-tight font-medium tracking-tight text-[#17171C]">
            {mode === 'signup' ? 'Create your ' : 'Welcome back to '}
            <span className="font-serif font-normal text-[#7B5CF0] italic">Norva</span>
          </h1>
          <p className="mt-1.5 text-[13.5px] text-[#5A5A66]">
            Sign in with Google, GitHub, or your email to open your founder workspace.
          </p>
        </div>

        {!isSupabaseConfigured && (
          <div className="mt-5 rounded-2xl border border-amber-500/25 bg-amber-500/10 p-3.5 text-xs text-amber-900">
            Add <code className="font-mono">VITE_SUPABASE_URL</code> and{' '}
            <code className="font-mono">VITE_SUPABASE_ANON_KEY</code> to <code className="font-mono">.env</code> and Vercel to enable auth.
          </div>
        )}

        {confirmationSent ? (
          <div className="mt-6 rounded-2xl border border-emerald-500/25 bg-emerald-500/10 p-5 text-center">
            <CheckCircle2 className="mx-auto h-7 w-7 text-emerald-600" />
            <h2 className="mt-2 text-base font-semibold text-[#17171C]">Check your email</h2>
            <p className="mt-1 text-xs leading-relaxed text-[#5A5A66]">
              We sent a confirmation link to <strong>{email}</strong>. Click it to continue to your
              Norva dashboard.
            </p>
          </div>
        ) : (
          <>
            {/* OAuth Buttons */}
            <div className="mt-6 grid grid-cols-2 gap-3">
              <button
                type="button"
                disabled={oauthLoading !== null}
                onClick={() => handleOAuth('google')}
                className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-2xl border border-black/[0.08] bg-white/90 px-4 py-2.5 text-[13.5px] font-medium text-[#17171C] shadow-2xs transition-all hover:bg-white disabled:opacity-60"
              >
                {oauthLoading === 'google' ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <GoogleIcon />
                )}
                <span>Google</span>
              </button>

              <button
                type="button"
                disabled={oauthLoading !== null}
                onClick={() => handleOAuth('github')}
                className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-2xl border border-black/[0.08] bg-white/90 px-4 py-2.5 text-[13.5px] font-medium text-[#17171C] shadow-2xs transition-all hover:bg-white disabled:opacity-60"
              >
                {oauthLoading === 'github' ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <GithubIcon />
                )}
                <span>GitHub</span>
              </button>
            </div>

            <div className="my-5 flex items-center gap-3 text-[11px] font-medium text-[#8E8E98]">
              <div className="h-px flex-1 bg-black/[0.07]" />
              <span>OR WITH EMAIL</span>
              <div className="h-px flex-1 bg-black/[0.07]" />
            </div>

            {/* Mode Switcher */}
            <div className="mb-4 grid grid-cols-2 rounded-full border border-black/[0.07] bg-[#FAF9F7] p-1">
              <button
                type="button"
                onClick={() => {
                  setMode('signup');
                  setErrorMsg('');
                }}
                className={`cursor-pointer rounded-full py-1.5 text-xs font-medium transition-all ${
                  mode === 'signup' ? 'bg-white text-[#17171C] shadow-xs' : 'text-[#5A5A66]'
                }`}
              >
                Create Account
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('signin');
                  setErrorMsg('');
                }}
                className={`cursor-pointer rounded-full py-1.5 text-xs font-medium transition-all ${
                  mode === 'signin' ? 'bg-white text-[#17171C] shadow-xs' : 'text-[#5A5A66]'
                }`}
              >
                Sign In
              </button>
            </div>

            <form onSubmit={handleManualSubmit} className="space-y-3.5">
              {mode === 'signup' && (
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#5A5A66]">
                    Your Name
                  </label>
                  <div className="flex items-center gap-2 rounded-xl border border-black/[0.08] bg-white/90 px-3.5 py-2.5 focus-within:border-[#7B5CF0]">
                    <User className="h-4 w-4 shrink-0 text-[#8E8E98]" />
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Shivam Wadatkar"
                      className="w-full bg-transparent text-sm text-[#17171C] placeholder:text-[#8E8E98] focus:outline-none"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="mb-1 block text-xs font-medium text-[#5A5A66]">Email</label>
                <div className="flex items-center gap-2 rounded-xl border border-black/[0.08] bg-white/90 px-3.5 py-2.5 focus-within:border-[#7B5CF0]">
                  <Mail className="h-4 w-4 shrink-0 text-[#8E8E98]" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@startup.com"
                    className="w-full bg-transparent text-sm text-[#17171C] placeholder:text-[#8E8E98] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[#5A5A66]">Password</label>
                <div className="flex items-center gap-2 rounded-xl border border-black/[0.08] bg-white/90 px-3.5 py-2.5 focus-within:border-[#7B5CF0]">
                  <Lock className="h-4 w-4 shrink-0 text-[#8E8E98]" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 6 characters"
                    className="w-full bg-transparent text-sm text-[#17171C] placeholder:text-[#8E8E98] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="cursor-pointer text-[#8E8E98] hover:text-[#17171C]"
                    aria-label="Toggle password visibility"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {errorMsg && (
                <p className="rounded-xl bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-700">
                  {errorMsg}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#17171C] px-5 py-3 text-sm font-medium text-white transition-all hover:bg-black disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>{mode === 'signup' ? 'Creating account...' : 'Signing in...'}</span>
                  </>
                ) : (
                  <>
                    <span>{mode === 'signup' ? 'Create Account' : 'Sign In'}</span>
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </form>
          </>
        )}
      </motion.div>
    </section>
  );
}
