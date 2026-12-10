import React from 'react';
import { useApp } from '../../context/AppContext';

/**
 * Locked Dark <-> Light Transition #8: Emerald Flash Glint
 */
export function ThemeLangOverlay() {
  const { activeSwitchAnim } = useApp();
  if (!activeSwitchAnim) return null;

  return (
    <div
      key={activeSwitchAnim.key}
      className="sw-glint pointer-events-none fixed inset-0 z-[95]"
      style={{
        background:
          'radial-gradient(circle at 85% 8%, rgba(0, 229, 153, 0.45) 0%, transparent 65%)',
      }}
    />
  );
}
