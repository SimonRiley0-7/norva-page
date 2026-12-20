import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { BellRing, Bot, MailWarning, MessageSquareOff, CheckCircle2 } from 'lucide-react';

export function ProblemSection() {
  const [activeTab, setActiveTab] = useState('keyword_alerts');

  const tools = [
    {
      id: 'keyword_alerts',
      name: 'Keyword alerts',
      icon: BellRing,
      frictionHeadline: 'Keyword alerts tell you a post exists.',
      frictionDetail:
        'NORVA finds the fresh ones worth answering, drafts the reply, and handles the follow-up.',
    },
    {
      id: 'chatgpt',
      name: 'ChatGPT',
      icon: Bot,
      frictionHeadline: 'Writes generic AI-slop. Mods spot it in seconds.',
      frictionDetail: 'Uses "game-changer", bold bullets, and never knows how you actually talk.',
    },
    {
      id: 'bots',
      name: 'Outreach Bots',
      icon: MessageSquareOff,
      frictionHeadline: 'Blasts links in bulk. Burns your Reddit & X accounts.',
      frictionDetail: 'Ignores subreddit rules, karma thresholds, and human pacing intervals.',
    },
    {
      id: 'cold_dms',
      name: 'Cold DM Tools',
      icon: MailWarning,
      frictionHeadline: 'Spams non-followers. Zero real conversion attribution.',
      frictionDetail: 'Triggers platform bans and cannot verify real waitlist or .dmg/.exe downloads.',
    },
  ];

  const currentTool = tools.find((t) => t.id === activeTab) || tools[0];

  return (
    <section
      id="problem"
      className="relative overflow-hidden border-t border-[#E8E6E1]/70 bg-[#FAF9F7] pt-20 pb-14 md:pt-28 md:pb-16"
    >
      <div className="relative z-10 mx-auto max-w-[1120px] px-6 md:px-10">
        <div className="mx-auto mb-12 max-w-[780px] text-center">
          <h2 className="mb-4 text-[34px] leading-[1.08] font-medium tracking-tight text-[#111116] sm:text-[48px] md:text-[56px]">
            A spam bot blasts links.
            <br />
            NORVA answers like you.
          </h2>
          <p className="mx-auto max-w-[540px] text-[15px] leading-relaxed text-[#6B6B78] sm:text-[17.5px]">
            Other growth tools sound robotic or violate platform T&amp;Cs. NORVA earns trust first.
          </p>
        </div>

        {/* 21st.dev Liquid Glass Segmented Switcher Pill */}
        <div className="mb-10 flex justify-center px-2 sm:mb-12">
          <div
            className="inline-flex max-w-full items-center overflow-x-auto rounded-full p-1 sm:p-1.5"
            style={{
              background:
                'linear-gradient(145deg, rgba(255, 255, 255, 0.85) 0%, rgba(246, 244, 252, 0.65) 100%)',
              backdropFilter: 'blur(24px) saturate(200%)',
              WebkitBackdropFilter: 'blur(24px) saturate(200%)',
              border: '1.5px solid rgba(255, 255, 255, 0.95)',
              boxShadow:
                '0 14px 34px -8px rgba(23, 23, 28, 0.08), inset 0 1.5px 1.5px 0 rgba(255, 255, 255, 1)',
            }}
          >
            {tools.map((tool) => {
              const Icon = tool.icon;
              const isActive = activeTab === tool.id;
              return (
                <button
                  key={tool.id}
                  type="button"
                  onClick={() => setActiveTab(tool.id)}
                  className={`relative flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-2 text-[12px] font-medium whitespace-nowrap transition-all duration-200 sm:gap-2 sm:px-5 sm:py-2.5 sm:text-[13.5px] ${
                    isActive ? 'text-[#111116]' : 'text-[#6B6B78] hover:text-[#111116]'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="problem-pill-bg"
                      className="absolute inset-0 rounded-full bg-white shadow-sm"
                      transition={{ type: 'spring', stiffness: 420, damping: 30 }}
                    />
                  )}
                  <Icon className="relative z-10 h-4 w-4 text-[#7B5CF0]" />
                  <span className="relative z-10">{tool.name}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Comparison Cards */}
        <div className="grid gap-6 md:grid-cols-2">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentTool.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
              className="rounded-[28px] border border-[#E8E6E1] bg-white/70 p-7"
            >
              <span className="font-mono text-[11px] font-semibold tracking-wider text-[#8E8E98] uppercase">
                With {currentTool.name}
              </span>
              <h3 className="mt-3 text-xl font-medium text-[#17171C]">
                {currentTool.frictionHeadline}
              </h3>
              <p className="mt-2 text-[14.5px] leading-relaxed text-[#5A5A66]">
                {currentTool.frictionDetail}
              </p>
            </motion.div>
          </AnimatePresence>

          <div className="liquid-glass-card rounded-[28px] p-7">
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold tracking-wider text-[#7B5CF0] uppercase">
              <CheckCircle2 className="h-3.5 w-3.5" />
              With NORVA Growth Agent
            </span>
            <h3 className="mt-3 text-xl font-medium text-[#17171C]">
              Matches how you talk in messages &amp; answers the thread first.
            </h3>
            <p className="mt-2 text-[14.5px] leading-relaxed text-[#5A5A66]">
              Checks subreddit link rules, spaces replies 90+ minutes apart, strips AI-slop, and
              tracks real waitlist signups and macOS/Windows downloads.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
