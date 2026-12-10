import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { AUDIO_DEVICES } from '../../data/mockSession';

const WINDOW_OPTIONS = ['2.0s', '3.0s', '5.0s'];

export function SettingsModal() {
  const { t, settings, setSettings, toggleTheme, setActiveModal } = useApp();
  const [draft, setDraft] = useState(settings);

  const handleSave = () => {
    setSettings(draft);
    setActiveModal(null);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-gutter-xl bg-black/80">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-modal-title"
        className="bg-light-surface dark:bg-dark-surface border border-light-hairline dark:border-dark-hairline rounded w-full max-w-xl flex flex-col"
      >
        <header className="flex items-center justify-between px-gutter-xl py-gutter-lg border-b border-light-hairline dark:border-dark-hairline">
          <div className="flex items-center gap-gutter-sm">
            <span
              className="material-symbols-outlined text-light-text-mint dark:text-mint-flat text-headline-md"
              aria-hidden="true"
            >
              tune
            </span>
            <h1
              id="settings-modal-title"
              className="font-headline text-headline-md text-light-text-primary dark:text-dark-text-primary uppercase tracking-wide"
            >
              {t.settings.title}
            </h1>
          </div>

          <div className="flex items-center gap-gutter-xs">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle Light/Dark Mode"
              className="w-8 h-8 inline-flex items-center justify-center rounded border border-light-hairline dark:border-dark-hairline bg-light-canvas dark:bg-dark-canvas text-light-text-primary dark:text-dark-text-primary cursor-pointer"
            >
              <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
                contrast
              </span>
            </button>
            <button
              type="button"
              onClick={() => setActiveModal(null)}
              aria-label="Close settings"
              className="w-8 h-8 inline-flex items-center justify-center rounded border border-light-hairline dark:border-dark-hairline bg-light-canvas dark:bg-dark-canvas text-light-text-muted dark:text-dark-text-muted hover:text-light-text-primary dark:hover:text-dark-text-primary cursor-pointer"
            >
              <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
                close
              </span>
            </button>
          </div>
        </header>

        <div className="p-gutter-xl flex flex-col gap-gutter-lg">
          <div className="flex flex-col gap-gutter-sm">
            <label
              htmlFor="audio-input-select"
              className="font-label text-label-sm text-light-text-primary dark:text-dark-text-primary uppercase"
            >
              {t.settings.audioInput}
            </label>
            <select
              id="audio-input-select"
              value={draft.audioInput}
              onChange={(e) => setDraft((prev) => ({ ...prev, audioInput: e.target.value }))}
              className="w-full bg-light-canvas dark:bg-dark-canvas border border-light-hairline dark:border-dark-hairline rounded px-gutter-md py-gutter-sm font-mono text-mono-sm text-light-text-primary dark:text-dark-text-primary focus:border-mint-flat focus:outline-none"
            >
              {AUDIO_DEVICES.map((device) => (
                <option key={device} value={device}>
                  {device}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-gutter-sm">
            <div className="flex items-center justify-between">
              <span className="font-label text-label-sm text-light-text-primary dark:text-dark-text-primary uppercase">
                {t.settings.slidingWindow}
              </span>
              <span className="font-mono text-mono-sm text-light-text-mint dark:text-mint-flat tabular-nums">
                {draft.slidingWindow} {t.settings.active}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-gutter-sm bg-light-canvas dark:bg-dark-canvas border border-light-hairline dark:border-dark-hairline rounded p-gutter-xs">
              {WINDOW_OPTIONS.map((opt) => {
                const selected = draft.slidingWindow === opt;
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setDraft((prev) => ({ ...prev, slidingWindow: opt }))}
                    className={`py-gutter-sm rounded-sm cursor-pointer transition-colors duration-state-change ${
                      selected
                        ? 'bg-light-elevated dark:bg-dark-elevated text-light-text-mint dark:text-dark-text-mint border border-mint-flat'
                        : 'bg-transparent text-light-text-muted dark:text-dark-text-muted border border-transparent'
                    }`}
                  >
                    <span className="font-mono text-mono-md tabular-nums">{opt}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col gap-gutter-sm">
            <div className="flex items-center justify-between">
              <span className="font-label text-label-sm text-light-text-primary dark:text-dark-text-primary uppercase">
                {t.settings.confidenceThreshold}
              </span>
              <span className="font-mono text-mono-md text-light-text-mint dark:text-mint-flat tabular-nums">
                {draft.confidenceThreshold.toFixed(2)}
              </span>
            </div>

            <input
              type="range"
              min="0.50"
              max="0.95"
              step="0.05"
              value={draft.confidenceThreshold}
              onChange={(e) =>
                setDraft((prev) => ({
                  ...prev,
                  confidenceThreshold: parseFloat(e.target.value),
                }))
              }
              className="moodio-range w-full bg-light-track dark:bg-dark-track rounded-full"
              style={{
                background: `linear-gradient(to right, #5EBE97 0%, #5EBE97 ${
                  ((draft.confidenceThreshold - 0.5) / 0.45) * 100
                }%, #1E3F33 ${((draft.confidenceThreshold - 0.5) / 0.45) * 100}%, #1E3F33 100%)`,
              }}
            />

            <p className="font-body text-body-sm text-light-text-muted dark:text-dark-text-muted">
              {t.settings.thresholdDesc}
            </p>
          </div>

          <div className="bg-light-canvas dark:bg-dark-canvas border border-light-hairline dark:border-dark-hairline rounded p-gutter-md flex items-center justify-between gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm text-light-text-primary dark:text-dark-text-primary uppercase">
                {t.settings.csAutoResponse}
              </span>
              <span className="font-body text-body-sm text-light-text-muted dark:text-dark-text-muted">
                {t.settings.csAutoDesc}
              </span>
            </div>
            <div className="flex items-center gap-gutter-sm shrink-0">
              <span
                className={`font-mono text-mono-sm uppercase ${
                  draft.csDummyAutoResponse
                    ? 'text-light-text-mint dark:text-mint-flat'
                    : 'text-light-text-muted dark:text-dark-text-muted'
                }`}
              >
                {draft.csDummyAutoResponse ? t.settings.enabled : t.settings.disabled}
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={draft.csDummyAutoResponse}
                onClick={() =>
                  setDraft((prev) => ({
                    ...prev,
                    csDummyAutoResponse: !prev.csDummyAutoResponse,
                  }))
                }
                className={`w-11 h-6 rounded-full p-gutter-xs flex items-center cursor-pointer transition-colors duration-state-change ${
                  draft.csDummyAutoResponse
                    ? 'bg-mint-flat justify-end'
                    : 'bg-light-track dark:bg-dark-track justify-start'
                }`}
              >
                <span className="w-4 h-4 rounded-full bg-light-surface dark:bg-dark-canvas" />
              </button>
            </div>
          </div>
        </div>

        <footer className="flex items-center justify-end gap-gutter-sm px-gutter-xl py-gutter-lg border-t border-light-hairline dark:border-dark-hairline">
          <button
            type="button"
            onClick={() => setActiveModal(null)}
            className="px-gutter-lg py-gutter-sm rounded border border-light-hairline dark:border-dark-hairline bg-light-canvas dark:bg-dark-canvas text-light-text-primary dark:text-dark-text-primary cursor-pointer"
          >
            <span className="font-label text-label-lg uppercase">{t.settings.cancel}</span>
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="px-gutter-lg py-gutter-sm rounded border border-mint-flat bg-mint-flat text-on-mint-flat cursor-pointer"
          >
            <span className="font-label text-label-lg uppercase">{t.settings.save}</span>
          </button>
        </footer>
      </div>
    </div>
  );
}
