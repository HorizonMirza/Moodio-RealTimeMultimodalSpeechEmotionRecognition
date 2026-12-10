import React from 'react';
import { useApp } from '../../context/AppContext';
import { exportEventLogsToCsv } from '../../utils/exportCsv';

export function EventLogTableCard() {
  const { t, mode, eventLogs } = useApp();
  const hasLogs = eventLogs.length > 0;

  return (
    <article className="bg-light-surface dark:bg-dark-surface border border-light-hairline dark:border-dark-hairline rounded p-gutter-lg flex flex-col gap-gutter-md flex-1 min-h-[280px]">
      <header className="flex items-center justify-between gap-gutter-sm border-b border-light-hairline dark:border-dark-hairline pb-gutter-sm">
        <span className="font-label text-label-lg text-light-text-primary dark:text-dark-text-primary uppercase tracking-wider">
          {t.right.eventLogTable}
        </span>
        <button
          type="button"
          disabled={!hasLogs}
          onClick={() => exportEventLogsToCsv(eventLogs, 'moodio_event_log')}
          className={`inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded border transition-colors duration-state-change ${
            hasLogs
              ? 'border-mint-flat bg-mint-flat text-on-mint-flat cursor-pointer'
              : 'border-light-hairline dark:border-dark-hairline bg-light-canvas dark:bg-dark-canvas text-light-text-muted dark:text-dark-text-muted cursor-not-allowed'
          }`}
        >
          <span className="material-symbols-outlined text-body-sm" aria-hidden="true">
            download
          </span>
          <span className="font-label text-label-sm uppercase">{t.right.exportCsv}</span>
        </button>
      </header>

      <div className="flex-1 max-h-[360px] overflow-y-auto bg-light-canvas dark:bg-dark-canvas border border-light-hairline dark:border-dark-hairline rounded">
        <table className="w-full text-left border-collapse">
          <thead className="sticky top-0 bg-light-surface dark:bg-dark-surface border-b border-light-hairline dark:border-dark-hairline">
            <tr>
              <th scope="col" className="px-gutter-sm py-gutter-sm">
                <span className="font-label text-label-sm text-light-text-muted dark:text-dark-text-muted uppercase">
                  {t.right.colTime}
                </span>
              </th>
              <th scope="col" className="px-gutter-sm py-gutter-sm">
                <span className="font-label text-label-sm text-light-text-muted dark:text-dark-text-muted uppercase">
                  {t.right.colSource}
                </span>
              </th>
              <th scope="col" className="px-gutter-sm py-gutter-sm">
                <span className="font-label text-label-sm text-light-text-muted dark:text-dark-text-muted uppercase">
                  {t.right.colEmotion}
                </span>
              </th>
              <th scope="col" className="px-gutter-sm py-gutter-sm">
                <span className="font-label text-label-sm text-light-text-muted dark:text-dark-text-muted uppercase">
                  {t.right.colConf}
                </span>
              </th>
              <th scope="col" className="px-gutter-sm py-gutter-sm">
                <span className="font-label text-label-sm text-light-text-muted dark:text-dark-text-muted uppercase">
                  {t.right.colTranscript}
                </span>
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-light-hairline dark:divide-dark-hairline">
            {!hasLogs ? (
              <tr>
                <td colSpan={5} className="px-gutter-md py-section text-center">
                  <span className="font-body text-body-sm text-light-text-muted dark:text-dark-text-muted">
                    {mode === 'offline' ? t.right.emptyLogOffline : t.right.emptyLogLive}
                  </span>
                </td>
              </tr>
            ) : (
              eventLogs.map((row, idx) => {
                const isFirst = idx === 0;
                const isAngry = row.emotion === 'Angry';
                const rowBg = isFirst
                  ? isAngry
                    ? 'bg-light-surface dark:bg-dark-surface'
                    : 'bg-light-elevated dark:bg-dark-elevated'
                  : idx % 2 === 1
                  ? 'bg-light-canvas dark:bg-dark-canvas'
                  : 'bg-light-surface dark:bg-dark-surface';

                const emotionColor = isAngry
                  ? 'text-light-alert dark:text-dark-alert'
                  : row.emotion === 'Happy'
                  ? 'text-light-text-mint dark:text-mint-flat'
                  : 'text-light-text-muted dark:text-dark-text-muted';

                return (
                  <tr key={row.id} className={rowBg}>
                    <td className="px-gutter-sm py-gutter-sm whitespace-nowrap">
                      <span
                        className={`font-mono text-mono-sm tabular-nums ${
                          isFirst && !isAngry
                            ? 'text-light-text-mint dark:text-dark-text-mint'
                            : 'text-light-text-muted dark:text-dark-text-muted'
                        }`}
                      >
                        {row.timestamp}
                      </span>
                    </td>
                    <td className="px-gutter-sm py-gutter-sm whitespace-nowrap">
                      <span className="font-mono text-mono-sm text-light-text-primary dark:text-dark-text-primary">
                        {row.source}
                      </span>
                    </td>
                    <td className="px-gutter-sm py-gutter-sm whitespace-nowrap">
                      <span className={`font-label text-label-sm uppercase ${emotionColor}`}>
                        {row.emotion.toUpperCase()}
                      </span>
                    </td>
                    <td className="px-gutter-sm py-gutter-sm whitespace-nowrap">
                      <span
                        className={`font-mono text-mono-sm tabular-nums ${
                          isAngry
                            ? 'text-light-alert dark:text-dark-alert'
                            : 'text-light-text-mint dark:text-dark-text-mint'
                        }`}
                      >
                        {Math.round(row.confidence * 100)}%
                      </span>
                    </td>
                    <td className="px-gutter-sm py-gutter-sm max-w-[160px]">
                      <span className="font-body text-body-sm text-light-text-primary dark:text-dark-text-primary block truncate">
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
    </article>
  );
}
