import { Zap } from 'lucide-react';
import { CoverflowCarousel } from '@/components/ui/coverflow-carousel';

const WORKFLOW_SLIDES = [
  {
    src: 'https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=900&q=80',
    alt: 'Messaging Style Onboarding',
    app: 'Writing Style Engine',
    tag: 'Step 01 · Style Fingerprint',
    badge: 'Zero Fact Leakage',
    title: 'Product & Messaging Style',
    subtitle: 'Ingests verified key_facts + Reddit comments, WhatsApp .txt, or X tweets.js archive.',
  },
  {
    src: 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=900&q=80',
    alt: 'Goal Selection',
    app: 'Campaign Objective',
    tag: 'Step 02 · Conversion Goal',
    badge: 'Waitlist or Downloads',
    title: 'Waitlist vs. App Downloads',
    subtitle: 'Route qualified mentions to a tracked waitlist URL or macOS/Windows installer.',
  },
  {
    src: 'https://images.unsplash.com/photo-1506784365847-bbad939e9335?auto=format&fit=crop&w=900&q=80',
    alt: 'Platform & Duration Pacing',
    app: 'Pacing Scheduler',
    tag: 'Step 03 · 90m Human Gap',
    badge: 'Max 3 Replies / Day',
    title: 'Platform & Duration Pacing',
    subtitle: 'Select Reddit, X, or LinkedIn for 3–30 days with Conservative anti-ban spacing.',
  },
  {
    src: 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=900&q=80',
    alt: 'T&C-Safe Q&A Engagement',
    app: 'Approval Queue',
    tag: 'Step 04 · answers_question',
    badge: '1-Click Approve',
    title: 'T&C-Safe Human Q&A',
    subtitle: 'Checks subreddit rules & karma, answers the user’s question first, zero AI-slop.',
  },
  {
    src: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=900&q=80',
    alt: 'Waitlist Attribution',
    app: 'POST /api/conversions',
    tag: 'Step 05 · x-norva-secret',
    badge: 'Bot-Filtered /r/',
    title: 'Waitlist Signup Tracking',
    subtitle: 'Filters preview crawlers on /r/<ref> and logs server-verified waitlist signups.',
  },
  {
    src: 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?auto=format&fit=crop&w=900&q=80',
    alt: 'App Download Tracking',
    app: 'macOS & Windows',
    tag: 'Step 06 · .dmg & .exe',
    badge: 'OS Breakdown',
    title: 'App Download Attribution',
    subtitle: 'Tracks real macOS (.dmg) vs. Windows (.exe) installer downloads per thread.',
  },
];

export function WorkflowsSection() {
  return (
    <section
      id="workflows"
      className="relative overflow-hidden border-t border-[#E8E6E1]/80 bg-[#FAF9F7] py-20 md:py-28"
    >
      <div
        className="pointer-events-none absolute top-1/2 left-1/2 h-[550px] w-[900px] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-35 blur-3xl"
        style={{
          background: 'radial-gradient(circle, rgba(123, 92, 240, 0.14) 0%, rgba(250, 249, 247, 0) 70%)',
        }}
      />

      <div className="relative z-10 mx-auto w-full max-w-[1720px] px-4 sm:px-6 md:px-10">
        <div className="mx-auto mb-10 max-w-[760px] text-center">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#E8E6E1] bg-white px-3.5 py-1.5 font-mono text-[12px] tracking-wider text-[#7B5CF0] uppercase shadow-xs">
            <Zap className="h-3.5 w-3.5" />
            <span>6-Step Growth Pipeline</span>
          </div>

          <h2 className="mb-4 text-[34px] leading-[1.12] font-medium tracking-tight text-[#17171C] sm:text-[44px] md:text-[50px]">
            From onboarding to verified signups.
          </h2>
          <p className="text-[16px] text-[#5A5A66]">
            Swipe or click through each stage of how Norva discovers, drafts, and attributes users.
          </p>
        </div>

        <div className="relative w-full py-4">
          <CoverflowCarousel
            slides={WORKFLOW_SLIDES}
            autoPlay={true}
            autoPlayInterval={3000}
            rotate={36}
            depth={0.58}
            perspective={3.2}
            falloff={0.56}
            cardWidth="min(calc(100vw - 48px), clamp(250px, 28vw, 420px))"
            gap={0.07}
            loop={true}
            showCaption={true}
            showPagination={true}
            showNavigation={true}
            className="w-full"
            cardClassName="shadow-2xl border border-white/80 ring-1 ring-black/5"
          />
        </div>
      </div>
    </section>
  );
}
