import React, { useEffect, useRef, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { EMOTION_KEYS } from '../../data/mockSession';

const BASE_BARS = [
  24, 48, 76, 54, 88, 62, 40, 72, 92, 58, 36, 68, 84, 46, 30, 64, 78, 50, 26, 44,
];

/**
 * Final Center Column: #8 Borderless Inner Flow (matched to TopBar palette & zero glow)
 */
export function CenterPanelDemo() {
  const { t, liveStatus, currentEmotion, transcripts, isMuted } = useApp();
  const [bars, setBars] = useState(BASE_BARS);
  const scrollRef = useRef(null);

  const isLive = liveStatus === 'recording' && !isMuted;
  const hasEmotion = Boolean(currentEmotion.label);
  const isAngry = currentEmotion.label === 'Angry';
  const dominantPct = hasEmotion ? Math.round(currentEmotion.confidence * 100) : 0;
  const dominantText = hasEmotion
    ? `${currentEmotion.label.toUpperCase()} — ${dominantPct}%`
    : `${t.center.standby} — 0%`;

  useEffect(() => {
    if (!isLive) return undefined;
    const id = setInterval(() => {
      setBars((prev) =>
        prev.map(() => Math.max(18, Math.min(92, Math.round(20 + Math.random() * 70))))
      );
    }, 180);
    return () => clearInterval(id);
  }, [isLive]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [transcripts]);

  const topbarSurface =
    'bg-light-surface/95 dark:bg-[#030F0B]/95 border border-light-hairline dark:border-mint-flat/35';
  const pillBadge =
    'px-3 py-1 rounded-full border border-light-hairline dark:border-mint-flat/40 bg-light-elevated dark:bg-[#03110C] font-mono text-[11px] text-light-text-mint dark:text-dark-text-mint tabular-nums';

  return (
    <div className="flex-1 min-h-0 flex flex-col gap-2.5 overflow-hidden">
      {/* Current Emotion */}
      <div className={`shrink-0 rounded-2xl p-4 ${topbarSurface} flex flex-col gap-2.5`}>
        <div className="flex items-center justify-between">
          <div>
            <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-light-text-mint dark:text-mint-flat">
              {t.center.currentEmotion}
            </span>
            <h2
              className={`font-display text-headline-lg font-bold uppercase leading-tight ${
                isAngry ? 'text-light-alert dark:text-dark-alert' : 'text-black dark:text-white'
              }`}
            >
              {dominantText}
            </h2>
          </div>
          <span className={pillBadge}>CONF: {currentEmotion.confidence.toFixed(2)}</span>
        </div>

        <div className="flex flex-col gap-2">
          {EMOTION_KEYS.map((em) => {
            const pct = currentEmotion.probabilities[em] ?? 0;
            return (
              <div key={em} className="flex items-center gap-3">
                <span className="w-16 font-body text-body-sm text-light-text-muted dark:text-dark-text-muted">
                  {em}
                </span>
                <div className="flex-1 h-2 rounded-full bg-light-track dark:bg-[#081F17] overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ease-out ${
                      em === 'Angry' ? 'bg-light-alert dark:bg-dark-alert' : 'bg-mint-flat'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <span className="w-9 text-right font-mono text-[11px] text-light-text-mint dark:text-dark-text-mint tabular-nums">
                  {pct}%
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Live Audio Waveform (Borderless inner flow) */}
      <div className={`shrink-0 rounded-2xl px-4 py-3 ${topbarSurface} flex flex-col gap-2`}>
        <div className="flex items-center justify-between">
          <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-light-text-muted dark:text-dark-text-muted">
            {t.center.liveWaveform}
          </span>
          <span className="font-mono text-[10px] text-light-text-mint dark:text-mint-flat">
            {isLive ? t.center.activeSignal : t.center.idleSignal}
          </span>
        </div>
        <div className="h-11 px-1 flex items-center justify-between gap-1">
          {isLive ? (
            bars.map((h, i) => (
              <div
                key={i}
                className={`w-1.5 rounded-full transition-all duration-150 ${
                  isAngry ? 'bg-light-alert dark:bg-dark-alert' : 'bg-mint-flat'
                }`}
                style={{ height: `${h}%` }}
              />
            ))
          ) : (
            <div className="w-full h-px bg-light-hairline dark:bg-mint-flat/20" />
          )}
        </div>
      </div>

      {/* Live Transcript (Borderless inner flow) */}
      <div className={`flex-1 min-h-0 rounded-2xl p-4 ${topbarSurface} flex flex-col gap-2.5 overflow-hidden`}>
        <div className="flex items-center justify-between shrink-0">
          <span className="font-mono text-[11px] uppercase tracking-[0.16em] font-semibold text-black dark:text-white">
            {t.center.liveTranscript}
          </span>
          <span className={pillBadge}>{t.center.asrReady}</span>
        </div>

        {transcripts.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center gap-2 px-6">
            <span className="material-symbols-outlined text-headline-md text-light-text-mint dark:text-mint-flat">
              graphic_eq
            </span>
            <p className="font-body text-body-sm text-light-text-muted dark:text-dark-text-muted max-w-sm">
              {t.center.emptyLiveTranscript}
            </p>
          </div>
        ) : (
          <div ref={scrollRef} className="flex-1 min-h-0 overflow-y-auto pr-1 flex flex-col gap-2">
            {transcripts.map((entry, idx) => {
              const isLatest = idx === transcripts.length - 1;
              const isEntryAngry = entry.emotion === 'Angry';
              return (
                <div
                  key={entry.id}
                  className={`px-3.5 py-2.5 rounded-xl border transition-colors ${
                    isLatest
                      ? isEntryAngry
                        ? 'border-dark-alert/60 bg-dark-alert/10'
                        : 'border-mint-flat/50 bg-light-elevated dark:bg-[#051C14]'
                      : 'border-light-hairline dark:border-mint-flat/15 bg-light-canvas/60 dark:bg-[#020A07]/70'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="font-mono text-[11px] text-light-text-muted dark:text-dark-text-muted tabular-nums">
                      [{entry.timestamp}] {entry.speaker}
                    </span>
                    <span
                      className={`font-mono text-[10px] px-2 py-0.5 rounded-full uppercase ${
                        isEntryAngry
                          ? 'bg-dark-alert/20 text-dark-alert'
                          : 'bg-mint-flat/15 text-light-text-mint dark:text-mint-flat'
                      }`}
                    >
                      {entry.emotion} • {Math.round(entry.confidence * 100)}%
                    </span>
                  </div>
                  <p className="font-body text-body-sm text-light-text-primary dark:text-dark-text-primary">
                    {entry.text}
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
