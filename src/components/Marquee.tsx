const ROW1 = [
  'Learn how you naturally talk',
  'Find active r/SaaS threads',
  'Respect every subreddit rule',
  'Answer the question before pitching',
  'Space replies naturally like a human',
  'Surface fresh LinkedIn & X pain posts',
];

const ROW2 = [
  'Match your Voice DNA from real replies',
  'Share your waitlist link only when interested',
  'Run campaigns for 3, 7, 14, or 30 days',
  'Approve replies with 1 click',
  'Zero robotic AI-slop phrasing',
  'Track every verified waitlist signup',
];

function MarqueeRow({
  items,
  direction = 'left',
  speed = 32,
  onItemClick,
}: {
  items: string[];
  direction?: 'left' | 'right';
  speed?: number;
  onItemClick?: (item: string) => void;
}) {
  const tripled = [...items, ...items, ...items];
  const animName = direction === 'left' ? 'norvaMarqueeLeft' : 'norvaMarqueeRight';

  return (
    <div
      className="w-full overflow-hidden"
      style={{
        WebkitMaskImage:
          'linear-gradient(to right, transparent 0%, black 8%, black 92%, transparent 100%)',
        maskImage:
          'linear-gradient(to right, transparent 0%, black 8%, black 92%, transparent 100%)',
      }}
    >
      <style>{`
        @keyframes norvaMarqueeLeft {
          from { transform: translateX(0); }
          to   { transform: translateX(-33.333%); }
        }
        @keyframes norvaMarqueeRight {
          from { transform: translateX(-33.333%); }
          to   { transform: translateX(0); }
        }
      `}</style>
      <div
        className="inline-flex py-1"
        style={{
          animation: `${animName} ${speed}s linear infinite`,
        }}
      >
        {tripled.map((item, i) => (
          <button
            key={`${item}-${i}`}
            type="button"
            onClick={() => onItemClick?.(item)}
            className="mr-3 inline-flex cursor-pointer items-center rounded-full border border-[#7B5CF0]/15 bg-white/70 px-3.5 py-1.5 font-mono text-[11px] whitespace-nowrap text-[#5A5A66] backdrop-blur-sm transition-colors hover:border-[#7B5CF0]/45 hover:bg-[#EDE9FF]/70 hover:text-[#7B5CF0]"
          >
            {item}
          </button>
        ))}
      </div>
    </div>
  );
}

export function Marquee({ onSelectPrompt }: { onSelectPrompt?: (text: string) => void }) {
  return (
    <section className="relative z-10 space-y-2.5 pb-8">
      <MarqueeRow items={ROW1} direction="left" speed={34} onItemClick={onSelectPrompt} />
      <MarqueeRow items={ROW2} direction="right" speed={38} onItemClick={onSelectPrompt} />
    </section>
  );
}
