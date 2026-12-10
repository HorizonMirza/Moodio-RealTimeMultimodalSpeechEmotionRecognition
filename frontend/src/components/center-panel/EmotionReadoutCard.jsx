import React from 'react';
import { useApp } from '../../context/AppContext';
import { EMOTION_KEYS } from '../../data/mockSession';

export function EmotionReadoutCard() {
  const { t, mode, offlineStatus, batchProgress, currentEmotion } = useApp();

  const isProcessing = mode === 'offline' && offlineStatus === 'processing';
  const hasEmotion = Boolean(currentEmotion.label);
  const isAngry = currentEmotion.label === 'Angry';
  const dominantPct = hasEmotion ? Math.round(currentEmotion.confidence * 100) : 0;

  const cardSurface = isAngry
    ? 'bg-light-surface dark:bg-dark-surface border-light-alert dark:border-dark-alert'
    : hasEmotion || isProcessing
    ? 'bg-light-elevated dark:bg-dark-elevated border-mint-flat'
    : 'bg-light-surface dark:bg-dark-surface border-light-hairline dark:border-dark-hairline';

  return (
    <article className={`border rounded p-gutter-lg flex flex-col gap-gutter-md transition-colors duration-state-change ${cardSurface}`}>
      <header className="flex items-center justify-between gap-gutter-sm border-b border-light-hairline dark:border-dark-hairline pb-gutter-sm">
        <div className="flex flex-col gap-gutter-xs min-w-0">
          <span
            className={`font-label text-label-sm uppercase ${
              isAngry
                ? 'text-light-alert dark:text-dark-alert'
                : hasEmotion || isProcessing
                ? 'text-light-text-mint dark:text-mint-flat'
                : 'text-light-text-muted dark:text-dark-text-muted'
            }`}
          >
            {isProcessing ? t.center.batchInference : t.center.currentEmotion}
          </span>

          {isProcessing ? (
            <h2 className="font-headline text-headline-md text-light-text-mint dark:text-dark-text-mint uppercase tabular-nums truncate">
              {t.center.processingSegments} ({batchProgress.currentSegment}/{batchProgress.totalSegments})...
            </h2>
          ) : (
            <h2
              className={`font-headline text-headline-lg uppercase tabular-nums ${
                isAngry
                  ? 'text-light-alert dark:text-dark-alert'
                  : hasEmotion
                  ? 'text-light-text-mint dark:text-dark-text-mint'
                  : 'text-light-text-primary dark:text-dark-text-primary'
              }`}
            >
              {hasEmotion ? `${currentEmotion.label.toUpperCase()} — ${dominantPct}%` : `${t.center.standby} — 0%`}
            </h2>
          )}
        </div>

        <span
          className={`font-mono text-mono-sm px-gutter-sm py-gutter-xs rounded border tabular-nums shrink-0 ${
            isAngry
              ? 'bg-light-canvas dark:bg-dark-canvas border-light-alert dark:border-dark-alert text-light-alert dark:text-dark-alert'
              : hasEmotion || isProcessing
              ? 'bg-light-surface dark:bg-dark-canvas border-mint-flat text-light-text-mint dark:text-dark-text-mint'
              : 'bg-light-canvas dark:bg-dark-canvas border-light-hairline dark:border-dark-hairline text-light-text-muted dark:text-dark-text-muted'
          }`}
        >
          {isProcessing
            ? `${batchProgress.percent}%`
            : hasEmotion
            ? `CONF: ${currentEmotion.confidence.toFixed(2)}`
            : mode === 'offline'
            ? t.center.batchReady
            : 'CONF: 0.00'}
        </span>
      </header>

      <div className="flex flex-col gap-gutter-md">
        {EMOTION_KEYS.map((emotion) => {
          const pct = currentEmotion.probabilities[emotion] ?? 0;
          const isDominant = currentEmotion.label === emotion;
          const isAngryBar = emotion === 'Angry';

          return (
            <div key={emotion} className="flex flex-col gap-gutter-xs">
              <div className="flex items-center justify-between">
                <span
                  className={`font-body text-body-sm ${
                    isDominant
                      ? isAngryBar
                        ? 'text-light-alert dark:text-dark-alert font-semibold'
                        : 'text-light-text-mint dark:text-dark-text-mint font-semibold'
                      : hasEmotion
                      ? 'text-light-text-muted dark:text-dark-text-muted'
                      : 'text-light-text-primary dark:text-dark-text-primary'
                  }`}
                >
                  {emotion}
                </span>
                <span
                  className={`font-mono text-mono-sm tabular-nums ${
                    isDominant
                      ? isAngryBar
                        ? 'text-light-alert dark:text-dark-alert'
                        : 'text-light-text-mint dark:text-dark-text-mint'
                      : 'text-light-text-muted dark:text-dark-text-muted'
                  }`}
                >
                  {pct}%
                </span>
              </div>

              <div
                className={`w-full ${
                  isDominant ? 'h-2.5' : 'h-2'
                } bg-light-track dark:bg-dark-track rounded-sm overflow-hidden`}
              >
                <div
                  className={`h-full transition-all duration-surface-enter ${
                    isAngryBar ? 'bg-light-alert dark:bg-dark-alert' : 'bg-mint-flat'
                  }`}
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </article>
  );
}
