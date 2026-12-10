import React from 'react';
import { useApp } from '../../context/AppContext';
import { MoodioLogo } from '../common/MoodioLogo';

export function TopBar() {
  const {
    t,
    lang,
    toggleLang,
    theme,
    toggleTheme,
    isMuted,
    toggleMute,
    eventLogs,
    setActiveModal,
    navigateWithTransition,
  } = useApp();

  return (
    <div className="px-page-margin pt-3 shrink-0">
      <header className="h-14 px-5 rounded-lg bg-light-surface dark:bg-dark-surface border border-light-hairline dark:border-mint-flat/35 grid grid-cols-3 items-center gap-3">
        {/* Left: Logo Only */}
        <div className="flex items-center justify-start">
          <button
            type="button"
            onClick={() => navigateWithTransition('welcome')}
            className="w-9 h-9 rounded-full inline-flex items-center justify-center border border-light-hairline dark:border-dark-hairline bg-light-canvas dark:bg-dark-canvas hover:border-mint-flat cursor-pointer transition-colors duration-state-change"
            title="Back to Welcome"
            aria-label="Back to Welcome"
          >
            <MoodioLogo size={20} />
          </button>
        </div>

        {/* Center: MOODIO + Subtitle (Centered Symmetry) */}
        <div className="flex flex-col items-center justify-center text-center min-w-0">
          <span className="font-display text-[15px] font-bold text-light-text-primary dark:text-dark-text-primary tracking-[0.2em] uppercase leading-none">
            MOODIO
          </span>
          <span className="hidden md:inline font-mono text-[10px] text-light-text-muted dark:text-dark-text-muted uppercase tracking-[0.16em] mt-1 truncate max-w-full">
            {t.brandSubtitle}
          </span>
        </div>

        {/* Right: Icon-only Mute, single EN/ID toggle, Icon-only Dark/Light */}
        <div className="flex items-center justify-end gap-2">
          {eventLogs.length > 0 && (
            <button
              type="button"
              onClick={() => setActiveModal('summary')}
              aria-label="Session Summary Report"
              title="Session Summary Report"
              className="w-8 h-8 rounded-full inline-flex items-center justify-center border border-mint-flat bg-light-elevated dark:bg-dark-elevated text-light-text-mint dark:text-dark-text-mint cursor-pointer transition-colors duration-state-change"
            >
              <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
                assessment
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={toggleMute}
            aria-label={isMuted ? 'Unmute Audio' : 'Mute Audio'}
            title={isMuted ? 'Unmute' : 'Mute'}
            className={`w-8 h-8 rounded-full inline-flex items-center justify-center border cursor-pointer transition-colors duration-state-change ${
              isMuted
                ? 'border-light-alert dark:border-dark-alert bg-light-canvas dark:bg-dark-canvas text-light-alert dark:text-dark-alert'
                : 'border-light-hairline dark:border-dark-hairline bg-light-canvas dark:bg-dark-canvas text-light-text-primary dark:text-dark-text-primary hover:border-mint-flat'
            }`}
          >
            <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
              {isMuted ? 'volume_off' : 'volume_up'}
            </span>
          </button>

          <button
            type="button"
            onClick={toggleLang}
            aria-label="Switch Language"
            title={lang === 'en' ? 'Switch to Indonesian (ID)' : 'Switch to English (EN)'}
            className="w-8 h-8 rounded-full inline-flex items-center justify-center border border-light-hairline dark:border-dark-hairline bg-light-elevated dark:bg-dark-elevated text-light-text-mint dark:text-dark-text-mint hover:border-mint-flat cursor-pointer transition-colors duration-state-change"
          >
            <span className="font-mono text-[11px] font-bold uppercase">
              {lang === 'en' ? 'EN' : 'ID'}
            </span>
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle Light/Dark Mode"
            title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            className="w-8 h-8 rounded-full inline-flex items-center justify-center border border-light-hairline dark:border-dark-hairline bg-light-canvas dark:bg-dark-canvas text-light-text-primary dark:text-dark-text-primary hover:border-mint-flat cursor-pointer transition-colors duration-state-change"
          >
            <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
              {theme === 'dark' ? 'dark_mode' : 'light_mode'}
            </span>
          </button>
        </div>
      </header>
    </div>
  );
}
