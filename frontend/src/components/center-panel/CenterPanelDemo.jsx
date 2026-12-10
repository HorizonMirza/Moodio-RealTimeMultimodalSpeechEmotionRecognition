import React, { useEffect, useRef } from 'react';
import { useApp } from '../../context/AppContext';
import { EMOTION_KEYS } from '../../data/mockSession';
import { getEmotionColor } from '../../data/emotionColors';

/**
 * Final Center Column: Split Header Monitor
 * - CURRENT EMOTION: Locked 4 full-height emotion pill rows (Happy=Blue, Sad=Yellow, Angry=Red, Neutral=Green)
 * - LIVE TRANSCRIPT: Locked #9 Left Emotion Column + Right Transcript (User-only, no AGENT/USER label, newest on TOP)
 */
export function CenterPanelDemo() {
  const { t, theme, liveStatus, currentEmotion, transcripts } = useApp();
  const scrollRef = useRef(null);
  const isDark = theme === 'dark';

  const isLiveActive = liveStatus === 'recording' && Boolean(currentEmotion.label);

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
      {/* 1. CURRENT EMOTION — Locked 4 Full-Height Pill Rows */}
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

        <div className="flex-1 min-h-0 p-3 grid grid-rows-4 gap-2">
          {EMOTION_KEYS.map((em) => {
            const pct = isLiveActive ? (currentEmotion.probabilities[em] ?? 0) : 0;
            const ec = getEmotionColor(em, isDark);
            const isDom = isLiveActive && currentEmotion.label === em;
            return (
              <div
                key={em}
                className="px-3.5 rounded-lg border flex items-center gap-3.5 transition-colors"
                style={{
                  backgroundColor: isDom ? ec.soft : 'var(--p-inner)',
                  borderColor: isDom ? ec.border : 'var(--p-border)',
                }}
              >
                <div className="w-24 shrink-0 flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: ec.color }} />
                  <span className="font-body text-[13.5px] font-semibold text-black dark:text-white">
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
                  className="w-11 text-right font-mono text-[13.5px] font-bold tabular-nums shrink-0"
                  style={{ color: ec.color }}
                >
                  {pct}%
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* 2. LIVE TRANSCRIPT — Split Header Monitor + Locked #9 (Left Emotion Column + Right Transcript, User-Only) */}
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
                const ec = getEmotionColor(entry.emotion, isDark);
                return (
                  <div
                    key={entry.id}
                    className="shrink-0 rounded-lg border overflow-hidden flex items-stretch transition-colors"
                    style={{
                      backgroundColor: 'var(--p-inner)',
                      borderColor: idx === 0 ? ec.border : 'var(--p-border)',
                    }}
                  >
                    <div
                      className="w-24 shrink-0 px-2.5 py-2 flex flex-col items-center justify-center text-center border-r"
                      style={{ backgroundColor: ec.soft, borderColor: 'var(--p-border)' }}
                    >
                      <span className="font-mono text-[10px] font-bold uppercase" style={{ color: ec.color }}>
                        {entry.emotion}
                      </span>
                      <span
                        className="font-mono text-[13px] font-bold tabular-nums leading-tight"
                        style={{ color: ec.color }}
                      >
                        {Math.round(entry.confidence * 100)}%
                      </span>
                      <span className="font-mono text-[9px] text-light-text-muted dark:text-dark-text-muted tabular-nums mt-0.5">
                        {entry.timestamp}
                      </span>
                    </div>
                    <div className="flex-1 px-3.5 py-2.5 flex items-center">
                      <p className="font-body text-[13px] leading-snug text-black dark:text-white">
                        {entry.text}
                      </p>
                    </div>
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
