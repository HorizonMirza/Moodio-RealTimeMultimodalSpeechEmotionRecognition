import React from 'react';

/**
 * Locked Background #5: Glossy Emerald Sunburst Rays + Ambient Luminous Edges
 */
export function WelcomeBackground() {
  const rays = Array.from({ length: 16 }, (_, i) => i);

  return (
    <div
      className="pointer-events-none fixed inset-0 overflow-hidden bg-dark-canvas flex items-center justify-center"
      aria-hidden="true"
    >
      {/* Sunburst Rays */}
      <svg className="w-[150vmax] h-[150vmax] shrink-0" viewBox="-100 -100 200 200">
        {rays.map((i) => {
          const a1 = (i * 22.5 * Math.PI) / 180;
          const a2 = ((i * 22.5 + 11.25) * Math.PI) / 180;
          const x1 = Math.cos(a1) * 140;
          const y1 = Math.sin(a1) * 140;
          const x2 = Math.cos(a2) * 140;
          const y2 = Math.sin(a2) * 140;
          return (
            <polygon
              key={i}
              points={`0,0 ${x1},${y1} ${x2},${y2}`}
              fill={i % 2 === 0 ? 'var(--m-ray-a)' : 'var(--m-ray-b)'}
              stroke="var(--m-ray-stroke)"
              strokeWidth="0.35"
            />
          );
        })}
      </svg>

      {/* Luminous Glossy Ambient Spots (inspired by Midnight Emerald palette reference) */}
      <div
        className="absolute -left-24 top-1/4 w-80 h-80 rounded-full blur-3xl opacity-55"
        style={{ background: 'radial-gradient(circle, var(--m-glow-strong) 0%, transparent 70%)' }}
      />
      <div
        className="absolute -right-24 top-1/3 w-80 h-80 rounded-full blur-3xl opacity-55"
        style={{ background: 'radial-gradient(circle, var(--m-glow-strong) 0%, transparent 70%)' }}
      />
      <div
        className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[560px] h-[360px] rounded-full blur-3xl opacity-35"
        style={{ background: 'radial-gradient(circle, var(--m-glow) 0%, transparent 72%)' }}
      />
    </div>
  );
}
