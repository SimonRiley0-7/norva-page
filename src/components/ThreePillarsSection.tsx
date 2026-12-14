export function ThreePillarsSection() {
  return (
    <section className="relative z-10 py-20 md:py-24">
      <div className="mx-auto max-w-[1160px] px-6 md:px-10">
        <div className="mx-auto mb-12 max-w-[540px] text-center">
          <h2 className="text-[34px] leading-[1.1] font-medium tracking-tight text-[#17171C] sm:text-[44px]">
            Three things{' '}
            <span className="font-serif font-normal text-[#7B5CF0] italic">nobody else has.</span>
          </h2>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {/* Pillar 1: Funnel SVG */}
          <div className="liquid-glass-card flex flex-col items-center justify-between rounded-[28px] p-7 text-center">
            <div className="text-[28px] font-semibold tracking-tight text-[#17171C]">0%</div>
            <svg viewBox="0 0 220 150" className="my-5 h-36 w-full max-w-[210px]" fill="none">
              {Array.from({ length: 14 }).map((_, i) => {
                const y = 14 + i * 9;
                const rx = Math.max(4, 92 - i * 6.5);
                return (
                  <ellipse
                    key={i}
                    cx="110"
                    cy={y}
                    rx={rx}
                    ry="4"
                    stroke={i === 13 ? '#7B5CF0' : '#17171C'}
                    strokeOpacity={i === 13 ? 1 : 0.65}
                    strokeWidth="1.2"
                  />
                );
              })}
            </svg>
            <p className="text-[14px] leading-relaxed text-[#5A5A66]">
              AI-slop &amp; off-topic fact leakage via abstract Voice DNA &amp; verified{' '}
              <code className="font-mono text-xs text-[#17171C]">key_facts</code>
            </p>
          </div>

          {/* Pillar 2: Rule-Scan Lines SVG */}
          <div className="liquid-glass-card flex flex-col items-center justify-between rounded-[28px] p-7 text-center">
            <div className="w-full">
              <div className="relative mx-auto my-2 flex h-44 w-full max-w-[230px] items-center justify-end">
                <svg viewBox="0 0 220 160" className="h-full w-full" fill="none">
                  {Array.from({ length: 17 }).map((_, i) => {
                    const y = 10 + i * 8.5;
                    return (
                      <line
                        key={i}
                        x1="8"
                        y1={y}
                        x2="112"
                        y2={y}
                        stroke="#17171C"
                        strokeOpacity="0.45"
                        strokeWidth="1.1"
                      />
                    );
                  })}
                  <rect x="66" y="74" width="8" height="8" fill="#7B5CF0" rx="1.5" />
                  <rect
                    x="104"
                    y="10"
                    width="106"
                    height="136"
                    rx="10"
                    fill="#FFFFFF"
                    stroke="#17171C"
                    strokeOpacity="0.75"
                    strokeWidth="1.25"
                  />
                  <text
                    x="157"
                    y="85"
                    textAnchor="middle"
                    fill="#17171C"
                    fontSize="26"
                    fontWeight="600"
                    fontFamily="Switzer, sans-serif"
                  >
                    100%
                  </text>
                </svg>
              </div>
            </div>
            <p className="mt-3 text-[14px] leading-relaxed text-[#5A5A66]">
              subreddit link-rule &amp; karma compliance with deterministic 90-minute pacing
            </p>
          </div>

          {/* Pillar 3: Stacked Coin / Serverless SVG */}
          <div className="liquid-glass-card flex flex-col items-center justify-between rounded-[28px] p-7 text-center">
            <div className="text-[28px] font-semibold tracking-tight text-[#17171C]">$0/mo</div>
            <svg viewBox="0 0 220 150" className="my-5 h-36 w-full max-w-[210px]" fill="none">
              {Array.from({ length: 8 }).map((_, i) => {
                const offset = (7 - i) * 3.5;
                const isTop = i === 7;
                return (
                  <ellipse
                    key={i}
                    cx="110"
                    cy={76 - offset}
                    rx="56"
                    ry="34"
                    transform={`rotate(-22 110 ${76 - offset})`}
                    fill={isTop ? '#FAF9F7' : 'none'}
                    stroke={isTop ? '#7B5CF0' : '#17171C'}
                    strokeOpacity={isTop ? 1 : 0.6}
                    strokeWidth={isTop ? '1.6' : '1.15'}
                  />
                );
              })}
            </svg>
            <p className="text-[14px] leading-relaxed text-[#5A5A66]">
              serverless beta stack on Vercel, Supabase RLS, pg_cron &amp; Modal L4 GPU
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
