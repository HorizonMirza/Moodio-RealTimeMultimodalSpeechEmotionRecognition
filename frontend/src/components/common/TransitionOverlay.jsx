import React from 'react';
import { useApp } from '../../context/AppContext';

export function TransitionOverlay() {
  const { activeTransition } = useApp();
  if (!activeTransition) return null;

  const { direction, variant, key } = activeTransition;

  if (variant === 3) {
    // 3. Horizontal Curtain Wipe
    return (
      <div
        key={key}
        className={`pointer-events-none fixed inset-0 z-[100] bg-[#03140E] border-x-2 border-mint-flat flex items-center justify-center ${
          direction === 'toApp' ? 'ov-gen-curtain-rl' : 'ov-gen-curtain-lr'
        }`}
        style={{ boxShadow: '0 0 40px rgba(0, 229, 153, 0.45)' }}
      >
        <span className="font-mono text-mono-md text-mint-flat tracking-[0.35em] uppercase">
          MOODIO
        </span>
      </div>
    );
  }

  if (variant === 5) {
    // 5. Diagonal Slash Wipe
    return (
      <div key={key} className="pointer-events-none fixed inset-0 z-[100] overflow-hidden">
        <div
          className="ov-gen-diag absolute -inset-y-8 -inset-x-32 bg-[#03140E] border-x-2 border-mint-flat"
          style={{ boxShadow: '0 0 40px rgba(0, 229, 153, 0.5)' }}
        />
      </div>
    );
  }

  if (variant === 6) {
    // 6. Center Iris Reveal
    return (
      <div
        key={key}
        className="ov-gen-iris pointer-events-none fixed inset-0 z-[100]"
        style={{
          background:
            'radial-gradient(circle at 50% 50%, rgba(0, 229, 153, 0.35) 0%, #03140E 45%, #020A07 85%)',
        }}
      />
    );
  }

  if (variant === 7) {
    // 7. Split Side Doors (Left / Right)
    return (
      <div key={key} className="pointer-events-none fixed inset-0 z-[100] overflow-hidden">
        <div
          className="ov-gen-side-l absolute inset-y-0 left-0 w-1/2 bg-[#03140E] border-r-2 border-mint-flat"
          style={{ boxShadow: '6px 0 24px rgba(0, 229, 153, 0.4)' }}
        />
        <div
          className="ov-gen-side-r absolute inset-y-0 right-0 w-1/2 bg-[#03140E] border-l-2 border-mint-flat"
          style={{ boxShadow: '-6px 0 24px rgba(0, 229, 153, 0.4)' }}
        />
      </div>
    );
  }

  if (variant === 8) {
    // 8. Top-Bottom Shutter (Slow)
    return (
      <div key={key} className="pointer-events-none fixed inset-0 z-[100] overflow-hidden">
        <div
          className="ov-gen-shutter-t absolute inset-x-0 top-0 h-1/2 bg-[#03140E] border-b-2 border-mint-flat"
          style={{ boxShadow: '0 6px 24px rgba(0, 229, 153, 0.4)' }}
        />
        <div
          className="ov-gen-shutter-b absolute inset-x-0 bottom-0 h-1/2 bg-[#03140E] border-t-2 border-mint-flat"
          style={{ boxShadow: '0 -6px 24px rgba(0, 229, 153, 0.4)' }}
        />
      </div>
    );
  }

  if (variant === 9) {
    // 9. Venetian Blinds Sweep (5 staggered vertical columns)
    return (
      <div key={key} className="pointer-events-none fixed inset-0 z-[100] grid grid-cols-5">
        {[0, 1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="ov-gen-blind h-full bg-[#03140E] border-x border-mint-flat/35"
            style={{ animationDelay: `${i * 55}ms` }}
          />
        ))}
      </div>
    );
  }

  return null;
}
