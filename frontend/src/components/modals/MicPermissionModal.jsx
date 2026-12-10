import React from 'react';
import { useApp } from '../../context/AppContext';

export function MicPermissionModal() {
  const { t, toggleTheme, setActiveModal, setMode, startLiveRecording } = useApp();

  const handleRetry = () => {
    setActiveModal(null);
    startLiveRecording();
  };

  const handleSwitchOffline = () => {
    setActiveModal(null);
    setMode('offline');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-gutter-xl bg-black/80">
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="mic-error-title"
        aria-describedby="mic-error-body"
        className="bg-light-surface dark:bg-dark-surface border border-light-hairline dark:border-dark-hairline rounded w-full max-w-xl p-section flex flex-col gap-gutter-xl"
      >
        <header className="flex items-center justify-between gap-gutter-md border-b border-light-hairline dark:border-dark-hairline pb-gutter-lg">
          <div className="flex items-center gap-gutter-md">
            <div className="w-12 h-12 rounded bg-light-canvas dark:bg-dark-canvas border border-light-alert dark:border-dark-alert flex items-center justify-center shrink-0">
              <span
                className="material-symbols-outlined text-light-alert dark:text-dark-alert text-headline-lg"
                aria-hidden="true"
              >
                mic_off
              </span>
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-mono text-mono-sm text-light-alert dark:text-dark-alert uppercase">
                ERR_MEDIA_PERMISSION_DENIED
              </span>
              <h1
                id="mic-error-title"
                className="font-headline text-headline-md text-light-text-primary dark:text-dark-text-primary uppercase tracking-wide"
              >
                {t.micError.title}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-gutter-xs">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle Light/Dark Mode"
              className="w-8 h-8 inline-flex items-center justify-center rounded border border-light-hairline dark:border-dark-hairline bg-light-canvas dark:bg-dark-canvas text-light-text-primary dark:text-dark-text-primary cursor-pointer"
            >
              <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
                contrast
              </span>
            </button>
            <button
              type="button"
              onClick={() => setActiveModal(null)}
              aria-label="Close alert"
              className="w-8 h-8 inline-flex items-center justify-center rounded border border-light-hairline dark:border-dark-hairline bg-light-canvas dark:bg-dark-canvas text-light-text-muted dark:text-dark-text-muted cursor-pointer"
            >
              <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
                close
              </span>
            </button>
          </div>
        </header>

        <div id="mic-error-body" className="flex flex-col gap-gutter-md">
          <p className="font-body text-body-md text-light-text-primary dark:text-dark-text-primary">
            {t.micError.bodyPrimary}
          </p>
          <p className="font-body text-body-sm text-light-text-muted dark:text-dark-text-muted">
            {t.micError.bodySecondary}
          </p>
        </div>

        <footer className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-gutter-sm pt-gutter-md border-t border-light-hairline dark:border-dark-hairline">
          <button
            type="button"
            onClick={handleRetry}
            className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-sm rounded border border-light-hairline dark:border-dark-hairline bg-light-canvas dark:bg-dark-canvas text-light-text-primary dark:text-dark-text-primary cursor-pointer"
          >
            <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
              refresh
            </span>
            <span className="font-label text-label-lg uppercase">{t.micError.retry}</span>
          </button>
          <button
            type="button"
            onClick={handleSwitchOffline}
            className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-sm rounded border border-mint-flat bg-mint-flat text-on-mint-flat cursor-pointer"
          >
            <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
              upload_file
            </span>
            <span className="font-label text-label-lg uppercase">{t.micError.switchOffline}</span>
          </button>
        </footer>
      </div>
    </div>
  );
}
