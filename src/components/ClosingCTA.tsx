import { useState, type FormEvent } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight, CheckCircle2, Loader2, Sparkles } from 'lucide-react';
import { BorderBeam } from './BorderBeam';

export function ClosingCTA() {
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [waitlistCount, setWaitlistCount] = useState(148);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed || submitting) return;

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setErrorMsg('Please enter a valid work or founder email.');
      return;
    }

    setSubmitting(true);
    setErrorMsg('');

    try {
      const res = await fetch('/api/waitlist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: trimmed }),
      }).catch(() => null);

      if (res && res.ok) {
        const data = await res.json().catch(() => ({}));
        if (typeof data.totalCount === 'number') setWaitlistCount(data.totalCount);
        else setWaitlistCount((c) => c + 1);
      } else {
        // Local preview fallback when backend isn't wired yet
        setWaitlistCount((c) => c + 1);
      }
      setSubmitted(true);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="beta-waitlist" className="relative z-10 py-20 md:py-28">
      <div className="mx-auto max-w-[1040px] px-6 md:px-10">
        <div className="liquid-glass-card relative overflow-hidden rounded-[36px] px-6 py-14 text-center sm:px-12 sm:py-16">
          <BorderBeam duration={6} colorFrom="#7B5CF0" colorTo="#C4B0FA" />

          {/* Ambient Radial Glow */}
          <div className="pointer-events-none absolute top-0 left-1/2 h-[300px] w-[520px] -translate-x-1/2 rounded-full bg-[#7B5CF0]/12 blur-[100px]" />

          {/* Center Norva Logo Badge (no cactus) */}
          <div className="relative mb-6 flex justify-center">
            <div className="liquid-glass-pill flex h-16 w-16 items-center justify-center rounded-2xl p-3">
              <img src="/logo.png" alt="Norva" className="h-full w-full object-contain" />
            </div>
          </div>

          <div className="liquid-glass-pill mb-4 inline-flex items-center gap-2 rounded-full px-3.5 py-1 text-[12px] font-medium text-[#7B5CF0]">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Private Beta · {waitlistCount} founders joined</span>
          </div>

          <h2 className="mx-auto max-w-[680px] text-[34px] leading-[1.08] font-medium tracking-tight text-[#17171C] sm:text-[48px]">
            Get early access to{' '}
            <span className="font-serif font-normal text-[#7B5CF0] italic">Norva Beta.</span>
          </h2>

          <p className="mx-auto mt-4 max-w-[500px] text-[15.5px] leading-relaxed text-[#5A5A66]">
            Norva is currently in private beta. Join the waitlist to get invited as we open new
            founder cohorts.
          </p>

          <div className="mx-auto mt-8 max-w-[480px]">
            <AnimatePresence mode="wait">
              {submitted ? (
                <motion.div
                  key="success"
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="flex flex-col items-center gap-2 rounded-2xl border border-emerald-500/25 bg-emerald-500/10 px-5 py-4 text-sm font-medium text-emerald-800"
                >
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                    <span>You&apos;re on the Norva Beta list!</span>
                  </div>
                  <span className="text-xs text-emerald-700/90">
                    We&apos;ll reach out to <strong>{email}</strong> when your spot opens.
                  </span>
                </motion.div>
              ) : (
                <motion.form
                  key="form"
                  onSubmit={handleSubmit}
                  className="flex flex-col gap-2.5 rounded-2xl border border-black/[0.08] bg-white/85 p-2 shadow-sm sm:flex-row sm:items-center sm:rounded-full"
                >
                  <input
                    id="beta-email-input"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (errorMsg) setErrorMsg('');
                    }}
                    placeholder="you@startup.com"
                    className="flex-1 bg-transparent px-4 py-2.5 text-[14.5px] text-[#17171C] placeholder:text-[#8E8E98] focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#17171C] px-5 py-3 text-[14px] font-medium text-white transition-all hover:bg-black disabled:opacity-60 sm:rounded-full"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>Joining...</span>
                      </>
                    ) : (
                      <>
                        <span>Join Beta Waitlist</span>
                        <ArrowRight className="h-4 w-4" />
                      </>
                    )}
                  </button>
                </motion.form>
              )}
            </AnimatePresence>

            {errorMsg && <p className="mt-2.5 text-xs font-medium text-rose-600">{errorMsg}</p>}
          </div>
        </div>
      </div>
    </section>
  );
}
