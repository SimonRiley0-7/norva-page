import { motion } from 'framer-motion';
import { ArrowRight, CheckCircle2, Lock } from 'lucide-react';

export function Hero() {
  const scrollToBeta = () => {
    document.getElementById('beta-waitlist')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setTimeout(() => document.getElementById('beta-email-input')?.focus(), 450);
  };

  const scrollToWorkflows = () => {
    document.getElementById('workflows')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <section className="relative overflow-hidden pt-28 pb-12 md:pt-36 md:pb-16">
      <div className="mx-auto max-w-[960px] px-6 text-center md:px-10">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="liquid-glass-pill mb-7 inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-[13px] font-medium text-[#17171C] select-none"
        >
          <Lock className="h-3.5 w-3.5 text-[#7B5CF0]" />
          <span>Private Beta · Early Access for Founders</span>
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.12, duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
          className="mx-auto mb-6 max-w-[820px] text-[40px] leading-[1.06] font-medium tracking-tight text-[#17171C] sm:text-[58px] md:text-[66px]"
        >
          Find your first users{' '}
          <span className="font-serif font-normal text-[#7B5CF0] italic">
            while sounding like you.
          </span>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2, duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
          className="mx-auto mb-9 max-w-[600px] text-[16px] leading-relaxed text-[#5A5A66] sm:text-[18.5px]"
        >
          Tell Norva about your product and pick your goal—Waitlist Signups or App Downloads. Norva
          learns how you talk, answers real questions on Reddit, X, and LinkedIn, and counts every
          signup and download.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.28, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          className="mb-8 flex flex-wrap items-center justify-center gap-3.5"
        >
          <button
            type="button"
            onClick={scrollToBeta}
            className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-full bg-[#17171C] px-7 py-3.5 text-[14.5px] font-medium text-white shadow-lg shadow-black/10 transition-all hover:bg-black active:scale-[0.98]"
          >
            <span>Join Beta Waitlist</span>
            <ArrowRight className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={scrollToWorkflows}
            className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-full border border-[#E8E6E1] bg-white/80 px-6 py-3.5 text-[14.5px] font-medium text-[#17171C] backdrop-blur-md transition-all hover:bg-white active:scale-[0.98]"
          >
            <span>See How It Works</span>
          </button>
        </motion.div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4, duration: 0.5 }}
          className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-[13px] font-medium text-[#6B6B78]"
        >
          <span className="inline-flex items-center gap-1.5">
            <CheckCircle2 className="h-3.5 w-3.5 text-[#7B5CF0]" />
            Sounds Like You (Zero AI-Slop)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <CheckCircle2 className="h-3.5 w-3.5 text-[#7B5CF0]" />
            90m Pacing &amp; Subreddit Rules
          </span>
          <span className="inline-flex items-center gap-1.5">
            <CheckCircle2 className="h-3.5 w-3.5 text-[#7B5CF0]" />
            Real Waitlist &amp; .dmg/.exe Tracking
          </span>
        </motion.div>
      </div>
    </section>
  );
}
