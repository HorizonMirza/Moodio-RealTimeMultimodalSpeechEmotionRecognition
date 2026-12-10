import React from 'react';
import { useApp } from '../../context/AppContext';
import { EMOTION_KEYS } from '../../data/mockSession';
import { exportEventLogsToCsv } from '../../utils/exportCsv';

function formatDuration(sec) {
  const mm = String(Math.floor(sec / 60)).padStart(2, '0');
  const ss = String(sec % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

export function SessionSummaryModal() {
  const {
    t,
    sessionId,
    elapsedSeconds,
    counters,
    eventLogs,
    settings,
    toggleTheme,
    resetSession,
    setActiveModal,
  } = useApp();

  const totalEvents = counters.Happy + counters.Sad + counters.Angry + counters.Neutral;

  const breakdown = EMOTION_KEYS.map((key) => {
    const count = counters[key] ?? 0;
    const pct = totalEvents > 0 ? Math.round((count / totalEvents) * 100) : 0;
    return { key, count, pct };
  }).sort((a, b) => b.count - a.count);

  const dominant = breakdown[0];
  const dominantLabel =
    totalEvents > 0 ? `${dominant.key.toUpperCase()} — ${dominant.pct}%` : 'NONE — 0%';

  const handleNewSession = () => {
    resetSession();
    setActiveModal(null);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-gutter-xl bg-black/80">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="summary-modal-title"
        className="bg-light-surface dark:bg-dark-surface border border-light-hairline dark:border-dark-hairline rounded w-full max-w-2xl flex flex-col"
      >
        <header className="flex items-center justify-between gap-gutter-md px-gutter-xl py-gutter-lg border-b border-light-hairline dark:border-dark-hairline">
          <div className="flex items-center gap-gutter-sm">
            <span
              className="material-symbols-outlined text-light-text-mint dark:text-mint-flat text-headline-md"
              aria-hidden="true"
            >
              assessment
            </span>
            <div>
              <h1
                id="summary-modal-title"
                className="font-headline text-headline-md text-light-text-primary dark:text-dark-text-primary uppercase tracking-wide"
              >
                {t.summary.title}
              </h1>
              <p className="font-body text-body-sm text-light-text-muted dark:text-dark-text-muted">
                {t.summary.subtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-gutter-xs shrink-0">
            <span className="font-mono text-mono-sm px-gutter-sm py-gutter-xs rounded bg-light-elevated dark:bg-dark-elevated border border-light-hairline dark:border-dark-hairline text-light-text-mint dark:text-dark-text-mint">
              ID: {sessionId}
            </span>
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
              aria-label="Close summary"
              className="w-8 h-8 inline-flex items-center justify-center rounded border border-light-hairline dark:border-dark-hairline bg-light-canvas dark:bg-dark-canvas text-light-text-muted dark:text-dark-text-muted cursor-pointer"
            >
              <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
                close
              </span>
            </button>
          </div>
        </header>

        <div className="p-gutter-xl flex flex-col gap-gutter-lg">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md">
            <div className="bg-light-canvas dark:bg-dark-canvas border border-light-hairline dark:border-dark-hairline rounded p-gutter-md flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm text-light-text-muted dark:text-dark-text-muted uppercase">
                {t.summary.duration}
              </span>
              <span className="font-mono text-mono-lg text-light-text-primary dark:text-dark-text-primary tabular-nums">
                {formatDuration(elapsedSeconds)}
              </span>
            </div>

            <div className="bg-light-canvas dark:bg-dark-canvas border border-light-hairline dark:border-dark-hairline rounded p-gutter-md flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm text-light-text-muted dark:text-dark-text-muted uppercase">
                {t.summary.totalEvents}
              </span>
              <span className="font-mono text-mono-lg text-light-text-primary dark:text-dark-text-primary tabular-nums">
                {totalEvents}
              </span>
            </div>

            <div className="bg-light-elevated dark:bg-dark-elevated border border-mint-flat rounded p-gutter-md flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm text-light-text-mint dark:text-mint-flat uppercase">
                {t.summary.dominantEmotion}
              </span>
              <span className="font-headline text-headline-md text-light-text-mint dark:text-dark-text-mint uppercase tabular-nums">
                {dominantLabel}
              </span>
            </div>
          </div>

          <div className="bg-light-canvas dark:bg-dark-canvas border border-light-hairline dark:border-dark-hairline rounded p-gutter-lg flex flex-col gap-gutter-md">
            <span className="font-label text-label-sm text-light-text-primary dark:text-dark-text-primary uppercase border-b border-light-hairline dark:border-dark-hairline pb-gutter-xs">
              {t.summary.breakdown}
            </span>

            {breakdown.map((item, idx) => {
              const isAngry = item.key === 'Angry';
              return (
                <div key={item.key} className="flex flex-col gap-gutter-xs">
                  <div className="flex items-center justify-between">
                    <span
                      className={`font-body text-body-sm ${
                        isAngry
                          ? 'text-light-alert dark:text-dark-alert'
                          : idx === 0
                          ? 'text-light-text-mint dark:text-dark-text-mint'
                          : 'text-light-text-primary dark:text-dark-text-primary'
                      }`}
                    >
                      {item.key}
                    </span>
                    <span
                      className={`font-mono text-mono-sm tabular-nums ${
                        isAngry
                          ? 'text-light-alert dark:text-dark-alert'
                          : idx === 0
                          ? 'text-light-text-mint dark:text-dark-text-mint'
                          : 'text-light-text-muted dark:text-dark-text-muted'
                      }`}
                    >
                      {item.pct}% ({item.count} {t.summary.events})
                    </span>
                  </div>
                  <div
                    className={`w-full ${
                      idx === 0 ? 'h-2.5' : 'h-2'
                    } bg-light-track dark:bg-dark-track rounded-sm overflow-hidden`}
                  >
                    <div
                      className={`h-full ${
                        isAngry ? 'bg-light-alert dark:bg-dark-alert' : 'bg-mint-flat'
                      }`}
                      style={{ width: `${item.pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-gutter-sm bg-light-canvas dark:bg-dark-canvas border border-light-hairline dark:border-dark-hairline rounded p-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm text-light-text-muted dark:text-dark-text-muted uppercase">
                ENGINE
              </span>
              <span className="font-mono text-mono-sm text-light-text-primary dark:text-dark-text-primary">
                FUSION-V2.4
              </span>
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm text-light-text-muted dark:text-dark-text-muted uppercase">
                WINDOW
              </span>
              <span className="font-mono text-mono-sm text-light-text-primary dark:text-dark-text-primary tabular-nums">
                {settings.slidingWindow}
              </span>
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm text-light-text-muted dark:text-dark-text-muted uppercase">
                THRESHOLD
              </span>
              <span className="font-mono text-mono-sm text-light-text-primary dark:text-dark-text-primary tabular-nums">
                {settings.confidenceThreshold.toFixed(2)}
              </span>
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm text-light-text-muted dark:text-dark-text-muted uppercase">
                LANGUAGES
              </span>
              <span className="font-mono text-mono-sm text-light-text-primary dark:text-dark-text-primary">
                ID + EN
              </span>
            </div>
          </div>
        </div>

        <footer className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-gutter-sm px-gutter-xl py-gutter-lg border-t border-light-hairline dark:border-dark-hairline">
          <button
            type="button"
            onClick={handleNewSession}
            className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-sm rounded border border-light-hairline dark:border-dark-hairline bg-light-canvas dark:bg-dark-canvas text-light-text-primary dark:text-dark-text-primary cursor-pointer"
          >
            <span className="font-label text-label-lg uppercase">{t.summary.startNew}</span>
          </button>
          <button
            type="button"
            disabled={eventLogs.length === 0}
            onClick={() => exportEventLogsToCsv(eventLogs, `moodio_report_${sessionId}`)}
            className={`inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-sm rounded border ${
              eventLogs.length > 0
                ? 'border-mint-flat bg-mint-flat text-on-mint-flat cursor-pointer'
                : 'border-light-hairline dark:border-dark-hairline bg-light-canvas dark:bg-dark-canvas text-light-text-muted dark:text-dark-text-muted cursor-not-allowed'
            }`}
          >
            <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
              download
            </span>
            <span className="font-label text-label-lg uppercase">{t.summary.downloadCsv}</span>
          </button>
        </footer>
      </div>
    </div>
  );
}
