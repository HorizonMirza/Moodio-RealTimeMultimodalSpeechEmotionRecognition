import React from 'react';
import { useApp } from '../../context/AppContext';

/**
 * Locked Transition #15: Cinema Letterbox Bars (Slow, 1300ms) for Welcome <-> App
 */
export function TransitionOverlay() {
  const { activeTransition } = useApp();
  if (!activeTransition) return null;

  return (
    <div
      key={activeTransition.key}
      className="pointer-events-none fixed inset-0 z-[100] overflow-hidden"
    >
      <div
        className="o-slow-shutter-t absolute inset-x-0 top-0 h-1/2 bg-black border-b border-mint-flat/70"
        style={{ boxShadow: '0 6px 24px rgba(0, 229, 153, 0.4)' }}
      />
      <div
        className="o-slow-shutter-b absolute inset-x-0 bottom-0 h-1/2 bg-black border-t border-mint-flat/70"
        style={{ boxShadow: '0 -6px 24px rgba(0, 229, 153, 0.4)' }}
      />
    </div>
  );
}
