import React from 'react';
import { useApp } from '../../context/AppContext';

export function EmotionCountersCard() {
  const { t, counters, currentEmotion } = useApp();

  const total = counters.Happy + counters.Sad + counters.Angry + counters.Neutral;

  const cards = [
    { key: 'Happy', label: t.right.happyCount, count: counters.Happy, isAlert: false },
    { key: 'Sad', label: t.right.sadCount, count: counters.Sad, isAlert: false },
    { key: 'Angry', label: t.right.angryCount, count: counters.Angry, isAlert: true },
    { key: 'Neutral', label: t.right.neutralCount, count: counters.Neutral, isAlert: false },
  ];

  return (
    <article className="bg-light-surface dark:bg-dark-surface border border-light-hairline dark:border-dark-hairline rounded p-gutter-lg flex flex-col gap-gutter-md">
      <header className="flex items-center justify-between border-b border-light-hairline dark:border-dark-hairline pb-gutter-sm">
        <span className="font-label text-label-lg text-light-text-primary dark:text-dark-text-primary uppercase tracking-wider">
          {t.right.emotionCounters}
        </span>
        <span
          className={`font-mono text-mono-sm tabular-nums ${
            total > 0
              ? 'text-light-text-mint dark:text-mint-flat'
              : 'text-light-text-muted dark:text-dark-text-muted'
          }`}
        >
          {t.right.total}: {String(total).padStart(2, '0')}
        </span>
      </header>

      <div className="grid grid-cols-2 gap-gutter-sm">
        {cards.map((item) => {
          const isActive = currentEmotion.label === item.key && item.count > 0;
          const activeBorder = isActive
            ? item.isAlert
              ? 'bg-light-canvas dark:bg-dark-canvas border-light-alert dark:border-dark-alert'
              : 'bg-light-elevated dark:bg-dark-elevated border-mint-flat'
            : 'bg-light-canvas dark:bg-dark-canvas border-light-hairline dark:border-dark-hairline';

          const labelColor = isActive
            ? item.isAlert
              ? 'text-light-alert dark:text-dark-alert'
              : 'text-light-text-mint dark:text-dark-text-mint'
            : 'text-light-text-muted dark:text-dark-text-muted';

          const valueColor =
            item.count === 0
              ? 'text-light-text-muted dark:text-dark-text-muted'
              : item.isAlert
              ? 'text-light-alert dark:text-dark-alert'
              : isActive
              ? 'text-light-text-mint dark:text-dark-text-mint'
              : 'text-light-text-primary dark:text-dark-text-primary';

          const sparkFill = item.isAlert
            ? 'bg-light-alert dark:bg-dark-alert'
            : 'bg-mint-flat';

          return (
            <div
              key={item.key}
              className={`border rounded p-gutter-md flex flex-col gap-gutter-xs transition-colors duration-state-change ${activeBorder}`}
            >
              <span className={`font-label text-label-sm uppercase ${labelColor}`}>
                {item.label}
              </span>
              <span className={`font-mono text-mono-lg tabular-nums ${valueColor}`}>
                {String(item.count).padStart(2, '0')}
              </span>
              {item.count > 0 ? (
                <div className="flex items-end gap-gutter-xs h-3 pt-gutter-xs">
                  {[1, 2, 2, 3, 3].map((h, i) => (
                    <span
                      key={i}
                      className={`w-2 ${
                        i < Math.min(5, item.count + 1)
                          ? sparkFill
                          : 'bg-light-track dark:bg-dark-track'
                      }`}
                      style={{ height: `${h * 4}px` }}
                    />
                  ))}
                </div>
              ) : (
                <div className="w-full h-px bg-light-track dark:bg-dark-track mt-gutter-sm" />
              )}
            </div>
          );
        })}
      </div>
    </article>
  );
}
