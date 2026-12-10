import React from 'react';
import { useApp } from '../../context/AppContext';
import { exportEventLogsToExcel } from '../../utils/exportExcel';
import { getEmotionColor } from '../../data/emotionColors';

/**
 * Final Right Column:
 * - EMOTION LABEL COUNTERS: Split Header Monitor + #7 Big Centered Stat Tiles (2x2 full height)
 * - EVENT LOG TABLE: Split Header Monitor + #10 Compact Telemetry Studio Table + Direct Styled Excel (.xlsx) Export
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
      {/* 1. EMOTION LABEL COUNTERS — #7 Big Centered Stat Tiles */}
      <div
        className={`shrink-0 rounded-2xl ${surface} flex flex-col overflow-hidden`}
        style={{ borderRadius: '10px', height: 'var(--top-row-h, 236px)' }}
      >
        <div
          className="px-3.5 py-2 border-b flex items-center justify-between shrink-0"
          style={{ borderColor: 'var(--p-border)', backgroundColor: 'var(--p-inner)' }}
        >
          <span className="font-mono text-[10px] font-semibold text-black dark:text-white uppercase tracking-wider">
            {t.right.emotionCounters}
          </span>
        </div>

        <div className="flex-1 min-h-0 p-3 grid grid-cols-2 grid-rows-2 gap-2">
          {items.map((item) => {
            const isDom = currentEmotion.label === item.key && item.count > 0;
            const ec = getEmotionColor(item.key, isDark);
            return (
              <div
                key={item.key}
                className="rounded-lg border flex flex-col items-center justify-center text-center p-2 transition-colors"
                style={{
                  backgroundColor: isDom ? ec.soft : 'var(--p-inner)',
                  borderColor: isDom ? ec.border : 'var(--p-border)',
                }}
              >
                <span
                  className="font-mono text-[28px] font-bold leading-none tabular-nums"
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

      {/* 2. EVENT LOG TABLE — #10 Compact Telemetry Studio Table */}
      <div
        className={`flex-1 min-h-0 rounded-2xl ${surface} flex flex-col overflow-hidden`}
        style={{ borderRadius: '10px' }}
      >
        <div
          className="px-3.5 py-1.5 border-b flex items-center justify-between shrink-0"
          style={{ borderColor: 'var(--p-border)', backgroundColor: 'var(--p-inner)' }}
        >
          <span className="font-mono text-[10px] font-semibold text-black dark:text-white uppercase tracking-wider">
            {t.right.eventLogTable}
          </span>
          <button
            type="button"
            disabled={!hasLogs}
            onClick={() => exportEventLogsToExcel(eventLogs)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md border transition-colors ${
              hasLogs
                ? 'border-mint-flat bg-mint-flat text-black font-bold cursor-pointer hover:opacity-95'
                : 'border-light-hairline dark:border-mint-flat/20 bg-light-canvas dark:bg-[#020A07] text-light-text-muted dark:text-dark-text-muted cursor-not-allowed'
            }`}
          >
            <span className="material-symbols-outlined text-[12px]" aria-hidden="true">
              download
            </span>
            <span className="font-mono text-[9.5px] uppercase tracking-wider">
              {t.right.exportCsv}
            </span>
          </button>
        </div>

        {eventLogs.length === 0 ? (
          <div className="flex-1 flex items-center justify-center text-center px-6">
            <p className="font-body text-body-sm text-light-text-muted dark:text-dark-text-muted">
              {t.right.emptyLogLive}
            </p>
          </div>
        ) : (
          <div className="flex-1 min-h-0 overflow-y-auto">
            <table className="w-full text-left border-collapse">
              <thead
                className="sticky top-0 z-10 border-b"
                style={{ backgroundColor: 'var(--p-inner)', borderColor: 'var(--p-border)' }}
              >
                <tr>
                  <th className="py-2 pl-3.5 pr-2 font-mono text-[9.5px] font-semibold uppercase tracking-wider text-light-text-muted dark:text-dark-text-muted">
                    {t.right.colTime}
                  </th>
                  <th className="py-2 px-2 font-mono text-[9.5px] font-semibold uppercase tracking-wider text-light-text-muted dark:text-dark-text-muted">
                    {t.right.colEmotion}
                  </th>
                  <th className="py-2 px-2 font-mono text-[9.5px] font-semibold uppercase tracking-wider text-light-text-muted dark:text-dark-text-muted">
                    {t.right.colConf}
                  </th>
                  <th className="py-2 pl-2 pr-3.5 font-mono text-[9.5px] font-semibold uppercase tracking-wider text-light-text-muted dark:text-dark-text-muted">
                    {t.right.colTranscript}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y" style={{ borderColor: 'var(--p-border)' }}>
                {eventLogs.map((row, idx) => {
                  const ec = getEmotionColor(row.emotion, isDark);
                  return (
                    <tr
                      key={row.id}
                      className="hover:bg-white/5 transition-colors"
                      style={{
                        backgroundColor: idx === 0 ? ec.soft : undefined,
                        borderColor: 'var(--p-border)',
                      }}
                    >
                      <td className="py-1.5 pl-3.5 pr-2 font-mono text-[11px] text-light-text-muted dark:text-dark-text-muted tabular-nums whitespace-nowrap">
                        {row.timestamp}
                      </td>
                      <td className="py-1.5 px-2 whitespace-nowrap">
                        <span
                          className="font-mono text-[10px] font-bold px-2 py-0.5 rounded-full uppercase"
                          style={{ backgroundColor: ec.soft, color: ec.color }}
                        >
                          {row.emotion}
                        </span>
                      </td>
                      <td
                        className="py-1.5 px-2 font-mono text-[11px] font-semibold tabular-nums whitespace-nowrap"
                        style={{ color: ec.color }}
                      >
                        {Math.round(row.confidence * 100)}%
                      </td>
                      <td className="py-1.5 pl-2 pr-3.5 max-w-[160px]">
                        <span className="font-body text-[11.5px] text-light-text-primary dark:text-dark-text-primary block truncate">
                          {row.transcript}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
