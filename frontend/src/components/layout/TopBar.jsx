import React from 'react';
import { useApp } from '../../context/AppContext';
import { MoodioLogo } from '../common/MoodioLogo';

/**
 * Locked Sound / Mute Icon (#1 Classic Speaker + Cross with larger crisp X)
 */
function SoundIcon({ muted = false }) {
  return muted ? (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.85"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
      <line x1="22.5" y1="8.5" x2="15.5" y2="15.5" strokeWidth="2.0" />
      <line x1="15.5" y1="8.5" x2="22.5" y2="15.5" strokeWidth="2.0" />
    </svg>
  ) : (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
      <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
      <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
    </svg>
  );
}

function ThemeIcon({ isDark }) {
  return isDark ? (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
    </svg>
  ) : (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
    </svg>
  );
}

function GlobeIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" />
      <line x1="2" y1="12" x2="22" y2="12" />
      <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
    </svg>
  );
}

/**
 * Final Locked TopBar:
 * - Logo #1 (Classic 5-Bar Equalizer)
 * - Subtitle #8 (White -> Emerald -> White Shimmer)
 * - Sound Icon #1 (larger X on mute), Dark/Light #6 blur morph, EN/ID #7 scale pulse
 */
export function TopBar() {
  const {
    t,
    lang,
    switchLangWithTransition,
    theme,
    switchThemeWithTransition,
    isMuted,
    toggleMute,
    navigateWithTransition,
  } = useApp();

  const isDark = theme === 'dark';
  const langLabel = lang === 'en' ? 'EN' : 'ID';

  // Locked Subtitle #8: White -> Emerald -> White Shimmer
  const subtitleStyle = {
    backgroundImage: isDark
      ? 'linear-gradient(90deg, #FFFFFF 0%, #6EE7B7 50%, #FFFFFF 100%)'
      : 'linear-gradient(90deg, #0F172A 0%, #059669 50%, #0F172A 100%)',
    WebkitBackgroundClip: 'text',
    backgroundClip: 'text',
    color: 'transparent',
  };

  const iconBtnClass =
    'tb-hover-5 h-8 shrink-0 rounded-full border border-[#CBD5E1] dark:border-mint-flat/40 bg-[#F1F5F9] dark:bg-[#03110C] text-black dark:text-white inline-flex items-center justify-center cursor-pointer transition-all duration-150';

  return (
    <div className="px-3 sm:px-page-margin pt-3 shrink-0">
      <div className="relative h-12 sm:h-14 px-3 sm:px-5 rounded-full bg-light-surface/95 dark:bg-[#030F0B]/95 border border-light-hairline dark:border-mint-flat/35 grid grid-cols-3 items-center gap-2 sm:gap-3 transition-colors duration-200">
        {/* Left: Logo Only */}
        <div className="flex items-center justify-start">
          <button
            type="button"
            onClick={() => navigateWithTransition('welcome')}
            className="tb-hover-5 w-8 h-8 sm:w-9 sm:h-9 shrink-0 rounded-full inline-flex items-center justify-center border border-[#CBD5E1] dark:border-dark-hairline bg-[#F1F5F9] dark:bg-dark-canvas text-black dark:text-white cursor-pointer transition-all duration-150"
            title={t.topbar.backWelcome}
            aria-label={t.topbar.backWelcome}
          >
            <MoodioLogo size={20} useCurrentColor />
          </button>
        </div>

        {/* Center: MOODIO + Locked Subtitle #8 */}
        <div className="flex flex-col items-center justify-center text-center min-w-0">
          <span className="font-display text-[15px] font-bold text-black dark:text-white tracking-[0.2em] uppercase leading-none">
            MOODIO
          </span>
          <span
            className="hidden md:inline font-mono text-[10px] font-semibold uppercase tracking-[0.16em] mt-1 truncate max-w-full"
            style={subtitleStyle}
          >
            {t.brandSubtitle}
          </span>
        </div>

        {/* Right: Sound -> Dark/Light -> ID/EN */}
        <div className="flex items-center justify-end gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={toggleMute}
            aria-label={isMuted ? t.topbar.unmute : t.topbar.mute}
            title={isMuted ? t.topbar.unmute : t.topbar.mute}
            className={`w-8 ${iconBtnClass}`}
          >
            <SoundIcon muted={isMuted} />
          </button>

          <button
            type="button"
            onClick={switchThemeWithTransition}
            aria-label={isDark ? t.topbar.switchLight : t.topbar.switchDark}
            title={isDark ? t.topbar.switchLight : t.topbar.switchDark}
            className={`w-8 ${iconBtnClass}`}
          >
            <ThemeIcon isDark={isDark} />
          </button>

          <button
            type="button"
            onClick={switchLangWithTransition}
            aria-label={t.topbar.switchLang}
            title={t.topbar.switchLang}
            className={`w-8 sm:w-auto sm:px-2.5 sm:gap-1.5 ${iconBtnClass}`}
          >
            <span className="hidden sm:inline-flex">
              <GlobeIcon />
            </span>
            <span className="font-mono text-[10.5px] sm:text-[11px] font-bold">{langLabel}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
