import { Sparkles } from 'lucide-react';
import { FeatureSteps } from '@/components/ui/feature-section';

export function IntentToActionSection() {
  const pipelineFeatures = [
    {
      step: 'Step 01',
      title: 'Tell Norva about your product',
      content: 'Share your product details and let Norva learn how you talk from your past messages and posts.',
      image:
        'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?q=80&w=1200&auto=format&fit=crop',
      badge: 'Your Writing Style',
      metric: 'Sounds like you',
    },
    {
      step: 'Step 02',
      title: 'Pick your goal & platforms',
      content: 'Choose Waitlist Signups or App Downloads, then select Reddit, X, or LinkedIn for 3–30 days.',
      image:
        'https://images.unsplash.com/photo-1634017839464-5c339ebe3cb4?q=80&w=1200&auto=format&fit=crop',
      badge: 'Goal & Pacing',
      metric: 'Max 3/Day',
    },
    {
      step: 'Step 03',
      title: 'Answer real questions first',
      content: 'Norva checks community rules, drafts a helpful Q&A reply the way you talk, and waits for your 1-click approval.',
      image:
        'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?q=80&w=1200&auto=format&fit=crop',
      badge: 'Human-First Q&A',
      metric: 'Zero AI-Slop',
    },
    {
      step: 'Step 04',
      title: 'Count real waitlist signups',
      content: 'See exactly how many people clicked through and joined your SaaS waitlist from each thread.',
      image:
        'https://images.unsplash.com/photo-1551288049-bebda4e38f71?q=80&w=1200&auto=format&fit=crop',
      badge: 'Real Results',
      metric: 'Waitlist Signups',
    },
  ];

  return (
    <section
      id="how-it-works"
      className="relative overflow-hidden border-t border-[#E8E6E1]/80 bg-[#FAF9F7] py-20 md:py-28"
    >
      <div className="relative z-10 mx-auto max-w-[1240px] px-6 md:px-10">
        <div className="mb-12 max-w-[700px] text-left sm:mb-14">
          <div className="liquid-glass-pill mb-4 inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 font-mono text-[12px] tracking-wider text-[#7B5CF0] uppercase">
            <Sparkles className="h-3.5 w-3.5" />
            <span>How Norva Works</span>
          </div>

          <h2 className="mb-4 text-[34px] leading-[1.12] font-medium tracking-tight text-[#17171C] sm:text-[42px] md:text-[48px]">
            From your product idea to{' '}
            <span className="font-serif font-normal text-[#7B5CF0] italic">real users.</span>
          </h2>

          <p className="text-[17px] leading-relaxed text-[#5A5A66] sm:text-[18px]">
            No spam blasts, no fake engagement—just helpful answers written the way you actually talk that bring
            real waitlist signups and app downloads.
          </p>
        </div>

        <div className="liquid-glass-card relative overflow-hidden rounded-[36px] p-2 sm:p-6 md:p-8">
          <FeatureSteps
            features={pipelineFeatures}
            className="p-2 sm:p-4 md:p-6"
            autoPlayInterval={3800}
            imageHeight="h-[320px] sm:h-[380px] md:h-[420px]"
          />
        </div>
      </div>
    </section>
  );
}
