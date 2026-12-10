import React from 'react';

/**
 * Clean 16:9 empty video slot placeholder ready to bind to a <video> stream
 * (User Webcam MediaStream or CS Agent Dummy Video) in the integration phase.
 */
export function VideoSlotCard({
  title,
  badgeText,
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

  const badgeClass = isAlert
    ? 'bg-light-canvas dark:bg-dark-canvas border-light-alert dark:border-dark-alert text-light-alert dark:text-dark-alert'
    : isActive
    ? 'bg-light-elevated dark:bg-dark-elevated border-mint-flat text-light-text-mint dark:text-dark-text-mint'
    : 'bg-light-canvas dark:bg-dark-canvas border-light-hairline dark:border-dark-hairline text-light-text-muted dark:text-dark-text-muted';

  const iconColor = isAlert
    ? 'text-light-alert dark:text-dark-alert'
    : isActive
    ? 'text-light-text-mint dark:text-mint-flat'
    : 'text-light-text-muted dark:text-dark-text-muted';

  return (
    <article
      data-video-slot={slotId}
      className={`bg-light-surface dark:bg-dark-surface border ${outerBorder} rounded p-gutter-md flex flex-col gap-gutter-sm transition-colors duration-state-change`}
    >
      <div className="flex items-center justify-between gap-gutter-xs">
        <span className="font-label text-label-sm text-light-text-primary dark:text-dark-text-primary uppercase truncate">
          {title}
        </span>
        <span
          className={`font-mono text-mono-sm px-gutter-sm py-gutter-xs rounded-sm border shrink-0 ${badgeClass}`}
        >
          {badgeText}
        </span>
      </div>

      {/* Empty 16:9 slot container — mount <video> element here when integrating */}
      <div className="aspect-video w-full bg-light-canvas dark:bg-dark-canvas border border-light-hairline dark:border-dark-hairline rounded-sm flex flex-col items-center justify-center gap-gutter-sm px-gutter-md text-center">
        <span className={`material-symbols-outlined text-headline-lg ${iconColor}`} aria-hidden="true">
          {iconName}
        </span>
        <span
          className={`font-mono text-mono-sm tabular-nums ${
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
