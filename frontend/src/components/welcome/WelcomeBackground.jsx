import React from 'react';
import { useApp } from '../../context/AppContext';

/**
 * Locked Background #5: Sunburst Rays matched to Neutral Carbon & Pure Off-White (Palette #9)
 */
export function WelcomeBackground() {
  const { theme } = useApp();
  const isDark = theme === 'dark';
  const rays = Array.from({ length: 16 }, (_, i) => i);

  const canvasBg = isDark ? '#121212' : '#EAECEF';
  const fillEven = isDark ? '#181818' : '#E2E6EA';
  const fillOdd = isDark ? '#121212' : '#EAECEF';
  const strokeColor = isDark ? '#262626' : '#D1D6DB';

  return (
    <div
      className="pointer-events-none fixed inset-0 overflow-hidden flex items-center justify-center transition-colors duration-200"
      style={{ backgroundColor: canvasBg }}
      aria-hidden="true"
    >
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
              fill={i % 2 === 0 ? fillEven : fillOdd}
              stroke={strokeColor}
              strokeWidth="0.35"
            />
          );
        })}
      </svg>
    </div>
  );
}
