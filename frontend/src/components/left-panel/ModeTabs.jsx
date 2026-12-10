import React from 'react';
import { useApp } from '../../context/AppContext';

export function ModeTabs() {
  const { t, mode, setMode } = useApp();

  return (
    <div
      role="tablist"
      aria-label="Input Mode"
      className="grid grid-cols-2 bg-light-surface dark:bg-dark-surface border border-light-hairline dark:border-dark-hairline rounded p-gutter-xs gap-gutter-xs"
    >
      <button
        role="tab"
        type="button"
        aria-selected={mode === 'live'}
        onClick={() => setMode('live')}
        className={`px-gutter-sm py-gutter-sm rounded-sm text-center cursor-pointer transition-colors duration-state-change ${
          mode === 'live'
            ? 'bg-light-elevated dark:bg-dark-elevated border border-mint-flat text-light-text-mint dark:text-dark-text-mint'
            : 'bg-transparent border border-transparent text-light-text-muted dark:text-dark-text-muted'
        }`}
      >
        <span className="font-label text-label-sm uppercase tracking-wider">
          {t.left.liveStream}
        </span>
      </button>

      <button
        role="tab"
        type="button"
        aria-selected={mode === 'offline'}
        onClick={() => setMode('offline')}
        className={`px-gutter-sm py-gutter-sm rounded-sm text-center cursor-pointer transition-colors duration-state-change ${
          mode === 'offline'
            ? 'bg-light-elevated dark:bg-dark-elevated border border-mint-flat text-light-text-mint dark:text-dark-text-mint'
            : 'bg-transparent border border-transparent text-light-text-muted dark:text-dark-text-muted'
        }`}
      >
        <span className="font-label text-label-sm uppercase tracking-wider">
          {t.left.offlineUpload}
        </span>
      </button>
    </div>
  );
}
