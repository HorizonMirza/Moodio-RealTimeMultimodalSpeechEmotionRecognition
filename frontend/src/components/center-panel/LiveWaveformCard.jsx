import React, { useEffect, useState } from 'react';
import { useApp } from '../../context/AppContext';

const BASE_BARS = [
  24, 48, 76, 54, 88, 62, 40, 72, 92, 58, 36, 68, 84, 46, 30, 64, 78, 50, 26, 44,
];

export function LiveWaveformCard() {
  const { t, mode, liveStatus, offlineStatus, selectedFile, batchProgress, currentEmotion, isMuted } =
    useApp();

  const [bars, setBars] = useState(BASE_BARS);

  const isLiveActive = mode === 'live' && liveStatus === 'recording' && !isMuted;
  const isOfflineProcessing = mode === 'offline' && offlineStatus === 'processing';
  const isAngry = isLiveActive && currentEmotion.label === 'Angry';

  useEffect(() => {
    if (!isLiveActive) return undefined;
    const id = setInterval(() => {
      setBars((prev) =>
        prev.map(() => Math.max(16, Math.min(94, Math.round(20 + Math.random() * 72))))
      );
    }, 180);
    return () => clearInterval(id);
  }, [isLiveActive]);

  const headerTitle =
    mode === 'offline'
      ? isOfflineProcessing
        ? t.center.segmentScan
        : t.center.offlineSpectrum
      : t.center.liveWaveform;

  const headerStatus =
    mode === 'offline'
      ? isOfflineProcessing
        ? `SEG ${batchProgress.currentSegment} / ${batchProgress.totalSegments}`
        : selectedFile?.name || t.center.idleSignal
      : isLiveActive
      ? t.center.activeSignal
      : t.center.idleSignal;

  const scannedCount = isOfflineProcessing
    ? Math.round((batchProgress.percent / 100) * BASE_BARS.length)
    : 0;

  return (
    <article className="bg-light-surface dark:bg-dark-surface border border-light-hairline dark:border-dark-hairline rounded p-gutter-lg flex flex-col gap-gutter-sm">
      <header className="flex items-center justify-between gap-gutter-sm">
        <span className="font-label text-label-sm text-light-text-primary dark:text-dark-text-primary uppercase tracking-wider">
          {headerTitle}
        </span>
        <span
          className={`font-mono text-mono-sm tabular-nums truncate ${
            isAngry
              ? 'text-light-alert dark:text-dark-alert'
              : isLiveActive || isOfflineProcessing
              ? 'text-light-text-mint dark:text-mint-flat'
              : 'text-light-text-muted dark:text-dark-text-muted'
          }`}
        >
          {headerStatus}
        </span>
      </header>

      {isLiveActive ? (
        <div className="h-20 bg-light-canvas dark:bg-dark-canvas border border-light-hairline dark:border-dark-hairline rounded-sm px-gutter-md flex items-center justify-between gap-gutter-xs">
          {bars.map((height, idx) => (
            <div
              key={idx}
              className={`w-1.5 rounded-sm transition-all duration-state-change ${
                isAngry ? 'bg-light-alert dark:bg-dark-alert' : 'bg-mint-flat'
              }`}
              style={{ height: `${height}%` }}
            />
          ))}
        </div>
      ) : isOfflineProcessing ? (
        <div className="h-20 bg-light-canvas dark:bg-dark-canvas border border-light-hairline dark:border-dark-hairline rounded-sm px-gutter-md flex items-center justify-between gap-gutter-xs">
          {BASE_BARS.map((height, idx) => (
            <div
              key={idx}
              className={`w-1.5 rounded-sm transition-colors duration-state-change ${
                idx < scannedCount ? 'bg-mint-flat' : 'bg-light-track dark:bg-dark-track'
              }`}
              style={{ height: `${height}%` }}
            />
          ))}
        </div>
      ) : (
        <div className="h-20 bg-light-canvas dark:bg-dark-canvas border border-light-hairline dark:border-dark-hairline rounded-sm px-gutter-md flex items-center justify-center">
          <div className="w-full h-px bg-light-track dark:bg-dark-track" />
        </div>
      )}
    </article>
  );
}
