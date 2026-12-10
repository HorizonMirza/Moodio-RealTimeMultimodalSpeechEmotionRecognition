import React from 'react';

/**
 * Locked Hover #4: Live Waveform Bars Activate (Palette #9 — Clean, Zero Excessive Glow)
 */
export function StartMonitoringButton({ onClick, label = 'START MONITORING' }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="hover-wave-btn group w-full sm:w-auto min-w-[270px] px-8 py-3.5 rounded-full font-bold cursor-pointer transition-opacity duration-150 hover:opacity-95"
      style={{
        backgroundColor: 'var(--p-accent)',
        color: 'var(--p-accent-text)',
      }}
    >
      <span className="inline-flex items-center justify-center gap-3 font-label text-label-lg uppercase tracking-widest">
        <span className="inline-flex items-center gap-0.5 h-4" aria-hidden="true">
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              className="btn-wave-bar w-0.5 h-full bg-current"
              style={{ animationDelay: `${i * 0.12}s` }}
            />
          ))}
        </span>
        <span>{label}</span>
        <span className="inline-flex items-center gap-0.5 h-4" aria-hidden="true">
          {[2, 1, 0].map((i) => (
            <span
              key={i}
              className="btn-wave-bar w-0.5 h-full bg-current"
              style={{ animationDelay: `${i * 0.12}s` }}
            />
          ))}
        </span>
      </span>
    </button>
  );
}
