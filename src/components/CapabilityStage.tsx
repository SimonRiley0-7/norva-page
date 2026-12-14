import { Activity, Download, MessageSquare, ShieldCheck, Sparkles } from 'lucide-react';
import { LiquidGlassCard } from './ui/liquid-weather-glass';
import { NotificationStack, type NotificationItem } from './ui/notification-stack';
import GlassFolder from './ui/glass-folder-cards';

const AGENT_FEED: NotificationItem[] = [
  {
    id: 1,
    app: 'YOUR STYLE',
    title: 'Learned How You Talk',
    message: 'Matched your natural phrasing from 30 past comments—short sentences, lowercase, zero hype.',
    time: 'just now',
    color: '#7B5CF0',
    icon: <Sparkles className="h-5 w-5" />,
    actionBadge: 'Sounds like you',
  },
  {
    id: 2,
    app: 'REDDIT · r/SaaS',
    title: 'Found a Relevant Question',
    message: '"How are you getting your first 100 waitlist signups without sounding like a spam bot?"',
    time: '2m ago',
    color: '#10B981',
    icon: <ShieldCheck className="h-5 w-5" />,
    actionBadge: 'Links allowed',
  },
  {
    id: 3,
    app: 'APPROVAL QUEUE',
    title: 'Helpful Q&A Reply Drafted',
    message: 'Answers their question first the way you talk, scheduled naturally 90m after your last reply.',
    time: '4m ago',
    color: '#3B82F6',
    icon: <MessageSquare className="h-5 w-5" />,
    actionBadge: '1-Click Approve',
  },
  {
    id: 4,
    app: 'RESULTS',
    title: 'New Signups & App Downloads',
    message: '+14 verified waitlist signups & +9 macOS (.dmg) downloads from this week’s threads.',
    time: '12m ago',
    color: '#F59E0B',
    icon: <Download className="h-5 w-5" />,
    actionBadge: 'Tracked live',
  },
];

export function CapabilityStage() {
  return (
    <section id="capabilities" className="relative overflow-hidden py-20 md:py-24">
      <div className="relative z-10 mx-auto max-w-[1320px] px-6 md:px-10">
        <div className="mb-12 flex flex-col justify-between gap-6 border-b border-[#E8E6E1]/70 pb-6 md:flex-row md:items-end">
          <div className="max-w-[680px] text-left">
            <h2 className="text-[34px] leading-[1.06] font-medium tracking-tight text-[#17171C] sm:text-[44px] md:text-[50px]">
              Engineered for founders who
              <br className="hidden sm:inline" /> refuse to sound{' '}
              <span className="font-serif font-normal text-[#7B5CF0] italic">like bots.</span>
            </h2>
          </div>
          <p className="max-w-[430px] text-left text-[15px] leading-relaxed text-[#5A5A66] sm:text-[16px]">
            Drag the status bar, open your Norva Campaign folder, or expand the live activity feed
            to see how Norva works every day.
          </p>
        </div>

        <div
          className="relative w-full overflow-hidden rounded-[36px] border border-white/80 p-5 shadow-[0_30px_90px_-20px_rgba(0,0,0,0.24)] sm:p-8 lg:p-10"
          style={{
            background:
              'radial-gradient(circle at 15% 15%, rgba(123, 92, 240, 0.34), transparent 45%), radial-gradient(circle at 85% 85%, rgba(56, 189, 248, 0.24), transparent 50%), linear-gradient(135deg, #14182D 0%, #0A0E19 100%)',
          }}
        >
          <div className="pointer-events-none absolute inset-x-0 top-0 z-10 h-[1.5px] bg-gradient-to-r from-transparent via-white/70 to-transparent" />

          <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
            {/* Draggable LiquidGlassCard Top Bar */}
            <LiquidGlassCard
              shadowIntensity="sm"
              borderRadius="24px"
              glowIntensity="sm"
              blurIntensity="xl"
              draggable={true}
              className="border border-white/25 bg-white/[0.10] p-4 text-white shadow-xl backdrop-blur-2xl select-none sm:p-5 lg:col-span-12"
            >
              <div className="flex flex-col items-start justify-between gap-4 md:flex-row md:items-center">
                <div className="flex items-center gap-3">
                  <img
                    src="/logo.png"
                    alt="Norva"
                    className="h-9 w-9 rounded-xl border border-white/30 bg-white/15 object-contain p-1.5"
                  />
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-[14px] font-medium text-white">
                        Human-Paced Discovery &amp; Reply Engine
                      </span>
                      <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400 shadow-[0_0_8px_#34D399]" />
                    </div>
                    <span className="font-mono text-[11.5px] text-white/70">
                      Reddit · X · LinkedIn · 1-Click Approval Queue
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 text-xs">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/15 px-3 py-1 font-mono text-white/90">
                    <Activity className="h-3 w-3 text-emerald-400" />
                    90m Human Gap
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/15 px-3 py-1 font-mono text-white/90">
                    <ShieldCheck className="h-3 w-3 text-sky-400" />
                    No Bulk Spam
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/15 px-3 py-1 font-mono text-white/90">
                    <Sparkles className="h-3 w-3 text-[#C4B0FA]" />
                    Draggable
                  </span>
                </div>
              </div>
            </LiquidGlassCard>

            {/* Left: 21st.dev NotificationStack */}
            <div className="lg:col-span-7">
              <NotificationStack
                notifications={AGENT_FEED}
                title="Live Norva Activity"
                initialExpanded={true}
              />
            </div>

            {/* Right: 21st.dev GlassFolder */}
            <div className="flex flex-col items-center justify-center py-4 lg:col-span-5">
              <GlassFolder
                label="Campaign Kit"
                meta="3 files · Click to open"
                tone="dark"
                art="dusk"
                width={260}
                files={[
                  { name: 'writing_style.json', meta: 'Learned from your messages' },
                  { name: 'community_rules', meta: 'Respects every forum' },
                  { name: 'growth_results', meta: 'Signups & .dmg counts' },
                ]}
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
