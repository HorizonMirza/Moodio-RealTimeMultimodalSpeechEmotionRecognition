import React from 'react';
import { useApp } from '../../context/AppContext';
import { MoodioLogo } from '../common/MoodioLogo';

function SoundActiveIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
      <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
      <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
    </svg>
  );
}

/** Locked Mute Icon #2: Speaker + Small Cross (White in Dark, Black in Light — no red) */
function MuteIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
      <line x1="21" y1="10" x2="17" y2="14" />
      <line x1="17" y1="10" x2="21" y2="14" />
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

  const pillBarStyle = isDark
    ? { boxShadow: 'inset 0 1px 0 rgba(0,229,153,0.5), 0 8px 24px -10px rgba(0,0,0,0.85)' }
    : { boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.9), 0 8px 24px -12px rgba(15,94,66,0.22)' };

  const rimStyle = isDark
    ? { boxShadow: 'inset 0 1px 0 rgba(0,229,153,0.7), 0 0 12px -4px rgba(0,229,153,0.35)' }
    : { boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.95), 0 2px 8px -2px rgba(15,94,66,0.18)' };

  // Locked Hover #5 (tb-hover-5) + White in Dark Mode, Black in Light Mode
  const iconBtnClass =
    'tb-hover-5 h-8 rounded-full border border-light-hairline dark:border-mint-flat/40 bg-light-elevated dark:bg-[#03110C] text-black dark:text-white inline-flex items-center justify-center cursor-pointer transition-all duration-150';

  return (
    <div className="px-page-margin pt-3 shrink-0">
      <div
        className="relative h-14 px-5 rounded-full bg-light-surface/95 dark:bg-[#030F0B]/95 border border-light-hairline dark:border-mint-flat/35 grid grid-cols-3 items-center gap-3 transition-colors duration-200"
        style={pillBarStyle}
      >
        {/* Left: Logo Only — White in Dark, Black in Light, Hover #5 */}
        <div className="flex items-center justify-start">
          <button
            type="button"
            onClick={() => navigateWithTransition('welcome')}
            className="tb-hover-5 w-9 h-9 rounded-full inline-flex items-center justify-center border border-light-hairline dark:border-dark-hairline bg-light-canvas dark:bg-dark-canvas text-black dark:text-white cursor-pointer transition-all duration-150"
            title="Back to Welcome"
            aria-label="Back to Welcome"
          >
            <MoodioLogo size={20} useCurrentColor />
          </button>
        </div>

        {/* Center: MOODIO + Adaptive Gradient Subtitle */}
        <div className="flex flex-col items-center justify-center text-center min-w-0">
          <span className="font-display text-[15px] font-bold text-black dark:text-white tracking-[0.2em] uppercase leading-none">
            MOODIO
          </span>
          <span
            className="hidden md:inline font-mono text-[10px] font-semibold uppercase tracking-[0.16em] mt-1 truncate max-w-full bg-clip-text text-transparent"
            style={{
              backgroundImage: isDark
                ? 'linear-gradient(90deg, #00E599 0%, #C9FFEA 50%, #00E599 100%)'
                : 'linear-gradient(90deg, #0B4F38 0%, #00A86B 50%, #0B4F38 100%)',
            }}
          >
            {t.brandSubtitle}
          </span>
        </div>

        {/* Right: Sound -> Dark/Light -> ID/EN (White in Dark, Black in Light, Mute #2 no red) */}
        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={toggleMute}
            aria-label={isMuted ? 'Unmute Audio' : 'Mute Audio'}
            title={isMuted ? 'Unmute' : 'Mute'}
            style={rimStyle}
            className={`w-8 ${iconBtnClass}`}
          >
            {isMuted ? <MuteIcon /> : <SoundActiveIcon />}
          </button>

          <button
            type="button"
            onClick={switchThemeWithTransition}
            aria-label="Toggle Light/Dark Mode"
            title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            style={rimStyle}
            className={`w-8 ${iconBtnClass}`}
          >
            <ThemeIcon isDark={isDark} />
          </button>

          <button
            type="button"
            onClick={switchLangWithTransition}
            aria-label="Switch Language"
            title={lang === 'en' ? 'Switch to Indonesian (ID)' : 'Switch to English (EN)'}
            style={rimStyle}
            className={`px-2.5 gap-1.5 ${iconBtnClass}`}
          >
            <GlobeIcon />
            <span className="font-mono text-[11px] font-bold">{langLabel}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
