import React, { useEffect, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { MoodioLogo } from '../common/MoodioLogo';

function formatElapsed(sec) {
  const mm = String(Math.floor(sec / 60)).padStart(2, '0');
  const ss = String(sec % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

export function TopBar() {
  const {
    t,
    lang,
    toggleLang,
    toggleTheme,
    isMuted,
    toggleMute,
    resetSession,
    liveStatus,
    elapsedSeconds,
    mode,
    offlineStatus,
    currentEmotion,
    eventLogs,
    setActiveModal,
    navigateWithTransition,
  } = useApp();

  const [clock, setClock] = useState(() => new Date().toTimeString().slice(0, 8));

  useEffect(() => {
    const id = setInterval(() => {
      setClock(new Date().toTimeString().slice(0, 8));
    }, 1000);
    return () => clearInterval(id);
  }, []);

  const isAngry = currentEmotion.label === 'Angry';

  let pillText = t.topbar.standby;
  let pillBorder = 'border-light-hairline dark:border-dark-hairline';
  let pillBg = 'bg-light-canvas dark:bg-dark-canvas';
  let pillTextColor = 'text-light-text-muted dark:text-dark-text-muted';
  let dotColor = 'bg-light-text-muted dark:bg-dark-text-muted';

  if (mode === 'live' && liveStatus === 'recording') {
    if (isAngry) {
      pillText = `${t.topbar.angryAlert} • ${formatElapsed(elapsedSeconds)}`;
      pillBorder = 'border-light-alert dark:border-dark-alert';
      pillBg = 'bg-light-canvas dark:bg-dark-canvas';
      pillTextColor = 'text-light-alert dark:text-dark-alert';
      dotColor = 'bg-light-alert dark:bg-dark-alert';
    } else {
      pillText = `${t.topbar.liveRecording} • ${formatElapsed(elapsedSeconds)}`;
      pillBorder = 'border-mint-flat';
      pillBg = 'bg-light-elevated dark:bg-dark-elevated';
      pillTextColor = 'text-light-text-mint dark:text-dark-text-mint';
      dotColor = 'bg-mint-flat';
    }
  } else if (mode === 'offline' && offlineStatus === 'processing') {
    pillText = t.topbar.offlineProcessing;
    pillBorder = 'border-mint-flat';
    pillBg = 'bg-light-elevated dark:bg-dark-elevated';
    pillTextColor = 'text-light-text-mint dark:text-dark-text-mint';
    dotColor = 'bg-mint-flat';
  } else if (mode === 'offline') {
    pillText = t.topbar.offlineReady;
    pillBorder = 'border-light-hairline dark:border-dark-hairline';
    pillBg = 'bg-light-elevated dark:bg-dark-elevated';
    pillTextColor = 'text-light-text-mint dark:text-dark-text-mint';
    dotColor = 'bg-mint-flat';
  }

  return (
    <header className="h-14 px-gutter-lg bg-light-surface dark:bg-dark-surface border-b border-light-hairline dark:border-dark-hairline flex items-center justify-between gap-gutter-md shrink-0">
      <div className="flex items-center gap-gutter-md min-w-0">
        <button
          type="button"
          onClick={(e) => navigateWithTransition('welcome', e)}
          className="flex items-center gap-gutter-sm cursor-pointer shrink-0"
          title="Back to Welcome"
        >
          <MoodioLogo size={20} />
          <span className="font-label text-label-lg text-light-text-primary dark:text-dark-text-primary tracking-widest uppercase">
            MOODIO
          </span>
        </button>
        <span
          className="hidden xl:inline-block h-4 w-px bg-light-hairline dark:bg-dark-hairline shrink-0"
          aria-hidden="true"
        />
        <span className="hidden xl:inline font-label text-label-sm text-light-text-muted dark:text-dark-text-muted uppercase tracking-wider truncate">
          {t.brandSubtitle}
        </span>
      </div>

      <div
        className={`flex items-center gap-gutter-sm px-gutter-md py-gutter-xs rounded-full border ${pillBorder} ${pillBg} shrink-0`}
      >
        <span className={`w-2 h-2 rounded-full ${dotColor}`} aria-hidden="true" />
        <span className={`font-mono text-mono-sm uppercase tabular-nums ${pillTextColor}`}>
          {pillText}
        </span>
      </div>

      <div className="flex items-center gap-gutter-sm shrink-0">
        <button
          type="button"
          onClick={toggleMute}
          className={`px-gutter-sm py-gutter-xs rounded border cursor-pointer transition-colors duration-state-change ${
            isMuted
              ? 'border-light-alert dark:border-dark-alert bg-light-canvas dark:bg-dark-canvas text-light-alert dark:text-dark-alert'
              : 'border-light-hairline dark:border-dark-hairline bg-light-canvas dark:bg-dark-canvas text-light-text-primary dark:text-dark-text-primary'
          }`}
        >
          <span className="font-label text-label-sm uppercase">
            {isMuted ? t.topbar.muted : t.topbar.mute}
          </span>
        </button>

        <button
          type="button"
          onClick={resetSession}
          className="px-gutter-sm py-gutter-xs rounded border border-light-hairline dark:border-dark-hairline bg-light-canvas dark:bg-dark-canvas text-light-text-primary dark:text-dark-text-primary hover:border-mint-flat cursor-pointer transition-colors duration-state-change"
        >
          <span className="font-label text-label-sm uppercase">{t.topbar.reset}</span>
        </button>

        {eventLogs.length > 0 && (
          <button
            type="button"
            onClick={() => setActiveModal('summary')}
            className="hidden md:inline-flex px-gutter-sm py-gutter-xs rounded border border-mint-flat bg-light-elevated dark:bg-dark-elevated text-light-text-mint dark:text-dark-text-mint cursor-pointer"
          >
            <span className="font-label text-label-sm uppercase">{t.topbar.summary}</span>
          </button>
        )}

        <button
          type="button"
          onClick={toggleLang}
          className="px-gutter-sm py-gutter-xs rounded border border-light-hairline dark:border-dark-hairline bg-light-elevated dark:bg-dark-elevated text-light-text-mint dark:text-dark-text-mint cursor-pointer"
          title="Switch Language (EN / ID)"
        >
          <span className="font-label text-label-sm uppercase">
            {lang === 'en' ? 'EN | ID' : 'ID | EN'}
          </span>
        </button>

        <button
          type="button"
          onClick={toggleTheme}
          aria-label="Toggle Light/Dark Mode"
          className="w-8 h-8 inline-flex items-center justify-center rounded border border-light-hairline dark:border-dark-hairline bg-light-canvas dark:bg-dark-canvas text-light-text-primary dark:text-dark-text-primary hover:border-mint-flat cursor-pointer"
        >
          <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
            contrast
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveModal('settings')}
          aria-label="System Settings"
          className="w-8 h-8 inline-flex items-center justify-center rounded border border-light-hairline dark:border-dark-hairline bg-light-canvas dark:bg-dark-canvas text-light-text-primary dark:text-dark-text-primary hover:border-mint-flat cursor-pointer"
        >
          <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
            settings
          </span>
        </button>

        <span className="hidden sm:inline font-mono text-mono-sm text-light-text-mint dark:text-dark-text-mint tabular-nums pl-gutter-xs">
          {clock}
        </span>
      </div>
    </header>
  );
}
