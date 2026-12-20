import { useEffect, useRef, useState, type FormEvent } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, CheckCircle2, Sparkles, Volume2, VolumeX } from 'lucide-react';
import { BorderBeam } from './BorderBeam';

export function Hero() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isMuted, setIsMuted] = useState(true);
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<'idle' | 'submitting' | 'joined' | 'error'>('idle');
  const [errorMsg, setErrorMsg] = useState('');
  const [waitlistCount, setWaitlistCount] = useState<number | null>(null);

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

  const toggleMute = () => {
    if (!videoRef.current) return;
    const next = !isMuted;
    videoRef.current.muted = next;
    setIsMuted(next);
  };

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
        body: JSON.stringify({ email: cleanEmail }),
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
                  <span>You&apos;re on the waitlist! We&apos;ll email you when your spot opens.</span>
                </div>
              ) : (
                <form
                  onSubmit={handleWaitlistSubmit}
                  className="flex w-full flex-col gap-2.5 sm:flex-row sm:items-center"
                >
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
                </form>
              )}

              {errorMsg && (
                <p className="mt-2 text-[12.5px] font-medium text-[#B91C1C]">{errorMsg}</p>
              )}

              <p className="mt-2.5 text-[12.5px] font-medium text-[#6B6B78]">
                Email only. No card.
              </p>
              <p className="mt-1 text-[12.5px] font-medium text-[#5A5A66]">
                {waitlistCount !== null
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

          {/* RIGHT: Product Video Showcase (Above the fold alongside Hero copy) */}
          <motion.div
            initial={{ opacity: 0, y: 14, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-7"
          >
            <div className="liquid-glass-card relative overflow-hidden rounded-[26px] p-2 sm:rounded-[32px] sm:p-2.5">
              <BorderBeam duration={7} colorFrom="#7B5CF0" colorTo="#C4B0FA" />

              <div className="relative aspect-video w-full overflow-hidden rounded-[20px] bg-[#0B0D16] sm:rounded-[24px]">
                <video
                  ref={videoRef}
                  src="/NORVA-Prism.mp4"
                  autoPlay
                  muted
                  loop
                  playsInline
                  preload="metadata"
                  className="h-full w-full object-cover"
                />

                <div className="pointer-events-none absolute top-3.5 left-3.5 inline-flex items-center gap-2 rounded-full border border-white/20 bg-black/45 px-3 py-1 text-[11.5px] font-medium text-white backdrop-blur-md">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#7B5CF0]" />
                  <span>Product Preview</span>
                </div>

                <button
                  type="button"
                  onClick={toggleMute}
                  className="absolute right-3.5 bottom-3.5 inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/25 bg-black/55 px-3.5 py-1.5 text-[12px] font-medium text-white backdrop-blur-md transition-colors hover:bg-black/75"
                >
                  {isMuted ? (
                    <>
                      <VolumeX className="h-3.5 w-3.5" />
                      <span>Unmute</span>
                    </>
                  ) : (
                    <>
                      <Volume2 className="h-3.5 w-3.5 text-[#C4B0FA]" />
                      <span>Sound On</span>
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
