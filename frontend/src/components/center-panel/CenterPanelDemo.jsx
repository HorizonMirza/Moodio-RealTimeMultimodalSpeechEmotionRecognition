import React, { useEffect, useRef } from 'react';
import { useApp } from '../../context/AppContext';
import { EMOTION_KEYS } from '../../data/mockSession';
import { getEmotionColor } from '../../data/emotionColors';

/**
 * Final Center Column: Split Header Monitor
 * - CURRENT EMOTION: 4-Row Sleek Horizontal Pill Tiles (#3) + Dominant Emotion label at bottom (only when live)
 * - LIVE TRANSCRIPT: Newest entry at TOP with color-coded left stripe
 */
export function CenterPanelDemo() {
  const { t, theme, liveStatus, currentEmotion, transcripts } = useApp();
  const scrollRef = useRef(null);
  const isDark = theme === 'dark';

  const isLiveActive = liveStatus === 'recording' && Boolean(currentEmotion.label);
  const dominantPct = isLiveActive ? Math.round(currentEmotion.confidence * 100) : 0;
  const dominantText = isLiveActive
    ? `${currentEmotion.label.toUpperCase()} — ${dominantPct}%`
    : '';
  const domColors = isLiveActive
    ? getEmotionColor(currentEmotion.label, isDark)
    : { color: isDark ? '#FFFFFF' : '#11161A', soft: 'var(--p-inner)', border: 'var(--p-border)' };

  // Keep newest transcript visible at the top
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = 0;
    }
  }, [transcripts.length]);

  const surface =
    'bg-light-surface/95 dark:bg-[#030F0B]/95 border border-light-hairline dark:border-mint-flat/35';

  return (
    <div className="flex-1 min-h-0 flex flex-col gap-2.5 overflow-hidden">
      {/* 1. CURRENT EMOTION — Split Header + 4-Row Pill Tiles + Dominant Emotion at Bottom when Active */}
      <div
        className={`shrink-0 rounded-2xl ${surface} flex flex-col overflow-hidden`}
        style={{ borderRadius: '10px', height: 'var(--top-row-h, 236px)' }}
      >
        <div
          className="px-3.5 py-2 border-b flex items-center justify-between shrink-0"
          style={{ borderColor: 'var(--p-border)', backgroundColor: 'var(--p-inner)' }}
        >
          <span className="font-mono text-[10px] font-semibold text-black dark:text-white uppercase tracking-wider">
            {t.center.currentEmotion}
          </span>
        </div>

        <div className="flex-1 min-h-0 px-3.5 py-2.5 flex flex-col justify-center gap-1.5">
          {EMOTION_KEYS.map((em) => {
            const pct = isLiveActive ? (currentEmotion.probabilities[em] ?? 0) : 0;
            const ec = getEmotionColor(em, isDark);
            const isDom = isLiveActive && currentEmotion.label === em;
            return (
              <div
                key={em}
                className="px-3 py-1.5 rounded-lg border flex items-center gap-3 transition-colors"
                style={{
                  backgroundColor: isDom ? ec.soft : 'var(--p-inner)',
                  borderColor: isDom ? ec.border : 'var(--p-border)',
                }}
              >
                <div className="w-20 shrink-0 flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: ec.color }} />
                  <span className="font-body text-[13px] font-semibold text-black dark:text-white">
                    {em}
                  </span>
                </div>
                <div className="flex-1 h-2.5 rounded-full bg-light-track dark:bg-white/10 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500 ease-out"
                    style={{ width: `${pct}%`, backgroundColor: ec.color }}
                  />
                </div>
                <span
                  className="w-10 text-right font-mono text-[13px] font-bold tabular-nums shrink-0"
                  style={{ color: ec.color }}
                >
                  {pct}%
                </span>
              </div>
            );
          })}

          {isLiveActive && (
            <div className="pt-1 flex items-center justify-center">
              <span
                className="font-mono text-[13px] font-bold uppercase tracking-[0.14em] tabular-nums"
                style={{ color: domColors.color }}
              >
                {dominantText}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* 2. LIVE TRANSCRIPT — Split Header Monitor (Newest on Top) */}
      <div
        className={`flex-1 min-h-0 rounded-2xl ${surface} flex flex-col overflow-hidden`}
        style={{ borderRadius: '10px' }}
      >
        <div
          className="px-3.5 py-2 border-b flex items-center justify-between shrink-0"
          style={{ borderColor: 'var(--p-border)', backgroundColor: 'var(--p-inner)' }}
        >
          <span className="font-mono text-[10px] font-semibold text-black dark:text-white uppercase tracking-wider">
            {t.center.liveTranscript}
          </span>
        </div>

        <div className="flex-1 min-h-0 p-3.5 flex flex-col overflow-hidden">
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
                const isLatest = idx === 0;
                const ec = getEmotionColor(entry.emotion, isDark);
                return (
                  <div
                    key={entry.id}
                    className="px-3.5 py-2.5 rounded-xl border transition-colors"
                    style={{
                      backgroundColor: isLatest ? ec.soft : 'var(--p-inner)',
                      borderColor: isLatest ? ec.border : 'var(--p-border)',
                      borderLeftWidth: '3px',
                      borderLeftColor: ec.color,
                    }}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="font-mono text-[11px] text-light-text-muted dark:text-dark-text-muted tabular-nums">
                        [{entry.timestamp}] {entry.speaker}
                      </span>
                      <span
                        className="font-mono text-[10px] font-bold px-2 py-0.5 rounded-full uppercase"
                        style={{
                          backgroundColor: ec.soft,
                          color: ec.color,
                        }}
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
    </div>
  );
}
