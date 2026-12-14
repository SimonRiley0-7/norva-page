export function Background() {
  return (
    <>
      {/* Lavender ambient orbs (matching norvaos.co.in) */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden" style={{ zIndex: 0 }}>
        <div
          className="absolute rounded-full"
          style={{
            width: 520,
            height: 520,
            background: '#C4B0FA',
            filter: 'blur(160px)',
            opacity: 0.22,
            top: '-8%',
            left: '12%',
          }}
        />
        <div
          className="absolute rounded-full"
          style={{
            width: 480,
            height: 480,
            background: '#C4B0FA',
            filter: 'blur(160px)',
            opacity: 0.18,
            bottom: '-8%',
            right: '10%',
          }}
        />
      </div>

      {/* Subtle Swiss dot grid */}
      <div className="dot-grid pointer-events-none fixed inset-0" style={{ zIndex: 0 }} />
    </>
  );
}
