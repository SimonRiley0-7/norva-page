import { useRef, useState, type MouseEvent, type ReactNode } from 'react';
import { BorderBeam } from '../BorderBeam';

interface SpotlightCardProps {
  children: ReactNode;
  className?: string;
  beam?: boolean;
  beamDuration?: number;
  spotlightColor?: string;
}

/**
 * 21st.dev-inspired liquid-glass card with a pointer-tracking radial spotlight
 * and optional animated BorderBeam.
 */
export function SpotlightCard({
  children,
  className = '',
  beam = false,
  beamDuration = 8,
  spotlightColor = 'rgba(123, 92, 240, 0.11)',
}: SpotlightCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const [opacity, setOpacity] = useState(0);

  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    setPos({ x: e.clientX - rect.left, y: e.clientY - rect.top });
  };

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseEnter={() => setOpacity(1)}
      onMouseLeave={() => setOpacity(0)}
      className={`liquid-glass-card relative overflow-hidden rounded-[28px] transition-shadow duration-300 hover:shadow-[0_18px_48px_-14px_rgba(123,92,240,0.16)] ${className}`}
    >
      {beam && <BorderBeam duration={beamDuration} colorFrom="#7B5CF0" colorTo="#C4B0FA" />}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-px transition-opacity duration-300"
        style={{
          opacity,
          background: `radial-gradient(460px circle at ${pos.x}px ${pos.y}px, ${spotlightColor}, transparent 60%)`,
        }}
      />
      <div className="relative z-10">{children}</div>
    </div>
  );
}
