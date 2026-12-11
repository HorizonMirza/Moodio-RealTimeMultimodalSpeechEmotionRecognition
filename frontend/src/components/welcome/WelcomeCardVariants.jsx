import React from 'react';
import { useApp } from '../../context/AppContext';
import { MoodioLogo } from '../common/MoodioLogo';
import { StartMonitoringButton } from './StartMonitoringButton';

/**
 * Locked Form #5 (Offset Poster — Glossy Obsidian-Jade Card over Neutral Carbon Background)
 * Locked Subtitle #8: White -> Emerald -> White Shimmer
 */
export function WelcomeCard({ onStart }) {
  const { theme, t } = useApp();
  const isDark = theme === 'dark';
  const subtitleStyle = {
    backgroundImage: isDark
      ? 'linear-gradient(90deg, #FFFFFF 0%, #6EE7B7 50%, #FFFFFF 100%)'
      : 'linear-gradient(90deg, #0F172A 0%, #059669 50%, #0F172A 100%)',
    WebkitBackgroundClip: 'text',
    backgroundClip: 'text',
    color: 'transparent',
  };

  return (
    <div className="relative w-full max-w-lg">
      {/* Offset Back Layer */}
      <div
        className="pointer-events-none absolute inset-0 translate-x-2 translate-y-2 rounded-lg border"
        style={
          isDark
            ? {
                backgroundColor: '#030E0A',
                borderColor: 'rgba(0, 229, 153, 0.35)',
              }
            : {
                backgroundColor: '#E5F3EC',
                borderColor: 'rgba(5, 150, 105, 0.35)',
              }
        }
        aria-hidden="true"
      />

      {/* Glossy Emerald-Rimmed Front Card */}
      <div
        className="relative rounded-lg border p-6 sm:p-9 flex flex-col items-center text-center gap-4 sm:gap-5"
        style={
          isDark
            ? {
                background:
                  'linear-gradient(180deg, rgba(0, 229, 153, 0.16) 0%, #051610 24%, #020A07 100%)',
                borderColor: 'rgba(0, 229, 153, 0.48)',
                boxShadow:
                  'inset 0 1.5px 0 rgba(195, 255, 232, 0.72), inset 0 16px 28px -14px rgba(0, 229, 153, 0.45), 0 20px 44px -14px rgba(0, 0, 0, 0.92)',
                color: '#FFFFFF',
              }
            : {
                background:
                  'linear-gradient(180deg, rgba(5, 150, 105, 0.10) 0%, #FFFFFF 28%, #F6FBF8 100%)',
                borderColor: 'rgba(5, 150, 105, 0.45)',
                boxShadow:
                  'inset 0 1.5px 0 rgba(255, 255, 255, 0.9), 0 16px 36px -12px rgba(5, 150, 105, 0.18)',
                color: '#0D1B15',
              }
        }
      >
        <div className="inline-flex items-center gap-2.5">
          <MoodioLogo size={26} />
          <h1
            className="font-display text-display-lg tracking-tight uppercase"
            style={{ color: isDark ? '#FFFFFF' : '#0D1B15' }}
          >
            MOODIO
          </h1>
        </div>

        <span
          className="font-label text-[12px] font-semibold uppercase tracking-[0.18em]"
          style={subtitleStyle}
        >
          {t.brandSubtitle}
        </span>

        <p
          className="font-body text-body-md max-w-md"
          style={{ color: isDark ? '#9BAFA7' : '#4C645A' }}
        >
          {t.welcome.shortDesc}
        </p>

        <div className="pt-2 w-full flex justify-center">
          <StartMonitoringButton onClick={onStart} label={t.welcome.startBtn} />
        </div>
      </div>
    </div>
  );
}
