import React from 'react';

/**
 * Locked Moodio Logo (#1 Classic 5-Bar Equalizer)
 */
export function MoodioLogo({ size = 20, useCurrentColor = false }) {
  const fill = useCurrentColor ? 'currentColor' : 'rgb(var(--m-accent))';

  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="2" y="9" width="2.5" height="6" fill={fill} />
      <rect x="6.5" y="5" width="2.5" height="14" fill={fill} />
      <rect x="11" y="2" width="2.5" height="20" fill={fill} />
      <rect x="15.5" y="6" width="2.5" height="12" fill={fill} />
      <rect x="20" y="9" width="2.5" height="6" fill={fill} />
    </svg>
  );
}
