import React from 'react';
import { MoodioLogo } from '../common/MoodioLogo';
import { StartMonitoringButton } from './StartMonitoringButton';

/**
 * Locked Form #5 (Offset Poster) + Format #6 + Subtitle #3 (Minimalist Gradient Text)
 */
export function WelcomeCard({ onStart }) {
  return (
    <div className="relative w-full max-w-lg">
      <div
        className="pointer-events-none absolute inset-0 translate-x-2 translate-y-2 rounded bg-dark-elevated border-2 border-mint-flat/80"
        aria-hidden="true"
      />
      <article className="relative border-2 border-mint-flat rounded p-9 flex flex-col items-center text-center gap-5">
        <div className="inline-flex items-center gap-2.5">
          <MoodioLogo size={26} />
          <h1 className="font-display text-display-lg text-dark-text-primary tracking-tight uppercase">
            MOODIO
          </h1>
        </div>

        <span
          className="font-label text-[12px] font-semibold uppercase tracking-[0.18em] bg-clip-text text-transparent"
          style={{
            backgroundImage: 'linear-gradient(90deg, #00E599 0%, #C9FFEA 50%, #00E599 100%)',
          }}
        >
          REAL-TIME MULTIMODAL SPEECH EMOTION RECOGNITION
        </span>

        <p className="font-body text-body-md text-dark-text-muted max-w-md">
          Detecting Happy, Sad, Angry, and Neutral emotions from live voice and recorded calls.
        </p>

        <div className="pt-2 w-full flex justify-center">
          <StartMonitoringButton onClick={onStart} label="START MONITORING" />
        </div>
      </article>
    </div>
  );
}
