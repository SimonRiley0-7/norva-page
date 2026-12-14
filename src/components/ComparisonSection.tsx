import { Check, X } from 'lucide-react';

export function ComparisonSection() {
  const rows = [
    {
      label: 'Writing Style',
      today: 'Generic ChatGPT phrasing ("game-changer", "delighted", bold bullets)',
      norva: 'Your exact Voice DNA extracted from Reddit, WhatsApp, or X archive',
    },
    {
      label: 'Engagement Quality',
      today: 'Drops promotional links without answering the thread',
      norva: 'Answers the user’s question first (answers_question = true)',
    },
    {
      label: 'Account Safety',
      today: 'Bulk replies & cold DMs trigger shadowbans or mod removal',
      norva: 'Max 3/day, 90m+ pacing gap, subreddit rule & karma checks',
    },
    {
      label: 'Conversion Tracking',
      today: 'Vanity impressions or inflated bot-preview clicks',
      norva: 'Bot-filtered /r/ redirects + verified waitlist & .dmg/.exe counts',
    },
    {
      label: 'Monthly Infra Cost',
      today: '$100–$200/mo API plans + paid outreach tools',
      norva: '$0/month Beta Stack (Vercel + Supabase + pg_cron + Modal L4)',
    },
  ];

  return (
    <section id="comparison" className="relative z-10 py-20">
      <div className="mx-auto max-w-[1140px] px-6 md:px-10">
        <div className="mx-auto max-w-2xl text-center">
          <span className="text-[12px] font-semibold tracking-wider text-[#7B5CF0] uppercase">
            Today vs. NORVA
          </span>
          <h2 className="mt-2 text-3xl font-medium tracking-tight text-[#17171C] sm:text-4xl">
            Stop sounding like an{' '}
            <span className="font-serif text-[#7B5CF0] italic font-normal">AI growth bot.</span>
          </h2>
          <p className="mt-3 text-[16px] text-[#5A5A66]">
            Founders win early adopters by being genuinely helpful in public threads—not by blasting templates.
          </p>
        </div>

        <div className="liquid-glass-card mt-12 overflow-hidden rounded-3xl">
          <div className="grid grid-cols-1 border-b border-black/[0.06] bg-white/60 md:grid-cols-12">
            <div className="p-4 text-[11px] font-semibold tracking-wider text-[#8E8E98] uppercase md:col-span-3">
              Dimension
            </div>
            <div className="border-t border-black/[0.06] p-4 text-[11px] font-semibold tracking-wider text-[#8E8E98] uppercase md:col-span-4 md:border-t-0 md:border-l">
              Generic Outreach Bots
            </div>
            <div className="border-t border-black/[0.06] bg-[#7B5CF0]/[0.06] p-4 text-[11px] font-semibold tracking-wider text-[#7B5CF0] uppercase md:col-span-5 md:border-t-0 md:border-l">
              With NORVA
            </div>
          </div>

          {rows.map((row) => (
            <div
              key={row.label}
              className="grid grid-cols-1 border-b border-black/[0.05] last:border-b-0 md:grid-cols-12"
            >
              <div className="p-4 text-[14px] font-semibold text-[#17171C] md:col-span-3">
                {row.label}
              </div>
              <div className="flex items-start gap-2.5 border-t border-black/[0.05] p-4 text-[14px] text-[#5A5A66] md:col-span-4 md:border-t-0 md:border-l">
                <X className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" />
                <span>{row.today}</span>
              </div>
              <div className="flex items-start gap-2.5 border-t border-black/[0.05] bg-[#7B5CF0]/[0.03] p-4 text-[14px] font-medium text-[#17171C] md:col-span-5 md:border-t-0 md:border-l">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#7B5CF0]" />
                <span>{row.norva}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
