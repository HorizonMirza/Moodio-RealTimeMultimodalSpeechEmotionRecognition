import React, { useEffect, useRef } from 'react';
import { useApp } from '../../context/AppContext';

export function LiveTranscriptCard() {
  const { t, mode, offlineStatus, selectedFile, transcripts } = useApp();
  const scrollRef = useRef(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [transcripts]);

  const isOffline = mode === 'offline';
  const title = isOffline && transcripts.length > 0 ? t.center.extractedTranscript : t.center.liveTranscript;
  const badge = isOffline
    ? transcripts.length > 0
      ? `${transcripts.length} SEGMENTS DECODED`
      : t.center.asrQueued
    : t.center.asrReady;

  return (
    <article className="bg-light-surface dark:bg-dark-surface border border-light-hairline dark:border-dark-hairline rounded p-gutter-lg flex flex-col gap-gutter-md flex-1 min-h-[260px]">
      <header className="flex items-center justify-between gap-gutter-sm border-b border-light-hairline dark:border-dark-hairline pb-gutter-sm">
        <span className="font-label text-label-lg text-light-text-primary dark:text-dark-text-primary uppercase tracking-wider">
          {title}
        </span>
        <span className="font-mono text-mono-sm text-light-text-mint dark:text-mint-flat tabular-nums">
          {badge}
        </span>
      </header>

      {transcripts.length === 0 ? (
        <div className="flex-1 bg-light-canvas dark:bg-dark-canvas border border-light-hairline dark:border-dark-hairline rounded-sm p-gutter-lg flex flex-col items-center justify-center text-center gap-gutter-sm">
          <span
            className="material-symbols-outlined text-light-text-mint dark:text-mint-flat text-headline-md"
            aria-hidden="true"
          >
            {isOffline && selectedFile ? 'task_alt' : 'graphic_eq'}
          </span>
          <p className="font-body text-body-md text-light-text-muted dark:text-dark-text-muted max-w-prose">
            {isOffline
              ? selectedFile && offlineStatus === 'ready'
                ? t.center.emptyOfflineReady
                : t.center.emptyOfflineNone
              : t.center.emptyLiveTranscript}
          </p>
        </div>
      ) : (
        <div
          ref={scrollRef}
          className="flex-1 max-h-[340px] overflow-y-auto bg-light-canvas dark:bg-dark-canvas border border-light-hairline dark:border-dark-hairline rounded-sm p-gutter-md flex flex-col gap-gutter-sm"
        >
          {transcripts.map((entry, idx) => {
            const isLatest = idx === transcripts.length - 1;
            const isAngry = entry.emotion === 'Angry';
            const confPct = Math.round(entry.confidence * 100);

            const rowClass = isLatest
              ? isAngry
                ? 'border-light-alert dark:border-dark-alert bg-light-surface dark:bg-dark-surface'
                : 'border-mint-flat bg-light-elevated dark:bg-dark-elevated'
              : 'border-light-hairline dark:border-dark-hairline bg-light-surface dark:bg-dark-surface';

            const tagClass = isAngry
              ? isLatest
                ? 'bg-light-alert dark:bg-dark-alert text-light-on-alert dark:text-dark-on-alert'
                : 'bg-light-canvas dark:bg-dark-canvas border border-light-alert dark:border-dark-alert text-light-alert dark:text-dark-alert'
              : entry.emotion === 'Happy'
              ? isLatest
                ? 'bg-mint-flat text-on-mint-flat'
                : 'bg-light-elevated dark:bg-dark-elevated border border-mint-flat text-light-text-mint dark:text-dark-text-mint'
              : 'bg-light-canvas dark:bg-dark-canvas border border-light-hairline dark:border-dark-hairline text-light-text-muted dark:text-dark-text-muted';

            return (
              <div
                key={entry.id}
                className={`p-gutter-sm rounded-sm border flex flex-col gap-gutter-xs ${rowClass}`}
              >
                <div className="flex items-center justify-between gap-gutter-sm">
                  <span
                    className={`font-mono text-mono-sm tabular-nums ${
                      isLatest && !isAngry
                        ? 'text-light-text-mint dark:text-dark-text-mint'
                        : isLatest && isAngry
                        ? 'text-light-alert dark:text-dark-alert'
                        : 'text-light-text-muted dark:text-dark-text-muted'
                    }`}
                  >
                    [{entry.timestamp}] {entry.speaker}
                  </span>
                  <span className={`font-label text-label-sm px-gutter-xs rounded-sm uppercase ${tagClass}`}>
                    [{entry.emotion.toUpperCase()}
                    {isLatest ? ` • ${confPct}%` : ''}]
                  </span>
                </div>
                <p
                  className={`font-body text-body-sm ${
                    isLatest && !isAngry
                      ? 'text-light-text-mint dark:text-dark-text-mint'
                      : 'text-light-text-primary dark:text-dark-text-primary'
                  }`}
                >
                  {entry.text}
                </p>
              </div>
            );
          })}
        </div>
      )}
    </article>
  );
}
