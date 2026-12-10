import React from 'react';
import { MoodioLogo } from '../common/MoodioLogo';
import { StartMonitoringButton } from './StartMonitoringButton';

/**
 * Locked Form #5 (Offset Poster) + Format #6 (Original Classic) with refined copy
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

        <div className="w-full py-1.5 px-3 bg-dark-elevated/90 border border-mint-flat/40 rounded-sm">
          <span className="font-mono text-mono-sm text-dark-text-mint uppercase tracking-wider">
            REAL-TIME MULTIMODAL SPEECH EMOTION RECOGNITION
          </span>
        </div>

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
