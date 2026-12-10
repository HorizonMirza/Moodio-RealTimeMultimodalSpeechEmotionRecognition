import React from 'react';
import { useApp } from '../context/AppContext';
import { MoodioLogo } from '../components/common/MoodioLogo';

export function WelcomePage() {
  const { t, lang, toggleLang, toggleTheme, enterDashboard } = useApp();

  return (
    <div className="min-h-screen flex flex-col justify-between bg-light-canvas dark:bg-dark-canvas text-light-text-primary dark:text-dark-text-primary bg-tech-grid">
      <header className="w-full px-gutter-xl py-gutter-lg flex items-center justify-between border-b border-light-hairline dark:border-dark-hairline bg-light-surface dark:bg-dark-canvas">
        <div className="flex items-center gap-gutter-sm">
          <MoodioLogo size={24} />
          <span className="font-label text-label-lg text-light-text-primary dark:text-dark-text-primary tracking-widest uppercase">
            MOODIO
          </span>
        </div>

        <div className="flex items-center gap-gutter-md">
          <span className="hidden sm:inline font-mono text-mono-sm text-light-text-muted dark:text-dark-text-muted tabular-nums">
            v2.4 • MULTIMODAL SER
          </span>
          <button
            type="button"
            onClick={toggleLang}
            className="font-label text-label-sm px-gutter-sm py-gutter-xs rounded-sm bg-light-elevated dark:bg-dark-elevated border border-light-hairline dark:border-dark-hairline text-light-text-mint dark:text-dark-text-mint uppercase cursor-pointer"
          >
            {lang === 'en' ? 'EN | ID' : 'ID | EN'}
          </button>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle Light/Dark Mode"
            className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded border border-light-hairline dark:border-dark-hairline bg-light-canvas dark:bg-dark-surface text-light-text-primary dark:text-dark-text-primary cursor-pointer"
          >
            <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
              contrast
            </span>
            <span className="font-label text-label-sm uppercase">DARK / LIGHT</span>
          </button>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center p-gutter-xl">
        <article className="bg-light-surface dark:bg-dark-surface border border-light-hairline dark:border-dark-hairline rounded w-full max-w-xl p-section flex flex-col gap-gutter-xl">
          <div className="flex items-center justify-between gap-gutter-md border-b border-light-hairline dark:border-dark-hairline pb-gutter-lg">
            <div className="flex items-center gap-gutter-md">
              <div className="w-12 h-12 rounded bg-light-elevated dark:bg-dark-elevated border border-light-hairline dark:border-dark-hairline flex items-center justify-center shrink-0">
                <MoodioLogo size={28} />
              </div>
              <div>
                <h1 className="font-display text-display-lg-mobile sm:text-display-lg text-light-text-primary dark:text-dark-text-primary tracking-tight">
                  MOODIO
                </h1>
                <p className="font-mono text-mono-sm text-light-text-mint dark:text-mint-flat uppercase tracking-wider">
                  SPEECH EMOTION RECOGNITION
                </p>
              </div>
            </div>
            <span className="font-label text-label-sm px-gutter-sm py-gutter-xs rounded-full bg-light-elevated dark:bg-dark-elevated border border-light-hairline dark:border-dark-hairline text-light-text-mint dark:text-dark-text-mint uppercase shrink-0">
              {t.welcome.systemReady}
            </span>
          </div>

          <div className="flex flex-col gap-gutter-md">
            <p className="font-body text-body-md text-light-text-primary dark:text-dark-text-primary">
              {t.welcome.lead}
            </p>
            <p className="font-body text-body-sm text-light-text-muted dark:text-dark-text-muted">
              {t.welcome.sub}
            </p>
          </div>

          <div className="grid grid-cols-3 gap-gutter-sm">
            <div className="bg-light-canvas dark:bg-dark-canvas border border-light-hairline dark:border-dark-hairline rounded p-gutter-md flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm text-light-text-muted dark:text-dark-text-muted uppercase">
                BRANCH 01
              </span>
              <span className="font-mono text-mono-md text-light-text-primary dark:text-dark-text-primary">
                ACOUSTIC
              </span>
            </div>
            <div className="bg-light-canvas dark:bg-dark-canvas border border-light-hairline dark:border-dark-hairline rounded p-gutter-md flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm text-light-text-muted dark:text-dark-text-muted uppercase">
                BRANCH 02
              </span>
              <span className="font-mono text-mono-md text-light-text-primary dark:text-dark-text-primary">
                STREAM ASR
              </span>
            </div>
            <div className="bg-light-canvas dark:bg-dark-canvas border border-light-hairline dark:border-dark-hairline rounded p-gutter-md flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm text-light-text-muted dark:text-dark-text-muted uppercase">
                BRANCH 03
              </span>
              <span className="font-mono text-mono-md text-light-text-primary dark:text-dark-text-primary">
                PROSODY
              </span>
            </div>
          </div>

          <footer className="flex flex-col sm:flex-row items-stretch sm:items-center gap-gutter-md pt-gutter-md border-t border-light-hairline dark:border-dark-hairline">
            <button
              type="button"
              onClick={() => enterDashboard('live')}
              className="flex-1 inline-flex items-center justify-center gap-gutter-sm bg-mint-flat text-on-mint-flat px-gutter-lg py-gutter-md rounded border border-mint-flat cursor-pointer transition-colors duration-state-change"
            >
              <span className="font-label text-label-lg uppercase tracking-wider">
                {t.welcome.startMonitoring}
              </span>
            </button>

            <button
              type="button"
              onClick={() => enterDashboard('offline')}
              className="inline-flex items-center justify-center gap-gutter-sm bg-light-canvas dark:bg-dark-canvas text-light-text-primary dark:text-dark-text-primary px-gutter-lg py-gutter-md rounded border border-light-hairline dark:border-dark-hairline hover:border-mint-flat cursor-pointer transition-colors duration-state-change"
            >
              <span className="font-label text-label-lg uppercase tracking-wider">
                {t.welcome.offlineUpload}
              </span>
            </button>
          </footer>
        </article>
      </main>

      <footer className="w-full px-gutter-xl py-gutter-md border-t border-light-hairline dark:border-dark-hairline bg-light-surface dark:bg-dark-canvas flex flex-wrap items-center justify-between gap-gutter-sm">
        <span className="font-mono text-mono-sm text-light-text-muted dark:text-dark-text-muted">
          {t.welcome.engine}
        </span>
        <span className="font-mono text-mono-sm text-light-text-muted dark:text-dark-text-muted">
          {t.welcome.latency}
        </span>
      </footer>
    </div>
  );
}
