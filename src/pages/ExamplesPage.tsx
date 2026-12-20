import { ArrowRight, CheckCircle2, Sparkles } from 'lucide-react';

interface ExamplesPageProps {
  onJoinBeta: () => void;
}

export function ExamplesPage({ onJoinBeta }: ExamplesPageProps) {
  const examples = [
    {
      platform: 'Reddit (r/freelance)',
      goal: 'Waitlist Goal',
      postFound: '"How do I chase a late payment without sounding rude?"',
      voiceDna: 'Casual, direct, zero-fluff, no emojis.',
      reply:
        '"always assume they just missed it, not that they\'re dodging you. i usually send: \'hey [name], bumping invoice #42 in case it got buried — does friday still work?\' actually built a tiny reminder tool that sends these automatically if you want to test it."',
      result: 'Helpful Reply Sent · 1 Waitlist Signup Attributed',
    },
    {
      platform: 'X (Twitter)',
      goal: 'App Download Goal',
      postFound:
        '"Anyone know a lightweight macOS tool to organize messy screenshots by project?"',
      voiceDna: 'Short sentences, builder-to-builder, lowercase.',
      reply:
        '"macos smart folders work okay for basic rules, or if you want content-based sorting we\'re building norva to auto-sort local folders without uploading files. happy to send the .dmg if you want to try."',
      result: 'Assisted Open · macOS .dmg Download Tracked',
    },
    {
      platform: 'LinkedIn',
      goal: 'Early B2B Discovery',
      postFound:
        '"Spent 3 hours manually replying to onboarding questions from beta users. Need a better workflow."',
      voiceDna: 'Warm, concise, professional.',
      reply:
        '"We ran into the exact same bottleneck during our first cohort. Turning repeat questions into a lightweight FAQ + trigger-based follow-ups helped us keep up with every reply. Happy to share the setup if useful!"',
      result: 'Human Review Approved · Conversation Started',
    },
  ];

  return (
    <section className="relative z-10 mx-auto max-w-[1040px] px-5 pt-28 pb-20 sm:px-6 md:pt-32">
      <div className="mx-auto mb-12 max-w-[680px] text-center">
        <div className="liquid-glass-pill mb-4 inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 font-mono text-[12px] tracking-wider text-[#7B5CF0] uppercase">
          <Sparkles className="h-3.5 w-3.5" />
          <span>Real Reply Samples</span>
        </div>
        <h1 className="text-[36px] leading-[1.08] font-medium tracking-tight text-[#17171C] sm:text-[50px]">
          See how Norva sounds{' '}
          <span className="font-serif font-normal text-[#7B5CF0] italic">like you.</span>
        </h1>
        <p className="mt-4 text-[16px] leading-relaxed text-[#5A5A66] sm:text-[17.5px]">
          Help first, pitch only when it fits. Every reply matches your tone and respects community
          rules.
        </p>
      </div>

      <div className="space-y-6">
        {examples.map((ex) => (
          <div
            key={ex.platform}
            className="liquid-glass-card rounded-[28px] p-6 sm:rounded-[32px] sm:p-8"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-black/[0.06] pb-4">
              <div className="flex items-center gap-2.5">
                <span className="text-[15px] font-semibold text-[#17171C]">{ex.platform}</span>
                <span className="rounded-full bg-[#7B5CF0]/10 px-2.5 py-0.5 font-mono text-[11px] font-medium text-[#7B5CF0]">
                  {ex.goal}
                </span>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-3 py-1 font-mono text-[11px] font-semibold text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5" />
                {ex.result}
              </span>
            </div>

            <div className="mt-5 grid gap-5 md:grid-cols-12">
              <div className="space-y-3 md:col-span-5">
                <div className="liquid-glass-stage rounded-2xl p-4">
                  <div className="font-mono text-[10.5px] font-semibold tracking-wider text-[#8E8E98] uppercase">
                    Post Found
                  </div>
                  <p className="mt-1.5 text-[13.5px] leading-relaxed font-medium text-[#17171C]">
                    {ex.postFound}
                  </p>
                </div>

                <div className="rounded-2xl border border-black/[0.06] bg-white/75 p-4">
                  <div className="font-mono text-[10.5px] font-semibold tracking-wider text-[#7B5CF0] uppercase">
                    Founder Messaging Style
                  </div>
                  <p className="mt-1 text-[13px] text-[#5A5A66]">{ex.voiceDna}</p>
                </div>
              </div>

              <div className="flex flex-col justify-center rounded-2xl border border-black/[0.07] bg-white/85 p-5 md:col-span-7">
                <div className="font-mono text-[10.5px] font-semibold tracking-wider text-[#8E8E98] uppercase">
                  Norva Reply
                </div>
                <p className="mt-2 text-[14.5px] leading-relaxed text-[#17171C]">{ex.reply}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-12 flex justify-center">
        <button
          type="button"
          onClick={onJoinBeta}
          className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#17171C] px-7 py-3.5 text-[14.5px] font-medium text-white shadow-lg shadow-black/10 transition-all hover:bg-black active:scale-[0.98]"
        >
          <span>Join Beta Waitlist</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </section>
  );
}
