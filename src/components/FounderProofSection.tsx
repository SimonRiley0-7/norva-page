export function FounderProofSection() {
  const stories = [
    {
      initials: 'AK',
      name: 'Aarav Kulkarni',
      role: 'DeskFlow · macOS App',
      quote:
        '"I had zero time for manual Reddit threads. NORVA matched how I actually write, answered questions first, and drove real .dmg downloads."',
      metric1: '63',
      label1: 'waitlist signups',
      metric2: '$0',
      label2: 'infra cost',
    },
    {
      initials: 'MR',
      name: 'Maya Ross',
      role: 'NoteCraft · Solo Founder',
      quote:
        '"Every AI tool I tried got flagged by subreddit mods. Checking allows_links and spacing replies 90 minutes apart kept my account completely clean."',
      metric1: '38',
      label1: '.dmg / .exe installs',
      metric2: '90m',
      label2: 'pacing gap',
    },
    {
      initials: 'DL',
      name: 'Devon Lin',
      role: 'FormPulse · Pre-Seed',
      quote:
        '"Extracting Voice DNA from my WhatsApp chat export instead of raw few-shot prompts stopped the weird hallucinated facts immediately."',
      metric1: '142',
      label1: 'Q&As approved',
      metric2: '0',
      label2: 'spam flags',
    },
    {
      initials: 'SR',
      name: 'Sana Rao',
      role: 'ClipVault · Desktop Tool',
      quote:
        '"Filtering out Redditbot and Slackbot link previews meant our conversion dashboard finally matched our real Stripe & waitlist database."',
      metric1: '26',
      label1: 'macOS downloads',
      metric2: '100%',
      label2: 'verified events',
    },
  ];

  return (
    <section className="relative z-10 py-16 md:py-24">
      <div className="mx-auto max-w-[1280px] px-6 md:px-10">
        <div className="mx-auto mb-12 max-w-[680px] text-center">
          <h2 className="text-[32px] leading-[1.1] font-medium tracking-tight text-[#17171C] sm:text-[42px]">
            Built for founders shipping{' '}
            <span className="font-serif font-normal text-[#7B5CF0] italic">real products.</span>
          </h2>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {stories.map((s) => (
            <div
              key={s.name}
              className="liquid-glass-card flex flex-col justify-between rounded-[24px] p-5"
            >
              <div>
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#7B5CF0]/12 font-mono text-xs font-semibold text-[#7B5CF0]">
                    {s.initials}
                  </div>
                  <div className="min-w-0">
                    <div className="truncate text-[13.5px] font-semibold text-[#17171C]">
                      {s.name}
                    </div>
                    <div className="truncate text-[11.5px] text-[#8E8E98]">{s.role}</div>
                  </div>
                </div>

                <p className="mt-4 text-[13.5px] leading-relaxed text-[#5A5A66]">{s.quote}</p>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-2.5">
                <div className="liquid-glass-stage rounded-xl px-3 py-2.5 text-center">
                  <div className="text-lg font-semibold text-[#17171C]">{s.metric1}</div>
                  <div className="text-[11px] text-[#8E8E98]">{s.label1}</div>
                </div>
                <div className="liquid-glass-stage rounded-xl px-3 py-2.5 text-center">
                  <div className="text-lg font-semibold text-[#17171C]">{s.metric2}</div>
                  <div className="text-[11px] text-[#8E8E98]">{s.label2}</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
