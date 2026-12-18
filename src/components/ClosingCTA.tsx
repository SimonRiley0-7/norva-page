import { useEffect, useState, type FormEvent } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight, CheckCircle2, Globe, Loader2, Sparkles } from 'lucide-react';
import { BorderBeam } from './BorderBeam';

export function ClosingCTA() {
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [waitlistCount, setWaitlistCount] = useState<number | null>(null);

  const [productUrl, setProductUrl] = useState('');
  const [goal, setGoal] = useState('Waitlist Signups');
  const [savingDetails, setSavingDetails] = useState(false);
  const [detailsSaved, setDetailsSaved] = useState(false);

  useEffect(() => {
    fetch('/api/waitlist')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && typeof data.count === 'number') {
          setWaitlistCount(data.count);
        }
      })
      .catch(() => {});
  }, []);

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
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        setErrorMsg(data.error || 'Could not save your email. Please try again.');
        return;
      }

      if (typeof data.totalCount === 'number') {
        setWaitlistCount(data.totalCount);
      } else if (waitlistCount !== null) {
        setWaitlistCount((c) => (c ?? 0) + 1);
      }
      setSubmitted(true);
    } catch {
      setErrorMsg('Network error while joining the waitlist. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveDetails = async (e: FormEvent) => {
    e.preventDefault();
    if (savingDetails) return;
    setSavingDetails(true);
    try {
      await fetch('/api/waitlist', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.trim(),
          product_url: productUrl.trim() || null,
          goal: goal.trim() || null,
        }),
      }).catch(() => {});
      setDetailsSaved(true);
    } finally {
      setSavingDetails(false);
    }
  };

  return (
    <section id="beta-waitlist" className="relative z-10 py-20 md:py-28">
      <div className="mx-auto max-w-[1040px] px-6 md:px-10">
        <div className="liquid-glass-card relative overflow-hidden rounded-[36px] px-6 py-14 text-center sm:px-12 sm:py-16">
          <BorderBeam duration={6} colorFrom="#7B5CF0" colorTo="#C4B0FA" />

          <div className="pointer-events-none absolute top-0 left-1/2 h-[300px] w-[520px] -translate-x-1/2 rounded-full bg-[#7B5CF0]/12 blur-[100px]" />

          <div className="relative mb-6 flex justify-center">
            <div className="liquid-glass-pill flex h-16 w-16 items-center justify-center rounded-2xl p-3">
              <img src="/logo.png" alt="Norva" className="h-full w-full object-contain" />
            </div>
          </div>

          <div className="liquid-glass-pill mb-4 inline-flex items-center gap-2 rounded-full px-3.5 py-1 text-[12px] font-medium text-[#7B5CF0]">
            <Sparkles className="h-3.5 w-3.5" />
            <span>
              {waitlistCount !== null
                ? `Private Beta · ${waitlistCount} founders joined`
                : 'Private Beta · Early Access'}
            </span>
          </div>

          <h2 className="mx-auto max-w-[680px] text-[34px] leading-[1.08] font-medium tracking-tight text-[#17171C] sm:text-[48px]">
            Get early access to{' '}
            <span className="font-serif font-normal text-[#7B5CF0] italic">Norva Beta.</span>
          </h2>

          <p className="mx-auto mt-4 max-w-[520px] text-[15.5px] leading-relaxed text-[#5A5A66]">
            Instagram Pilot is live now. X, LinkedIn &amp; Reddit are coming soon — join the waitlist
            for early access as we open those channels.
          </p>

          <div className="mx-auto mt-8 max-w-[520px]">
            <AnimatePresence mode="wait">
              {submitted ? (
                <motion.div
                  key="success"
                  initial={{ opacity: 0, y: 8, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                  className="rounded-[26px] border border-black/[0.07] bg-white/90 p-5 text-left shadow-[0_18px_45px_-14px_rgba(23,23,28,0.12)] backdrop-blur-xl sm:p-6"
                >
                  {/* Clean Confirmation Header */}
                  <div className="flex items-start gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-500/12 text-emerald-600">
                      <CheckCircle2 className="h-5 w-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-[15px] font-semibold text-[#17171C]">
                        You&apos;re on the Norva Beta list
                      </div>
                      <p className="mt-0.5 text-[13px] text-[#5A5A66]">
                        We&apos;ll send your invite to{' '}
                        <span className="font-medium text-[#17171C]">{email}</span>.
                      </p>
                    </div>
                  </div>

                  {/* Optional Post-Signup Qualification */}
                  {detailsSaved ? (
                    <div className="mt-5 flex items-center gap-2 rounded-2xl border border-emerald-500/20 bg-emerald-500/[0.07] px-4 py-3 text-[13px] font-medium text-emerald-800">
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                      <span>Saved — we&apos;ll prioritize your invite!</span>
                    </div>
                  ) : (
                    <form
                      onSubmit={handleSaveDetails}
                      className="mt-5 space-y-4 border-t border-black/[0.06] pt-4"
                    >
                      <div>
                        <label className="mb-1.5 block text-[12px] font-medium text-[#5A5A66]">
                          Startup / Product URL <span className="text-[#8E8E98]">(optional)</span>
                        </label>
                        <div className="flex items-center gap-2 rounded-xl border border-black/[0.08] bg-[#FAF9F7] px-3.5 py-2.5 focus-within:border-[#7B5CF0] focus-within:bg-white">
                          <Globe className="h-4 w-4 shrink-0 text-[#8E8E98]" />
                          <input
                            type="url"
                            value={productUrl}
                            onChange={(e) => setProductUrl(e.target.value)}
                            placeholder="https://yourproduct.com"
                            className="w-full bg-transparent text-[13.5px] text-[#17171C] placeholder:text-[#8E8E98] focus:outline-none"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="mb-1.5 block text-[12px] font-medium text-[#5A5A66]">
                          Primary Goal <span className="text-[#8E8E98]">(pick or type your own)</span>
                        </label>
                        <div className="mb-2 flex flex-wrap gap-1.5">
                          {['Waitlist Signups', 'App Downloads'].map((preset) => (
                            <button
                              key={preset}
                              type="button"
                              onClick={() => setGoal(preset)}
                              className={`cursor-pointer rounded-full px-3 py-1 text-[12px] font-medium transition-all ${
                                goal === preset
                                  ? 'bg-[#17171C] text-white'
                                  : 'border border-black/[0.08] bg-[#FAF9F7] text-[#5A5A66] hover:text-[#17171C]'
                              }`}
                            >
                              {preset}
                            </button>
                          ))}
                        </div>
                        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
                          <input
                            type="text"
                            value={goal}
                            onChange={(e) => setGoal(e.target.value)}
                            placeholder="e.g. Waitlist Signups, Mac .dmg downloads, Beta feedback..."
                            className="flex-1 rounded-xl border border-black/[0.08] bg-[#FAF9F7] px-3.5 py-2.5 text-[13.5px] text-[#17171C] placeholder:text-[#8E8E98] focus:border-[#7B5CF0] focus:bg-white focus:outline-none"
                          />
                          <button
                            type="submit"
                            disabled={savingDetails}
                            className="inline-flex w-full shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-full bg-[#17171C] px-5 py-2.5 text-[13px] font-medium text-white transition-all hover:bg-black disabled:opacity-60 sm:w-auto"
                          >
                            <span>{savingDetails ? 'Saving...' : 'Save Details'}</span>
                            <ArrowRight className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </form>
                  )}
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
                    className="inline-flex w-full shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#17171C] px-5 py-3 text-[14px] font-medium text-white transition-all hover:bg-black disabled:opacity-60 sm:w-auto sm:rounded-full"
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
