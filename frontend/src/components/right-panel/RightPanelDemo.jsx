import React from 'react';
import { useApp } from '../../context/AppContext';
import { exportEventLogsToCsv } from '../../utils/exportCsv';
import { getEmotionColor } from '../../data/emotionColors';

/**
 * Final Right Column: #1 TopBar-Matched Cards with 4-Emotion Color System
 * (Happy = Blue, Sad = Yellow, Angry = Red, Neutral = Green)
 */
export function RightPanelDemo() {
  const { t, theme, counters, currentEmotion, eventLogs } = useApp();
  const isDark = theme === 'dark';

  const hasLogs = eventLogs.length > 0;

  const items = [
    { key: 'Happy', label: 'HAPPY', count: counters.Happy },
    { key: 'Sad', label: 'SAD', count: counters.Sad },
    { key: 'Angry', label: 'ANGRY', count: counters.Angry },
    { key: 'Neutral', label: 'NEUTRAL', count: counters.Neutral },
  ];

  const surface =
    'bg-light-surface/95 dark:bg-[#030F0B]/95 border border-light-hairline dark:border-mint-flat/35';

  return (
    <div className="flex-1 min-h-0 flex flex-col gap-2.5 overflow-hidden">
      {/* Emotion Label Counters — Exact synced height with User Webcam */}
      <div
        className={`shrink-0 rounded-2xl p-4 ${surface} flex flex-col justify-between gap-2.5`}
        style={{ borderRadius: '10px', height: 'var(--top-row-h, 236px)' }}
      >
        <div className="flex items-center justify-between">
          <span className="font-mono text-[11px] font-semibold text-black dark:text-white uppercase tracking-[0.16em]">
            {t.right.emotionCounters}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2">
          {items.map((item) => {
            const isDom = currentEmotion.label === item.key && item.count > 0;
            const ec = getEmotionColor(item.key, isDark);
            return (
              <div
                key={item.key}
                className="p-3 rounded-xl border flex flex-col gap-1 transition-colors"
                style={{
                  backgroundColor: isDom ? ec.soft : 'var(--p-inner)',
                  borderColor: isDom ? ec.border : 'var(--p-border)',
                }}
              >
                <div className="flex items-center gap-1.5">
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: ec.color }}
                  />
                  <span className="font-mono text-[10px] text-light-text-muted dark:text-dark-text-muted uppercase">
                    {item.label} COUNT
                  </span>
                </div>
                <span
                  className="font-mono text-[24px] font-bold tabular-nums leading-none"
                  style={{
                    color: item.count === 0 ? 'var(--p-muted)' : ec.color,
                  }}
                >
                  {String(item.count).padStart(2, '0')}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Event Log Table */}
      <div
        className={`flex-1 min-h-0 rounded-2xl p-4 ${surface} flex flex-col gap-2.5 overflow-hidden`}
        style={{ borderRadius: '10px' }}
      >
        <div className="flex items-center justify-between shrink-0">
          <span className="font-mono text-[11px] font-semibold text-black dark:text-white uppercase tracking-[0.16em]">
            {t.right.eventLogTable}
          </span>
          <button
            type="button"
            disabled={!hasLogs}
            onClick={() => exportEventLogsToCsv(eventLogs, 'moodio_event_log')}
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border transition-colors ${
              hasLogs
                ? 'border-mint-flat bg-mint-flat text-black font-bold cursor-pointer'
                : 'border-light-hairline dark:border-mint-flat/20 bg-light-canvas dark:bg-[#020A07] text-light-text-muted dark:text-dark-text-muted cursor-not-allowed'
            }`}
          >
            <span className="material-symbols-outlined text-[13px]" aria-hidden="true">
              download
            </span>
            <span className="font-mono text-[10px] uppercase tracking-wider">
              {t.right.exportCsv}
            </span>
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto pr-0.5">
          <table className="w-full text-left border-collapse">
            <thead className="sticky top-0 bg-light-surface dark:bg-[#030F0B] border-b border-light-hairline dark:border-mint-flat/20">
              <tr>
                <th className="py-2 pr-2 font-mono text-[10px] text-light-text-muted dark:text-dark-text-muted uppercase">
                  {t.right.colTime}
                </th>
                <th className="py-2 px-1.5 font-mono text-[10px] text-light-text-muted dark:text-dark-text-muted uppercase">
                  {t.right.colSource}
                </th>
                <th className="py-2 px-1.5 font-mono text-[10px] text-light-text-muted dark:text-dark-text-muted uppercase">
                  {t.right.colEmotion}
                </th>
                <th className="py-2 px-1.5 font-mono text-[10px] text-light-text-muted dark:text-dark-text-muted uppercase">
                  {t.right.colConf}
                </th>
                <th className="py-2 pl-1.5 font-mono text-[10px] text-light-text-muted dark:text-dark-text-muted uppercase">
                  {t.right.colTranscript}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-light-hairline dark:divide-mint-flat/15">
              {eventLogs.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="py-10 text-center font-body text-body-sm text-light-text-muted dark:text-dark-text-muted"
                  >
                    {t.right.emptyLogLive}
                  </td>
                </tr>
              ) : (
                eventLogs.map((row, idx) => {
                  const ec = getEmotionColor(row.emotion, isDark);
                  return (
                    <tr
                      key={row.id}
                      style={idx === 0 ? { backgroundColor: ec.soft } : undefined}
                    >
                      <td className="py-2 pr-2 font-mono text-[11px] text-light-text-muted dark:text-dark-text-muted tabular-nums whitespace-nowrap">
                        {row.timestamp}
                      </td>
                      <td className="py-2 px-1.5 font-mono text-[11px] text-light-text-primary dark:text-dark-text-primary whitespace-nowrap">
                        {row.source}
                      </td>
                      <td className="py-2 px-1.5 whitespace-nowrap">
                        <span
                          className="font-mono text-[10px] font-bold px-2 py-0.5 rounded-full uppercase"
                          style={{ backgroundColor: ec.soft, color: ec.color }}
                        >
                          {row.emotion}
                        </span>
                      </td>
                      <td
                        className="py-2 px-1.5 font-mono text-[11px] font-semibold tabular-nums whitespace-nowrap"
                        style={{ color: ec.color }}
                      >
                        {Math.round(row.confidence * 100)}%
                      </td>
                      <td className="py-2 pl-1.5 max-w-[140px]">
                        <span className="font-body text-[11px] text-light-text-primary dark:text-dark-text-primary block truncate">
                          {row.transcript}
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
