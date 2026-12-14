import { Cpu, Database, Lock, Radar } from 'lucide-react';
import { CodeEditorCard } from './ui/code-editor-card';

export function DeveloperSection() {
  const steps = [
    { num: '01', title: 'Product & Voice DNA', desc: 'Ingest product facts + Reddit/WhatsApp/X archive.' },
    { num: '02', title: 'Select Goal', desc: 'Optimize for Waitlist Signups or App Downloads.' },
    { num: '03', title: 'Platforms & Days', desc: 'Pick Reddit, X, LinkedIn + 3–30 day pacing.' },
    { num: '04', title: 'T&C-Safe Q&A', desc: 'Check rules, answer question first, 1-click approve.' },
    { num: '05', title: 'Waitlist Counts', desc: 'Verified signups via webhooks & /r/ tracking.' },
    { num: '06', title: 'Download Counts', desc: 'Real macOS (.dmg) & Windows (.exe) attribution.' },
  ];

  return (
    <section id="architecture" className="relative z-10 mx-auto max-w-[1320px] px-6 py-20 md:px-10">
      <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
        {/* Left: 21st.dev CodeEditorCard inside atmospheric dark stage */}
        <div className="lg:col-span-6">
          <div
            className="rounded-[32px] border border-white/80 p-5 shadow-[0_24px_70px_-20px_rgba(23,23,28,0.22)] sm:p-7"
            style={{
              background:
                'radial-gradient(circle at 80% 20%, rgba(123, 92, 240, 0.28), transparent 55%), linear-gradient(145deg, #131624 0%, #0A0C14 100%)',
            }}
          >
            <CodeEditorCard filename="conversions.ts" language="TYPESCRIPT" />
          </div>
        </div>

        {/* Right: Clean $0/mo Stack Architecture */}
        <div className="space-y-6 lg:col-span-6">
          <div>
            <span className="text-[12px] font-semibold tracking-wider text-[#7B5CF0] uppercase">
              $0/Month Beta Infrastructure
            </span>
            <h2 className="mt-2 text-3xl font-medium tracking-tight text-[#17171C] sm:text-4xl">
              Built for real attribution,{' '}
              <span className="font-serif font-normal text-[#7B5CF0] italic">zero vanity metrics.</span>
            </h2>
            <p className="mt-3 text-[15px] leading-relaxed text-[#5A5A66]">
              Every signup and <code className="font-mono text-xs">.dmg</code> /{' '}
              <code className="font-mono text-xs">.exe</code> download is verified server-to-server,
              while preview bots are filtered out before logging clicks.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="liquid-glass-card rounded-2xl p-4">
              <Cpu className="h-5 w-5 text-[#7B5CF0]" />
              <div className="mt-2.5 text-sm font-semibold text-[#17171C]">Modal L4 GPU</div>
              <p className="mt-1 text-xs text-[#5A5A66]">
                Qwen2.5-7B / Gemma-3-4B QLoRA (~$0.001/reply), scales to zero after 60s idle.
              </p>
            </div>
            <div className="liquid-glass-card rounded-2xl p-4">
              <Database className="h-5 w-5 text-[#7B5CF0]" />
              <div className="mt-2.5 text-sm font-semibold text-[#17171C]">Supabase RLS + pg_cron</div>
              <p className="mt-1 text-xs text-[#5A5A66]">
                <code className="font-mono">user_id = auth.uid()</code> isolation + 90m atomic dispatch.
              </p>
            </div>
            <div className="liquid-glass-card rounded-2xl p-4">
              <Radar className="h-5 w-5 text-[#7B5CF0]" />
              <div className="mt-2.5 text-sm font-semibold text-[#17171C]">Bot-Filtered Redirects</div>
              <p className="mt-1 text-xs text-[#5A5A66]">
                Ignores Redditbot, Twitterbot &amp; Slackbot on <code className="font-mono">/r/&lt;ref&gt;</code>.
              </p>
            </div>
            <div className="liquid-glass-card rounded-2xl p-4">
              <Lock className="h-5 w-5 text-[#7B5CF0]" />
              <div className="mt-2.5 text-sm font-semibold text-[#17171C]">AES-256-GCM Tokens</div>
              <p className="mt-1 text-xs text-[#5A5A66]">
                Encrypted OAuth credentials with 1-click wipe &amp; Emergency Pause.
              </p>
            </div>
          </div>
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
