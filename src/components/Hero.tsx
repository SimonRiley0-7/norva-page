import { useEffect, useState, type FormEvent } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Check, CheckCircle2, Globe, Sparkles } from 'lucide-react';
import { BorderBeam } from './BorderBeam';

export function Hero() {
  const [email, setEmail] = useState('');
  const [productUrl, setProductUrl] = useState('');
  const [status, setStatus] = useState<'idle' | 'submitting' | 'joined' | 'error'>('idle');
  const [errorMsg, setErrorMsg] = useState('');
  const [waitlistCount, setWaitlistCount] = useState<number | null>(null);
  const [approvedDemo, setApprovedDemo] = useState(false);

  useEffect(() => {
    let active = true;
    fetch('/api/waitlist')
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { count?: number | null } | null) => {
        if (active && d && typeof d.count === 'number') {
          setWaitlistCount(d.count);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const handleWaitlistSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setStatus('error');
      setErrorMsg('Please enter a valid work email.');
      return;
    }

    setStatus('submitting');
    setErrorMsg('');
    try {
      const resp = await fetch('/api/waitlist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: cleanEmail,
          product_url: productUrl.trim() || null,
        }),
      });
      const json = (await resp.json().catch(() => ({}))) as {
        error?: string;
        count?: number | null;
        totalCount?: number | null;
      };
      if (!resp.ok) {
        setStatus('error');
        setErrorMsg(json.error || 'Could not join waitlist right now.');
        return;
      }
      setStatus('joined');
      const nextCount = json.totalCount ?? json.count;
      if (typeof nextCount === 'number') {
        setWaitlistCount(nextCount);
      } else if (waitlistCount !== null) {
        setWaitlistCount(waitlistCount + 1);
      }
    } catch {
      setStatus('error');
      setErrorMsg('Network error. Please try again.');
    }
  };

  return (
    <section className="relative overflow-hidden pt-24 pb-12 md:pt-32 md:pb-16">
      <div className="mx-auto max-w-[1320px] px-5 sm:px-6 md:px-10">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-10">
          {/* LEFT: Headline + Beta CTA (Above the fold on laptops) */}
          <div className="z-10 flex flex-col items-start text-left lg:col-span-5">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.05, duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              className="liquid-glass-pill mb-5 inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-[12.5px] font-medium text-[#17171C] select-none"
            >
              <Sparkles className="h-3.5 w-3.5 text-[#7B5CF0]" />
              <span>Waitlist open · Reddit, X &amp; LinkedIn</span>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
              className="mb-5 text-[36px] leading-[1.06] font-medium tracking-tight text-[#17171C] sm:text-[46px] lg:text-[50px]"
            >
              Find SaaS customers in the conversations{' '}
              <span className="font-serif font-normal text-[#7B5CF0] italic">
                they&apos;re having right now.
              </span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.18, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
              className="mb-6 max-w-[490px] text-[15.5px] leading-relaxed text-[#5A5A66] sm:text-[16.5px]"
            >
              Norva is a growth agent for SaaS founders. It finds fresh posts on Reddit, X and
              LinkedIn from people who have the problem you solve, drafts a helpful reply in your
              voice, and follows up when they answer. It only shares your waitlist link once
              they&apos;re interested. You approve everything before it posts.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.24, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
              className="mb-5 w-full max-w-[470px]"
            >
              {status === 'joined' ? (
                <div className="flex items-center gap-2.5 rounded-2xl border border-[#10B981]/30 bg-white/90 px-4 py-3.5 text-[14px] font-medium text-[#17171C] shadow-sm">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#10B981]" />
                  <span>
                    {productUrl.trim()
                      ? "You're on the waitlist! We'll send 5 fresh posts for your SaaS within 48 hours."
                      : "You're on the waitlist! We'll email you when your spot opens."}
                  </span>
                </div>
              ) : (
                <form
                  onSubmit={handleWaitlistSubmit}
                  className="flex w-full flex-col gap-2.5"
                >
                  <div className="flex w-full flex-col gap-2.5 sm:flex-row sm:items-center">
                    <input
                      id="hero-waitlist-input"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@yoursaas.com"
                      className="h-12 min-h-[48px] w-full rounded-full border border-[#E2DFD9] bg-white/95 px-5 py-3 text-[14.5px] text-[#17171C] placeholder-[#8E8E98] shadow-xs outline-none transition-all focus:border-[#7B5CF0] focus:ring-2 focus:ring-[#7B5CF0]/15 sm:flex-1"
                    />
                    <button
                      type="submit"
                      disabled={status === 'submitting'}
                      className="inline-flex h-12 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-full bg-[#17171C] px-6 text-[14.5px] font-medium text-white shadow-lg shadow-black/10 transition-all hover:bg-black active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <span>{status === 'submitting' ? 'Joining...' : 'Join the waitlist'}</span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="relative flex items-center">
                    <Globe className="pointer-events-none absolute left-4 h-4 w-4 text-[#8E8E98]" />
                    <input
                      type="text"
                      value={productUrl}
                      onChange={(e) => setProductUrl(e.target.value)}
                      placeholder="your SaaS URL (optional)"
                      aria-label="Your SaaS URL (optional)"
                      className="h-11 w-full rounded-full border border-[#E2DFD9] bg-white/85 pr-4 pl-10 text-[13.5px] text-[#17171C] placeholder-[#8E8E98] outline-none transition-all focus:border-[#7B5CF0] focus:ring-2 focus:ring-[#7B5CF0]/15"
                    />
                  </div>
                </form>
              )}

              {errorMsg && (
                <p className="mt-2 text-[12.5px] font-medium text-[#B91C1C]">{errorMsg}</p>
              )}

              <p className="mt-2.5 text-[12.5px] font-medium text-[#5A5A66]">
                Drop your SaaS URL and we&apos;ll send you 5 fresh posts from people who need it,
                free, within 48 hours.
              </p>
              <p className="mt-1 text-[12.5px] font-medium text-[#6B6B78]">
                {waitlistCount !== null && waitlistCount >= 25
                  ? `${waitlistCount} SaaS founders on the waitlist · Nothing posts without your approval`
                  : 'Nothing posts without your approval'}
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.32, duration: 0.5 }}
              className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[12.5px] font-medium text-[#6B6B78]"
            >
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-[#7B5CF0]" />
                Zero AI-Slop
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-[#7B5CF0]" />
                90m Human Pacing
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-[#7B5CF0]" />
                You approve every reply
              </span>
            </motion.div>
          </div>

          {/* RIGHT: Real Example Card (Post + Norva Draft + Approve) */}
          <motion.div
            initial={{ opacity: 0, y: 14, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-7"
          >
            <div className="liquid-glass-card relative overflow-hidden rounded-[26px] p-5 sm:rounded-[32px] sm:p-7">
              <BorderBeam duration={7} colorFrom="#7B5CF0" colorTo="#C4B0FA" />

              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-black/[0.06] pb-3.5">
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                    Lead · Explicit Demand
                  </span>
                  <span className="text-[12px] font-medium text-[#6B6B78]">
                    r/SaaS · 2h ago · 3 replies (Example)
                  </span>
                </div>
                <span className="font-mono text-[11px] text-[#7B5CF0]">Voice DNA match</span>
              </div>

              <div className="mt-4 rounded-2xl border border-black/[0.06] bg-white/80 p-4">
                <p className="text-[11.5px] font-semibold tracking-wide text-[#8E8E98] uppercase">
                  Found Post
                </p>
                <p className="mt-1.5 text-[14px] leading-relaxed text-[#17171C]">
                  &ldquo;Sitting at 15,000 unread emails across two shared inboxes and our ops team
                  still copies action items into spreadsheets by hand. Anyone recommend a tool
                  that handles this without breaking?&rdquo;
                </p>
              </div>

              <div className="mt-4 rounded-2xl border border-[#7B5CF0]/20 bg-[#7B5CF0]/[0.04] p-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11.5px] font-semibold tracking-wide text-[#7B5CF0] uppercase">
                    Norva Drafted Reply (Your Voice)
                  </p>
                  <span className="text-[11px] font-medium text-[#6B6B78]">No pitch until they reply</span>
                </div>
                <p className="mt-1.5 text-[14px] leading-relaxed text-[#17171C]">
                  shared inboxes break fast once two people start copying updates into sheets.
                  are those action items coming mostly from customer threads or internal handoffs?
                </p>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 pt-1">
                <span className="text-[12px] text-[#6B6B78]">
                  Nothing sends until you click Approve.
                </span>
                <button
                  type="button"
                  onClick={() => setApprovedDemo((v) => !v)}
                  className={`inline-flex cursor-pointer items-center gap-2 rounded-full px-5 py-2.5 text-[13px] font-medium transition-all ${
                    approvedDemo
                      ? 'bg-emerald-600 text-white shadow-sm'
                      : 'bg-[#17171C] text-white shadow-md shadow-black/10 hover:bg-black'
                  }`}
                >
                  {approvedDemo ? (
                    <>
                      <Check className="h-4 w-4" />
                      <span>Approved · Ready to Post</span>
                    </>
                  ) : (
                    <>
                      <span>Approve Reply</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </>
                  )}
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
