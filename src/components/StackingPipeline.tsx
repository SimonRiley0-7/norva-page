import { CheckCircle2, Sparkles } from 'lucide-react';

export function StackingPipeline() {
  const cards = [
    {
      title: 'Learns how you talk from messages',
      topOffset: 'md:sticky md:top-20',
      content: (
        <div className="rounded-2xl border border-black/[0.06] bg-[#FAF9F7] p-5">
          <div className="flex items-center justify-between border-b border-black/[0.06] pb-3">
            <div>
              <div className="text-sm font-semibold text-[#17171C]">Messaging Style Extractor</div>
              <div className="text-xs text-[#5A5A66]">
                Compiles an abstract style summary without leaking off-topic facts
              </div>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#7B5CF0]/10 px-2.5 py-0.5 font-mono text-[11px] font-medium text-[#7B5CF0]">
              <Sparkles className="h-3 w-3" />
              Non-leaking
            </span>
          </div>
          <div className="mt-4 space-y-2.5 text-xs">
            <div className="flex items-center justify-between rounded-xl bg-white px-3.5 py-2.5 shadow-2xs">
              <span className="font-medium text-[#17171C]">Reddit OAuth (30 sent comments)</span>
              <span className="inline-flex items-center gap-1 font-mono text-emerald-600">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Parsed
              </span>
            </div>
            <div className="flex items-center justify-between rounded-xl bg-white px-3.5 py-2.5 shadow-2xs">
              <span className="font-medium text-[#17171C]">WhatsApp Export Chat (.txt)</span>
              <span className="inline-flex items-center gap-1 font-mono text-emerald-600">
                <CheckCircle2 className="h-3.5 w-3.5" />
                142 lines
              </span>
            </div>
            <div className="rounded-xl border border-[#7B5CF0]/20 bg-[#7B5CF0]/[0.05] px-3.5 py-2.5 font-mono text-[11.5px] text-[#17171C]">
              &quot;mostly lowercase, ~12 words/sentence, uses contractions, 0 !&quot;
            </div>
          </div>
        </div>
      ),
    },
    {
      title: 'Finds threads & checks rules',
      topOffset: 'md:sticky md:top-24',
      content: (
        <div className="overflow-hidden rounded-2xl border border-black/[0.06] bg-[#FAF9F7]">
          <div className="flex items-center justify-between border-b border-black/[0.06] px-4 py-2.5 font-mono text-[11px] font-semibold tracking-wider text-[#8E8E98] uppercase">
            <span>Community / Thread</span>
            <span>Rule Check · Fit (Example)</span>
          </div>
          {[
            { name: 'r/SaaS · First 100 waitlist users', rule: 'allows_links: true', score: '96%' },
            { name: 'r/productivity · Solo CRM tools', rule: 'no_links (Q&A)', score: '91%' },
            { name: 'X · Build in Public (.dmg tracking)', rule: '90m gap ready', score: '89%' },
            { name: 'LinkedIn · Founder launch threads', rule: 'assisted_open', score: '84%' },
          ].map((row) => (
            <div
              key={row.name}
              className="flex items-center justify-between border-b border-black/[0.04] bg-white/75 px-4 py-3 text-xs last:border-b-0"
            >
              <div>
                <div className="font-medium text-[#17171C]">{row.name}</div>
                <div className="font-mono text-[11px] text-[#8E8E98]">{row.rule}</div>
              </div>
              <span className="font-mono font-semibold text-[#7B5CF0]">{row.score}</span>
            </div>
          ))}
        </div>
      ),
    },
    {
      title: 'Answers first, never sounds like AI',
      topOffset: 'md:sticky md:top-28',
      content: (
        <div className="rounded-2xl border border-black/[0.06] bg-[#FAF9F7] p-5">
          <div className="flex items-center justify-between border-b border-black/[0.06] pb-2.5 text-xs">
            <span className="font-mono text-[#5A5A66]">r/SaaS · Reply Queue</span>
            <div className="flex gap-1.5">
              <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 font-mono text-[10.5px] font-medium text-emerald-700">
                answers_question: true
              </span>
              <span className="rounded-full bg-[#7B5CF0]/10 px-2 py-0.5 font-mono text-[10.5px] font-medium text-[#7B5CF0]">
                0 AI-slop
              </span>
            </div>
          </div>
          <p className="mt-3 text-[13px] leading-relaxed text-[#17171C]">
            honestly the biggest giveaway is opening with hype instead of solving the thread
            first. what worked for us was matching our own comment length and keeping a 90m
            pacing gap. happy to share our waitlist link if helpful: meetnorva.com/r/norva_rd_9a8f12
          </p>
        </div>
      ),
    },
    {
      title: 'Tracks real signups & downloads',
      topOffset: 'md:sticky md:top-32',
      content: (
        <div className="overflow-hidden rounded-2xl border border-black/[0.06] bg-[#FAF9F7]">
          <div className="grid grid-cols-12 border-b border-black/[0.06] px-4 py-2.5 font-mono text-[11px] font-semibold tracking-wider text-[#8E8E98] uppercase">
            <span className="col-span-6">Campaign</span>
            <span className="col-span-3">Status</span>
            <span className="col-span-3 text-right">Example</span>
          </div>
          {[
            { name: 'r/SaaS Waitlist Push', status: 'Active', val: '41 signups', active: true },
            { name: 'X Build-in-Public (.dmg)', status: 'Active', val: '26 Mac apps', active: true },
            { name: 'r/productivity Q&A', status: 'Active', val: '12 Win .exe', active: true },
            { name: 'Warmup Alt Account', status: 'Paused', val: 'Karma < 50', active: false },
          ].map((row) => (
            <div
              key={row.name}
              className="grid grid-cols-12 items-center border-b border-black/[0.04] bg-white/75 px-4 py-3 text-xs last:border-b-0"
            >
              <span className="col-span-6 font-medium text-[#17171C]">{row.name}</span>
              <span className="col-span-3">
                <span
                  className={`inline-flex rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                    row.active ? 'bg-[#17171C] text-white' : 'bg-black/[0.06] text-[#8E8E98]'
                  }`}
                >
                  {row.status}
                </span>
              </span>
              <span className="col-span-3 text-right font-mono font-semibold text-[#17171C]">
                {row.val}
              </span>
            </div>
          ))}
        </div>
      ),
    },
  ];

  return (
    <section className="relative z-10 py-20 md:py-24">
      <div className="mx-auto max-w-[1120px] px-6 md:px-10">
        <div className="mx-auto mb-14 max-w-[680px] text-center">
          <span className="font-mono text-[11.5px] font-semibold tracking-wider text-[#7B5CF0] uppercase">
            How Every Reply Is Verified
          </span>
          <h2 className="mt-2 text-[34px] leading-[1.1] font-medium tracking-tight text-[#17171C] sm:text-[46px]">
            Four gates before{' '}
            <span className="font-serif font-normal text-[#7B5CF0] italic">anything posts.</span>
          </h2>
        </div>

        <div className="space-y-5 md:space-y-8">
          {cards.map((card) => (
            <div
              key={card.title}
              className={`liquid-glass-card ${card.topOffset} rounded-[24px] p-5 sm:rounded-[28px] sm:p-8`}
            >
              <div className="grid items-center gap-6 md:grid-cols-12">
                <div className="md:col-span-5">
                  <h3 className="text-[24px] leading-[1.15] font-medium tracking-tight text-[#17171C] sm:text-[28px]">
                    {card.title}
                  </h3>
                </div>
                <div className="md:col-span-7">{card.content}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
