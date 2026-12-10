import React from 'react';
import { MoodioLogo } from '../common/MoodioLogo';
import { StartMonitoringButton } from './StartMonitoringButton';

/**
 * Locked Form #5 (Offset Poster) matched to Palette #9 (Neutral Carbon & Pure Off-White)
 */
export function WelcomeCard({ onStart }) {
  return (
    <div className="relative w-full max-w-lg">
      <div
        className="pointer-events-none absolute inset-0 translate-x-2 translate-y-2 rounded-2xl border-2"
        style={{
          backgroundColor: 'var(--p-inner)',
          borderColor: 'var(--p-border)',
        }}
        aria-hidden="true"
      />
      <div
        className="relative rounded-2xl border-2 p-9 flex flex-col items-center text-center gap-5"
        style={{
          backgroundColor: 'var(--p-card)',
          borderColor: 'var(--p-border)',
          color: 'var(--p-text)',
        }}
      >
        <div className="inline-flex items-center gap-2.5">
          <MoodioLogo size={26} />
          <h1
            className="font-display text-display-lg tracking-tight uppercase"
            style={{ color: 'var(--p-text)' }}
          >
            MOODIO
          </h1>
        </div>

        <span
          className="font-label text-[12px] font-semibold uppercase tracking-[0.18em]"
          style={{ color: 'var(--p-accent)' }}
        >
          REAL-TIME MULTIMODAL SPEECH EMOTION RECOGNITION
        </span>

        <p className="font-body text-body-md max-w-md" style={{ color: 'var(--p-muted)' }}>
          Detecting Happy, Sad, Angry, and Neutral emotions from live voice and recorded calls.
        </p>

        <div className="pt-2 w-full flex justify-center">
          <StartMonitoringButton onClick={onStart} label="START MONITORING" />
        </div>
      </div>
    </div>
  );
}
