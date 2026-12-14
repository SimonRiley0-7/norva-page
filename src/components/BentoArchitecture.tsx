import { Cpu, Database, Lock, MessageSquareText, Radar, ShieldCheck } from 'lucide-react';

export function BentoArchitecture() {
  const steps = [
    { num: '01', title: 'Product & Voice DNA', desc: 'Ingest product facts + Reddit/WhatsApp/X archive.' },
    { num: '02', title: 'Select Goal', desc: 'Optimize for Waitlist Signups or App Downloads.' },
    { num: '03', title: 'Platforms & Days', desc: 'Pick Reddit, X, LinkedIn + 3–30 day pacing.' },
    { num: '04', title: 'T&C-Safe Q&A', desc: 'Check rules, answer question first, 1-click approve.' },
    { num: '05', title: 'Waitlist Counts', desc: 'Verified signups via webhooks & /r/ tracking.' },
    { num: '06', title: 'Download Counts', desc: 'Real macOS (.dmg) & Windows (.exe) attribution.' },
  ];

  return (
    <section id="architecture" className="relative z-10 mx-auto max-w-[1280px] px-6 py-20 md:px-10">
      <div className="mb-12 max-w-2xl">
        <span className="text-[12px] font-semibold tracking-wider text-[#7B5CF0] uppercase">
          Under the Hood
        </span>
        <h2 className="mt-2 text-3xl font-medium tracking-tight text-[#17171C] sm:text-4xl">
          Engineered for authenticity, T&amp;C safety, and{' '}
          <span className="font-serif text-[#7B5CF0] italic font-normal">$0/mo scale.</span>
        </h2>
      </div>

      {/* Bento Grid */}
      <div className="grid gap-5 md:grid-cols-6">
        <div className="liquid-glass-card rounded-3xl p-6 md:col-span-3">
          <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#7B5CF0]/12 text-[#7B5CF0]">
            <MessageSquareText className="h-5 w-5" />
          </div>
          <h3 className="mt-4 text-lg font-semibold text-[#17171C]">3-Step Voice DNA Engine</h3>
          <p className="mt-2 text-[14px] leading-relaxed text-[#5A5A66]">
            Compiles an abstract, topic-free <code className="font-mono text-xs">style_summary</code> instead
            of passing raw off-topic sentences—preventing small-model fact leakage while stripping markdown,
            emoji spam, and AI clichés.
          </p>
        </div>

        <div className="liquid-glass-card rounded-3xl p-6 md:col-span-3">
          <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/12 text-emerald-700">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <h3 className="mt-4 text-lg font-semibold text-[#17171C]">Platform-Specific T&amp;C Guardrails</h3>
          <p className="mt-2 text-[14px] leading-relaxed text-[#5A5A66]">
            Inspects Reddit <code className="font-mono text-xs">about/rules</code> and account karma before
            drafting, uses <code className="font-mono text-xs">site:x.com</code> discovery to avoid $200/mo
            X APIs, and restricts LinkedIn comments/DMs to <code className="font-mono text-xs">assisted_open</code>.
          </p>
        </div>

        <div className="liquid-glass-card rounded-3xl p-6 md:col-span-2">
          <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#17171C]/[0.06] text-[#17171C]">
            <Cpu className="h-5 w-5" />
          </div>
          <h3 className="mt-4 text-base font-semibold text-[#17171C]">Modal L4 Serverless GPU</h3>
          <p className="mt-2 text-[13.5px] text-[#5A5A66]">
            Runs fine-tuned Qwen2.5-7B / Gemma-3-4B QLoRA (~$0.001/reply), scaling to zero after 60s idle with
            async cold-start callbacks.
          </p>
        </div>

        <div className="liquid-glass-card rounded-3xl p-6 md:col-span-2">
          <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#17171C]/[0.06] text-[#17171C]">
            <Database className="h-5 w-5" />
          </div>
          <h3 className="mt-4 text-base font-semibold text-[#17171C]">Supabase RLS + pg_cron</h3>
          <p className="mt-2 text-[13.5px] text-[#5A5A66]">
            Every table enforces <code className="font-mono text-xs">user_id = auth.uid()</code> RLS, while{' '}
            <code className="font-mono text-xs">pg_cron</code> / QStash dispatches 90-minute pacing slots.
          </p>
        </div>

        <div className="liquid-glass-card rounded-3xl p-6 md:col-span-2">
          <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#17171C]/[0.06] text-[#17171C]">
            <Radar className="h-5 w-5" />
          </div>
          <h3 className="mt-4 text-base font-semibold text-[#17171C]">Bot-Filtered Attribution</h3>
          <p className="mt-2 text-[13.5px] text-[#5A5A66]">
            Filters Redditbot, Twitterbot, and Slackbot unfurlers on{' '}
            <code className="font-mono text-xs">/r/&lt;ref&gt;</code> and verifies real signups via{' '}
            <code className="font-mono text-xs">x-norva-secret</code>.
          </p>
        </div>
      </div>

      {/* 6-Step Workflow Strip */}
      <div id="workflow" className="liquid-glass-card mt-16 rounded-3xl p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-black/[0.06] pb-5">
          <div>
            <span className="text-[12px] font-semibold tracking-wider text-[#7B5CF0] uppercase">
              End-to-End Flow
            </span>
            <h3 className="mt-1 text-2xl font-medium text-[#17171C]">The 6-Step NORVA Workflow</h3>
          </div>
          <span className="liquid-glass-pill inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium text-[#17171C]">
            <Lock className="h-3.5 w-3.5 text-[#7B5CF0]" />
            AES-256-GCM OAuth Tokens
          </span>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
          {steps.map((s) => (
            <div key={s.num} className="liquid-glass-stage rounded-2xl p-4">
              <span className="font-mono text-xs font-semibold text-[#7B5CF0]">{s.num}</span>
              <h4 className="mt-1.5 text-[14px] font-semibold text-[#17171C]">{s.title}</h4>
              <p className="mt-1 text-[12px] leading-relaxed text-[#5A5A66]">{s.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
