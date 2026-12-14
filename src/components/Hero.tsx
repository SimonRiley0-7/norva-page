import { useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, CheckCircle2, Lock, Volume2, VolumeX } from 'lucide-react';
import { BorderBeam } from './BorderBeam';

export function Hero() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isMuted, setIsMuted] = useState(true);

  const toggleMute = () => {
    if (!videoRef.current) return;
    const next = !isMuted;
    videoRef.current.muted = next;
    setIsMuted(next);
  };

  const scrollToBeta = () => {
    document.getElementById('beta-waitlist')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setTimeout(() => document.getElementById('beta-email-input')?.focus(), 450);
  };

  const scrollToHowItWorks = () => {
    document.getElementById('how-it-works')?.scrollIntoView({ behavior: 'smooth' });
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
              <Lock className="h-3.5 w-3.5 text-[#7B5CF0]" />
              <span>Private Beta · Early Access for Founders</span>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
              className="mb-5 text-[38px] leading-[1.06] font-medium tracking-tight text-[#17171C] sm:text-[50px] lg:text-[56px]"
            >
              Find your first users{' '}
              <span className="font-serif font-normal text-[#7B5CF0] italic">
                while sounding like you.
              </span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.18, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
              className="mb-7 max-w-[460px] text-[16px] leading-relaxed text-[#5A5A66] sm:text-[17px]"
            >
              Tell Norva about your product and pick Waitlist Signups or App Downloads. Norva learns
              how you talk, answers real questions on Reddit, X, and LinkedIn, and counts every
              signup and download.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.24, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
              className="mb-6 flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:items-center"
            >
              <button
                type="button"
                onClick={scrollToBeta}
                className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#17171C] px-6 py-3.5 text-[14.5px] font-medium text-white shadow-lg shadow-black/10 transition-all hover:bg-black active:scale-[0.98] sm:w-auto"
              >
                <span>Join Beta Waitlist</span>
                <ArrowRight className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={scrollToHowItWorks}
                className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-[#E8E6E1] bg-white/80 px-5 py-3.5 text-[14.5px] font-medium text-[#17171C] backdrop-blur-md transition-all hover:bg-white active:scale-[0.98] sm:w-auto"
              >
                <span>See How It Works</span>
              </button>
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
                Waitlist &amp; .dmg/.exe Tracking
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
