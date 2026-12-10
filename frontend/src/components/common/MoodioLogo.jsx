import React from 'react';

export function MoodioLogo({ size = 20 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="2" y="9" width="2.5" height="6" fill="rgb(var(--m-accent))" />
      <rect x="6.5" y="5" width="2.5" height="14" fill="rgb(var(--m-accent))" />
      <rect x="11" y="2" width="2.5" height="20" fill="rgb(var(--m-accent))" />
      <rect x="15.5" y="6" width="2.5" height="12" fill="rgb(var(--m-accent))" />
      <rect x="20" y="9" width="2.5" height="6" fill="rgb(var(--m-accent))" />
    </svg>
  );
}
