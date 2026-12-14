import React, { useEffect, useRef, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { EMOTION_KEYS, getEmotionColor } from '../../data/emotionColors';
import { exportEventLogsToExcel } from '../../utils/exportExcel';
import { LiveStreamPanel } from '../left-panel/LiveStreamPanel';

const SURFACE =
  'bg-light-surface/95 dark:bg-[#030F0B]/95 border border-light-hairline dark:border-mint-flat/35';

function CurrentEmotionCard() {
  const { t, theme, liveStatus, currentEmotion } = useApp();
  const isDark = theme === 'dark';
  const isLiveActive = liveStatus === 'recording' && Boolean(currentEmotion.label);

  return (
    <div
      className={`w-full min-h-[210px] lg:min-h-0 rounded-2xl ${SURFACE} flex flex-col overflow-hidden`}
      style={{ borderRadius: '10px', height: 'var(--top-row-h, auto)' }}
    >
      <div
        className="px-3.5 py-2 border-b flex items-center justify-between shrink-0"
        style={{ borderColor: 'var(--p-border)', backgroundColor: 'var(--p-inner)' }}
      >
        <span className="font-mono text-[10px] font-semibold text-black dark:text-white uppercase tracking-wider">
          {t.center.currentEmotion}
        </span>
      </div>

      <div className="flex-1 min-h-0 p-2.5 grid grid-rows-4 gap-1.5">
        {EMOTION_KEYS.map((em) => {
          const pct = isLiveActive ? (currentEmotion.probabilities[em] ?? 0) : 0;
          const ec = getEmotionColor(em, isDark);
          const isDom = isLiveActive && currentEmotion.label === em;
          return (
            <div
              key={em}
              className="px-3 sm:px-3.5 py-1.5 lg:py-0 rounded-lg border flex items-center gap-3 sm:gap-3.5 transition-colors"
              style={{
                backgroundColor: isDom ? ec.soft : 'var(--p-inner)',
                borderColor: isDom ? ec.border : 'var(--p-border)',
              }}
            >
              <div className="w-20 sm:w-24 shrink-0 flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: ec.color }} />
                <span className="font-body text-[13px] sm:text-[13.5px] font-semibold text-black dark:text-white">
                  {em}
                </span>
              </div>
              <div className="flex-1 h-2.5 rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-500 ease-out"
                  style={{ width: `${pct}%`, backgroundColor: ec.color }}
                />
              </div>
              <span
                className="w-10 sm:w-11 text-right font-mono text-[13px] sm:text-[13.5px] font-bold tabular-nums shrink-0"
                style={{ color: ec.color }}
              >
                {pct}%
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function CountersCard() {
  const { t, theme, liveStatus, counters, currentEmotion } = useApp();
  const isDark = theme === 'dark';
  const isRecording = liveStatus === 'recording';

  const items = [
    { key: 'Happy', label: 'HAPPY', count: counters.Happy },
    { key: 'Sad', label: 'SAD', count: counters.Sad },
    { key: 'Angry', label: 'ANGRY', count: counters.Angry },
    { key: 'Neutral', label: 'NEUTRAL', count: counters.Neutral },
  ];

  return (
    <div
      className={`w-full min-h-[190px] lg:min-h-0 rounded-2xl ${SURFACE} flex flex-col overflow-hidden`}
      style={{ borderRadius: '10px', height: 'var(--top-row-h, auto)' }}
    >
      <div
        className="px-3.5 py-2 border-b flex items-center justify-between shrink-0"
        style={{ borderColor: 'var(--p-border)', backgroundColor: 'var(--p-inner)' }}
      >
        <span className="font-mono text-[10px] font-semibold text-black dark:text-white uppercase tracking-wider">
          {t.right.emotionCounters}
        </span>
      </div>

      <div className="flex-1 min-h-0 p-2.5 grid grid-cols-2 grid-rows-2 gap-1.5">
        {items.map((item) => {
          const isDom = isRecording && currentEmotion.label === item.key && item.count > 0;
          const ec = getEmotionColor(item.key, isDark);
          return (
            <div
              key={item.key}
              className="rounded-lg border flex flex-col items-center justify-center text-center p-2.5 transition-colors"
              style={{
                backgroundColor: isDom ? ec.soft : 'var(--p-inner)',
                borderColor: isDom ? ec.border : 'var(--p-border)',
              }}
            >
              <span
                className="font-mono text-[24px] sm:text-[26px] font-bold leading-none tabular-nums"
                style={{ color: item.count === 0 ? 'var(--p-muted)' : ec.color }}
              >
                {String(item.count).padStart(2, '0')}
              </span>
              <span className="mt-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-light-text-muted dark:text-dark-text-muted">
                {item.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function UnifiedTranscriptPanel() {
  const { t, theme, transcripts, eventLogs } = useApp();
  const scrollRef = useRef(null);
  const [exporting, setExporting] = useState(false);
  const [exportFailed, setExportFailed] = useState(false);
  const isDark = theme === 'dark';
  const canExport = eventLogs.length > 0 && !exporting;

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = 0;
    }
  }, [transcripts.length]);

  const downloadExcel = async () => {
    if (!canExport) return;
    setExporting(true);
    setExportFailed(false);
    try {
      await exportEventLogsToExcel(eventLogs);
    } catch {
      setExportFailed(true);
    } finally {
      setExporting(false);
    }
  };

  return (
    <div
      className={`flex-1 min-h-[300px] max-h-[460px] lg:min-h-0 lg:max-h-none rounded-2xl ${SURFACE} flex flex-col overflow-hidden`}
      style={{ borderRadius: '10px' }}
    >
      <div
        className="px-3.5 py-1.5 border-b flex items-center justify-between gap-2 shrink-0"
        style={{ borderColor: 'var(--p-border)', backgroundColor: 'var(--p-inner)' }}
      >
        <span className="font-mono text-[10px] font-semibold text-black dark:text-white uppercase tracking-wider">
          {t.center.liveTranscript}
        </span>

        <button
          type="button"
          disabled={!canExport}
          onClick={downloadExcel}
          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md border transition-colors ${
            canExport
              ? 'border-mint-flat bg-mint-flat text-black font-bold cursor-pointer hover:opacity-95'
              : 'border-light-hairline dark:border-mint-flat/20 bg-light-canvas dark:bg-[#020A07] text-light-text-muted dark:text-dark-text-muted cursor-not-allowed'
          }`}
        >
          <span className="material-symbols-outlined text-[12px]" aria-hidden="true">
            download
          </span>
          <span className="font-mono text-[9.5px] uppercase tracking-wider">
            {exporting ? t.right.exportingExcel : t.right.exportExcel}
          </span>
        </button>
      </div>

      {exportFailed && <p role="alert" className="px-3.5 py-2 text-sm">{t.right.exportFailed}</p>}

      {transcripts.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center text-center gap-2 px-6 py-8">
          <span className="material-symbols-outlined text-headline-md text-light-text-mint dark:text-mint-flat">
            graphic_eq
          </span>
          <p className="font-body text-body-sm text-light-text-muted dark:text-dark-text-muted max-w-sm">
            {t.center.emptyLiveTranscript}
          </p>
        </div>
      ) : (
        <div ref={scrollRef} className="flex-1 min-h-0 overflow-y-auto p-3 sm:p-3.5 flex flex-col gap-2">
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
                  className="w-20 sm:w-24 shrink-0 px-2 sm:px-2.5 py-2 flex flex-col items-center justify-center text-center border-r"
                  style={{ backgroundColor: ec.soft, borderColor: 'var(--p-border)' }}
                >
                  <span className="font-mono text-[9.5px] sm:text-[10px] font-bold uppercase" style={{ color: ec.color }}>
                    {entry.emotion}
                  </span>
                  <span
                    className="font-mono text-[12px] sm:text-[13px] font-bold tabular-nums leading-tight"
                    style={{ color: ec.color }}
                  >
                    {Math.round(entry.confidence * 100)}%
                  </span>
                  <span className="font-mono text-[8.5px] sm:text-[9px] text-light-text-muted dark:text-dark-text-muted tabular-nums mt-0.5">
                    {entry.timestamp}
                  </span>
                </div>
                <div className="flex-1 px-3 sm:px-3.5 py-2 sm:py-2.5 flex items-center">
                  <p className="font-body text-[12.5px] sm:text-[13px] leading-snug text-black dark:text-white">
                    {entry.text}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/**
 * Locked Final Responsive Layout #10:
 * - Desktop (lg+): Fixed 100vh, 4-Col Cinema Videos + Controls left, 8-Col Analytics & Live Transcript right
 * - Mobile (< lg): Smooth scroll, cameras hidden cleanly, Audio Config + Start Mic -> Emotion -> Counters -> Transcript
 */
export function UnifiedDashboardLayout() {
  return (
    <main className="flex-1 min-h-0 p-3 grid grid-cols-1 lg:grid-cols-12 gap-3 lg:overflow-hidden">
      <section className="lg:col-span-4 flex flex-col gap-3 min-h-0 lg:overflow-hidden">
        <LiveStreamPanel />
      </section>

      <section className="lg:col-span-8 flex flex-col gap-3 min-h-0 lg:overflow-hidden">
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 shrink-0">
          <div className="sm:col-span-7">
            <CurrentEmotionCard />
          </div>
          <div className="sm:col-span-5">
            <CountersCard />
          </div>
        </div>

        <UnifiedTranscriptPanel />
      </section>
    </main>
  );
}
