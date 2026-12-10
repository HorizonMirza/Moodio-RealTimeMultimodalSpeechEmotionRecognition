import React from 'react';

/**
 * Locked Hover #4: Live Waveform Bars Activate (Glossy Emerald Finish)
 */
export function StartMonitoringButton({ onClick, label = 'START MONITORING' }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="hover-wave-btn glossy-emerald-btn group w-full sm:w-auto min-w-[270px] px-8 py-3.5 rounded border border-dark-text-mint/40 text-on-mint-flat cursor-pointer transition-all duration-150"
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
