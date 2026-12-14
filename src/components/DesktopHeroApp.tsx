import { useState, useEffect, useRef, type FormEvent } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Sparkles,
  Search,
  MessageSquare,
  BarChart3,
  RotateCcw,
  CheckCircle2,
  ShieldCheck,
} from 'lucide-react';

interface Chip {
  id: 'voice' | 'discover' | 'reply' | 'track';
  label: string;
  prompt: string;
  icon: typeof Sparkles;
}

export function DesktopHeroApp() {
  const [inputValue, setInputValue] = useState('');
  const [activePrompt, setActivePrompt] = useState<Chip['id'] | null>(null);
  const [executionState, setExecutionState] = useState<'idle' | 'executing' | 'result'>('idle');
  const [executionStep, setExecutionStep] = useState(0);
  const [dockHoverIndex, setDockHoverIndex] = useState<number | null>(null);
  const [isHovered, setIsHovered] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 640);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  const chips: Chip[] = [
    { id: 'voice', label: 'Voice DNA', prompt: 'Extract my Voice DNA', icon: Sparkles },
    { id: 'discover', label: 'Find Threads', prompt: 'Find r/SaaS threads', icon: Search },
    { id: 'reply', label: 'Draft Q&A', prompt: 'Draft human Q&A reply', icon: MessageSquare },
    { id: 'track', label: 'Conversions', prompt: 'Check waitlist & .dmg', icon: BarChart3 },
  ];

  const dockApps = [
    { id: 'finder', name: 'Finder' },
    { id: 'safari', name: 'Safari' },
    { id: 'notion', name: 'Notion' },
    { id: 'figma', name: 'Figma' },
    { id: 'calendar', name: 'Calendar' },
    { id: 'mail', name: 'Mail' },
    { id: 'notes', name: 'Notes' },
  ];

  const handleSelectChip = (chip: Chip) => {
    setActivePrompt(chip.id);
    setInputValue(chip.prompt);
    setExecutionState('executing');
    setExecutionStep(0);

    setTimeout(() => setExecutionStep(1), 450);
    setTimeout(() => setExecutionStep(2), 1000);
    setTimeout(() => setExecutionState('result'), 1600);
  };

  const handleFormSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!inputValue.trim()) {
      handleSelectChip(chips[2]);
      return;
    }
    const lower = inputValue.toLowerCase();
    if (lower.includes('voice') || lower.includes('style')) handleSelectChip(chips[0]);
    else if (lower.includes('find') || lower.includes('reddit') || lower.includes('thread')) handleSelectChip(chips[1]);
    else if (lower.includes('track') || lower.includes('waitlist') || lower.includes('dmg')) handleSelectChip(chips[3]);
    else handleSelectChip(chips[2]);
  };

  const handleReset = () => {
    setExecutionState('idle');
    setActivePrompt(null);
    setInputValue('');
    setExecutionStep(0);
  };

  return (
    <div
      className="relative mx-auto -mt-2 w-full max-w-[860px] px-2 pt-2 pb-8 select-none sm:-mt-4 sm:px-6 lg:max-w-[950px]"
      style={{ perspective: 1000, perspectiveOrigin: '52% 48%' }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div className="relative w-full" style={{ transformStyle: 'preserve-3d' }}>
        {/* LAYER 1: 3D-Tilted macOS Desktop Window */}
        <div
          className="relative ml-auto flex aspect-[16/13.5] w-[96%] flex-col justify-end overflow-hidden rounded-[36px] border border-white/60 p-4 shadow-[0_50px_110px_-25px_rgba(20,15,35,0.32),0_24px_50px_-10px_rgba(20,15,35,0.16)] transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] sm:w-[94%] sm:rounded-[44px] sm:p-6"
          style={{
            backgroundImage: `linear-gradient(180deg, rgba(240, 245, 255, 0.08) 0%, rgba(245, 235, 225, 0.05) 100%), url('/macos-wallpaper.jpg')`,
            backgroundSize: 'cover',
            backgroundPosition: 'right 35%',
            transform: isMobile
              ? 'rotateY(-6deg) rotateX(6deg) rotateZ(-0.5deg)'
              : isHovered
                ? 'rotateY(-10deg) rotateX(8deg) rotateZ(-1deg)'
                : 'rotateY(-20deg) rotateX(16deg) rotateZ(-2.5deg)',
            transformOrigin: 'right center',
            transformStyle: 'preserve-3d',
          }}
        >
          {/* macOS Frosted Dock */}
          <div className="relative z-10 mt-auto flex justify-center pb-1.5 sm:pb-2.5">
            <div
              className="flex items-center gap-2 rounded-[24px] border border-white/65 bg-white/40 px-3.5 py-2 shadow-[0_18px_40px_rgba(20,15,35,0.18),inset_0_1px_0_rgba(255,255,255,0.85)] backdrop-blur-2xl sm:gap-2.5 sm:rounded-[26px] sm:px-5 sm:py-2.5"
              onMouseLeave={() => setDockHoverIndex(null)}
            >
              {dockApps.map((app, index) => {
                const isItemHovered = dockHoverIndex === index;
                const isNeighbor = dockHoverIndex !== null && Math.abs(dockHoverIndex - index) === 1;
                return (
                  <div
                    key={app.id}
                    onMouseEnter={() => setDockHoverIndex(index)}
                    className="relative flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl shadow-[0_3px_8px_rgba(0,0,0,0.15)] select-none sm:h-10 sm:w-10 sm:rounded-2xl"
                    style={{
                      transformOrigin: 'bottom center',
                      transform: isItemHovered
                        ? 'scale(1.30) translateY(-6px)'
                        : isNeighbor
                          ? 'scale(1.14) translateY(-2px)'
                          : 'scale(1) translateY(0)',
                      transition: 'transform 0.22s cubic-bezier(0.34, 1.56, 0.64, 1)',
                    }}
                    title={app.name}
                  >
                    {app.id === 'finder' && (
                      <div className="flex h-full w-full items-center justify-center rounded-xl bg-gradient-to-b from-[#4BA5FF] to-[#0D72EC] text-xs font-bold text-white">
                        F
                      </div>
                    )}
                    {app.id === 'safari' && (
                      <div className="flex h-full w-full items-center justify-center rounded-xl bg-[#1D9BF0] text-xs font-bold text-white">
                        S
                      </div>
                    )}
                    {app.id === 'notion' && (
                      <div className="flex h-full w-full items-center justify-center rounded-xl border border-black/10 bg-white font-serif text-sm font-black text-black">
                        N
                      </div>
                    )}
                    {app.id === 'figma' && (
                      <div className="flex h-full w-full items-center justify-center rounded-xl bg-[#1E1E1E] text-xs font-bold text-[#A259FF]">
                        Fg
                      </div>
                    )}
                    {app.id === 'calendar' && (
                      <div className="flex h-full w-full flex-col overflow-hidden rounded-xl border border-black/10 bg-white">
                        <div className="h-[10px] w-full bg-[#E02E2E] text-center text-[7px] font-bold text-white">
                          DEC
                        </div>
                        <div className="flex flex-1 items-center justify-center text-[12px] font-bold text-[#17171C]">
                          14
                        </div>
                      </div>
                    )}
                    {app.id === 'mail' && (
                      <div className="flex h-full w-full items-center justify-center rounded-xl bg-gradient-to-b from-[#38A5FF] to-[#006CE0] text-xs font-bold text-white">
                        M
                      </div>
                    )}
                    {app.id === 'notes' && (
                      <div className="relative flex h-full w-full items-center justify-center overflow-hidden rounded-xl bg-gradient-to-b from-[#F2C94C] to-[#E2A123]">
                        <div className="absolute inset-x-0 top-0 h-[5px] bg-[#C98B1B]" />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* LAYER 2: FOREGROUND FLOATING NORVA LIQUID GLASS WINDOW */}
        <div
          className="absolute top-[18%] left-[3%] z-20 w-[88%] rounded-[24px] p-4 transition-all duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] sm:top-[22%] sm:left-[4%] sm:w-[70%] sm:rounded-[30px] sm:p-6"
          style={{
            background: 'linear-gradient(155deg, rgba(255, 255, 255, 0.72) 0%, rgba(246, 244, 252, 0.50) 100%)',
            backdropFilter: 'blur(22px) saturate(200%)',
            WebkitBackdropFilter: 'blur(22px) saturate(200%)',
            border: '1.5px solid rgba(255, 255, 255, 0.88)',
            transform: isMobile
              ? 'rotateY(-4deg) rotateX(4deg) translateZ(30px)'
              : isHovered
                ? 'rotateY(-7deg) rotateX(6deg) rotateZ(-1.5deg) translateZ(55px)'
                : 'rotateY(-15deg) rotateX(12deg) rotateZ(-3deg) translateZ(75px)',
            transformOrigin: 'center center',
            transformStyle: 'preserve-3d',
            boxShadow: `
              -20px 34px 75px -10px rgba(18, 14, 38, 0.28),
              0 12px 28px -6px rgba(18, 14, 38, 0.12),
              inset 0 2px 2px 0 rgba(255, 255, 255, 1),
              inset 0 -1.5px 2px 0 rgba(0, 0, 0, 0.04)
            `,
          }}
        >
          {/* Window Header */}
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-1.5 sm:gap-2">
              <span className="h-2.5 w-2.5 rounded-full border border-[#E0443E]/60 bg-[#FF5F56] shadow-inner sm:h-3 sm:w-3" />
              <span className="h-2.5 w-2.5 rounded-full border border-[#DEA123]/60 bg-[#FFBD2E] shadow-inner sm:h-3 sm:w-3" />
              <span className="h-2.5 w-2.5 rounded-full border border-[#1AAB29]/60 bg-[#27C93F] shadow-inner sm:h-3 sm:w-3" />
            </div>

            {executionState === 'result' ? (
              <button
                type="button"
                onClick={handleReset}
                className="flex cursor-pointer items-center gap-1 text-[11px] font-medium text-[#7B5CF0] hover:underline"
              >
                <RotateCcw className="h-3 w-3" />
                <span>New command</span>
              </button>
            ) : (
              <div className="flex items-center gap-1 rounded-lg border border-black/5 bg-white/60 p-0.5 shadow-xs select-none sm:rounded-xl sm:p-1">
                <div className="flex h-5.5 w-5.5 items-center justify-center rounded-[6px] border border-black/10 bg-white/95 text-[10.5px] font-medium text-[#3A3A42] sm:h-6 sm:w-6 sm:text-[11.5px]">
                  ⌘
                </div>
                <div className="flex h-5.5 w-5.5 items-center justify-center rounded-[6px] border border-black/10 bg-white/95 text-[10.5px] font-medium text-[#3A3A42] sm:h-6 sm:w-6 sm:text-[11.5px]">
                  K
                </div>
              </div>
            )}
          </div>

          <AnimatePresence mode="wait">
            {executionState === 'idle' && (
              <motion.div
                key="idle"
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.2 }}
                className="flex flex-col items-center text-center"
              >
                <div className="relative mb-2.5 flex items-center justify-center">
                  <div className="pointer-events-none absolute inset-0 scale-150 rounded-full bg-[#7B5CF0]/25 blur-xl" />
                  <img
                    src="/logo.png"
                    alt="NORVA"
                    className="relative z-10 h-11 w-11 rounded-xl object-contain drop-shadow-[0_4px_16px_rgba(123,92,240,0.4)] transition-transform hover:scale-105 sm:h-12 sm:w-12"
                  />
                </div>

                <h3 className="mb-3 text-[17px] font-medium tracking-tight text-[#17171C] select-none sm:text-[19px]">
                  What would you like to grow?
                </h3>

                <form
                  onSubmit={handleFormSubmit}
                  className="mb-3 flex h-11 w-full items-center rounded-full border border-white/85 bg-white/60 pr-1.5 pl-4 shadow-[0_2px_8px_rgba(0,0,0,0.03),inset_0_1px_2px_rgba(255,255,255,0.8)] backdrop-blur-md transition-all focus-within:border-[#7B5CF0] focus-within:bg-white/85 focus-within:ring-2 focus-within:ring-[#7B5CF0]/20 sm:h-12"
                >
                  <span className="mr-1.5 h-4 w-[1.5px] shrink-0 animate-pulse rounded-full bg-[#7B5CF0]" />
                  <input
                    ref={inputRef}
                    type="text"
                    value={inputValue}
                    onChange={(e) => setInputValue(e.target.value)}
                    placeholder="Ask NORVA to find users..."
                    className="w-full border-none bg-transparent pr-2 text-[13px] text-[#17171C] placeholder-[#7E7E8B] outline-none sm:text-[13.5px]"
                  />
                  <button
                    type="submit"
                    className="group flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-[#7B5CF0] text-white shadow-[0_3px_10px_rgba(123,92,240,0.35)] transition-all hover:scale-105 hover:bg-[#6D4EE6] active:scale-95 sm:h-9 sm:w-9 sm:rounded-2xl"
                    title="Run command"
                  >
                    <svg
                      className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.75"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <line x1="7" y1="17" x2="17" y2="7" />
                      <polyline points="7 7 17 7 17 17" />
                    </svg>
                  </button>
                </form>

                <div className="flex w-full flex-wrap items-center justify-center gap-1.5">
                  {chips.map((chip) => {
                    const Icon = chip.icon;
                    return (
                      <button
                        key={chip.id}
                        type="button"
                        onClick={() => handleSelectChip(chip)}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/80 bg-white/65 px-2.5 py-1 text-[11px] font-medium text-[#17171C] shadow-2xs transition-all hover:border-[#7B5CF0]/40 hover:bg-white"
                      >
                        <Icon className="h-3 w-3 text-[#7B5CF0]" />
                        <span>{chip.label}</span>
                      </button>
                    );
                  })}
                </div>
              </motion.div>
            )}

            {executionState === 'executing' && (
              <motion.div
                key="executing"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="space-y-2.5 py-4 text-left"
              >
                <div className="flex items-center gap-2 text-xs font-medium text-[#17171C]">
                  <span className="h-2 w-2 animate-ping rounded-full bg-[#7B5CF0]" />
                  <span>{inputValue}</span>
                </div>
                <div className="space-y-1.5 font-mono text-[11px] text-[#5A5A66]">
                  <div className={executionStep >= 0 ? 'text-[#17171C]' : 'opacity-40'}>
                    [1/3] Checking Voice DNA &amp; subreddit rules...
                  </div>
                  <div className={executionStep >= 1 ? 'text-[#17171C]' : 'opacity-40'}>
                    [2/3] Verifying 90m pacing &amp; answers_question=true...
                  </div>
                  <div className={executionStep >= 2 ? 'text-emerald-700' : 'opacity-40'}>
                    [3/3] Ready with 0 AI-slop.
                  </div>
                </div>
              </motion.div>
            )}

            {executionState === 'result' && (
              <motion.div
                key="result"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-2.5 text-left"
              >
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {activePrompt === 'voice' && 'Voice DNA Compiled (30 comments)'}
                    {activePrompt === 'discover' && '3 Qualified Threads Found (r/SaaS)'}
                    {activePrompt === 'reply' && 'Human Q&A Draft Queued'}
                    {activePrompt === 'track' && '63 Waitlist Signups · 38 Downloads'}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#7B5CF0]/10 px-2 py-0.5 font-mono text-[10px] text-[#7B5CF0]">
                    <ShieldCheck className="h-3 w-3" />
                    T&amp;C Safe
                  </span>
                </div>

                <div className="rounded-xl border border-black/[0.06] bg-white/80 p-3 text-xs leading-relaxed text-[#17171C]">
                  {activePrompt === 'voice' &&
                    'Style: mostly lowercase, ~12 words/sentence, uses contractions, zero exclamation marks. Zero off-topic fact leakage.'}
                  {activePrompt === 'discover' &&
                    '"How are you getting your first 100 waitlist signups without sounding like a spam bot?" — allows_links: true.'}
                  {activePrompt === 'reply' &&
                    '"honestly the biggest giveaway is opening with hype instead of solving the thread first..." (Scheduled +90m slot)'}
                  {activePrompt === 'track' &&
                    '26 macOS (.dmg) + 12 Windows (.exe) downloads & 63 server-verified waitlist signups via x-norva-secret.'}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
