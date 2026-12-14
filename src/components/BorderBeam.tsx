interface BorderBeamProps {
  duration?: number;
  colorFrom?: string;
  colorTo?: string;
  className?: string;
}

export function BorderBeam({
  duration = 5,
  colorFrom = '#7B5CF0',
  colorTo = '#C4B0FA',
  className = '',
}: BorderBeamProps) {
  return (
    <span
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit] ${className}`}
      style={{ zIndex: 1 }}
    >
      <span
        style={{
          position: 'absolute',
          inset: 0,
          borderRadius: 'inherit',
          background: `conic-gradient(from calc(var(--angle, 0deg) - 30deg) at 50% 50%, transparent 0deg, ${colorFrom} 30deg, ${colorTo} 60deg, transparent 90deg)`,
          WebkitMask: 'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
          WebkitMaskComposite: 'xor',
          maskComposite: 'exclude',
          padding: '1.25px',
          animation: `borderBeamSpin ${duration}s linear infinite`,
        }}
      />
      <style>{`
        @property --angle {
          syntax: '<angle>';
          initial-value: 0deg;
          inherits: false;
        }
        @keyframes borderBeamSpin {
          to { --angle: 360deg; }
        }
      `}</style>
    </span>
  );
}
