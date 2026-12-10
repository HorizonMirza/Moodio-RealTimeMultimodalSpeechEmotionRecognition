import React from 'react';

/**
 * Clean flexible video slot placeholder that scales cleanly inside fixed 100vh
 * without overflowing, ready to bind to a <video> stream.
 */
export function VideoSlotCard({
  title,
  placeholderText,
  iconName,
  isActive = false,
  isAlert = false,
  slotId,
}) {
  const outerBorder = isAlert
    ? 'border-light-alert dark:border-dark-alert'
    : isActive
    ? 'border-mint-flat'
    : 'border-light-hairline dark:border-dark-hairline';

  const iconColor = isAlert
    ? 'text-light-alert dark:text-dark-alert'
    : isActive
    ? 'text-light-text-mint dark:text-mint-flat'
    : 'text-light-text-muted dark:text-dark-text-muted';

  return (
    <article
      data-video-slot={slotId}
      className={`flex-1 min-h-0 bg-light-surface dark:bg-dark-surface border ${outerBorder} rounded p-2.5 flex flex-col gap-1.5 transition-colors duration-state-change`}
    >
      <div className="flex items-center justify-between gap-gutter-xs shrink-0">
        <span className="font-label text-[11px] text-light-text-primary dark:text-dark-text-primary uppercase tracking-wider truncate">
          {title}
        </span>
      </div>

      {/* Flexible slot container — mount <video> element here when integrating */}
      <div className="flex-1 min-h-0 w-full bg-light-canvas dark:bg-dark-canvas border border-light-hairline dark:border-dark-hairline rounded-sm flex flex-col items-center justify-center gap-1.5 px-3 text-center">
        <span className={`material-symbols-outlined text-headline-md ${iconColor}`} aria-hidden="true">
          {iconName}
        </span>
        <span
          className={`font-mono text-[11px] tabular-nums ${
            isActive
              ? 'text-light-text-mint dark:text-mint-flat'
              : 'text-light-text-muted dark:text-dark-text-muted'
          }`}
        >
          {placeholderText}
        </span>
      </div>
    </article>
  );
}
