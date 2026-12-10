import React, { useRef, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { DEFAULT_SAMPLE_FILE } from '../../data/mockSession';

export function OfflineUploadPanel() {
  const {
    t,
    offlineStatus,
    selectedFile,
    handleSelectFile,
    batchProgress,
    startOfflineBatch,
    cancelOfflineBatch,
    settings,
    setSettings,
  } = useApp();

  const fileInputRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleFiles = (files) => {
    if (files && files[0]) {
      handleSelectFile(files[0]);
    }
  };

  if (offlineStatus === 'processing') {
    const eta = `00:${String(batchProgress.etaSeconds).padStart(2, '0')}`;
    const fusionDone = batchProgress.percent >= 100;

    return (
      <div role="tabpanel" className="flex flex-col gap-gutter-md flex-1">
        <article className="bg-light-surface dark:bg-dark-surface border border-mint-flat rounded p-gutter-lg flex flex-col gap-gutter-md">
          <div className="flex items-center justify-between">
            <span className="font-label text-label-sm text-light-text-mint dark:text-mint-flat uppercase">
              {t.left.batchAnalysis}
            </span>
            <span className="font-mono text-mono-lg text-light-text-mint dark:text-dark-text-mint tabular-nums">
              {batchProgress.percent}%
            </span>
          </div>
          <span className="font-mono text-mono-sm text-light-text-primary dark:text-dark-text-primary truncate">
            {selectedFile?.name} ({selectedFile?.sizeLabel})
          </span>
          <div className="w-full h-3 bg-light-track dark:bg-dark-track rounded-sm overflow-hidden border border-light-hairline dark:border-dark-hairline">
            <div
              className="h-full bg-mint-flat transition-all duration-surface-enter"
              style={{ width: `${batchProgress.percent}%` }}
            />
          </div>
          <span className="font-mono text-mono-sm text-light-text-muted dark:text-dark-text-muted tabular-nums">
            {t.left.estRemaining}: {eta}
          </span>
        </article>

        <article className="bg-light-surface dark:bg-dark-surface border border-light-hairline dark:border-dark-hairline rounded p-gutter-md flex flex-col gap-gutter-sm">
          <span className="font-label text-label-sm text-light-text-muted dark:text-dark-text-muted uppercase pb-gutter-xs border-b border-light-hairline dark:border-dark-hairline">
            {t.left.branchStatus}
          </span>

          <div className="flex items-center justify-between py-gutter-xs">
            <span className="font-body text-body-sm text-light-text-primary dark:text-dark-text-primary">
              {t.left.acousticBranch}
            </span>
            <span className="font-mono text-mono-sm text-light-text-mint dark:text-mint-flat uppercase">
              DONE
            </span>
          </div>

          <div className="flex items-center justify-between py-gutter-xs px-gutter-sm rounded-sm bg-light-elevated dark:bg-dark-elevated border border-light-hairline dark:border-dark-hairline">
            <span className="font-body text-body-sm text-light-text-mint dark:text-dark-text-mint">
              {t.left.asrBranch}
            </span>
            <span className="font-mono text-mono-sm text-light-text-mint dark:text-dark-text-mint uppercase tabular-nums">
              PROCESSING {batchProgress.percent}%
            </span>
          </div>

          <div className="flex items-center justify-between py-gutter-xs">
            <span className="font-body text-body-sm text-light-text-muted dark:text-dark-text-muted">
              {t.left.fusionBranch}
            </span>
            <span className="font-mono text-mono-sm text-light-text-muted dark:text-dark-text-muted uppercase">
              {fusionDone ? 'DONE' : 'PENDING'}
            </span>
          </div>
        </article>

        <button
          type="button"
          onClick={cancelOfflineBatch}
          className="mt-auto w-full inline-flex items-center justify-center gap-gutter-sm bg-light-surface dark:bg-dark-surface text-light-alert dark:text-dark-alert px-gutter-lg py-gutter-md rounded border border-light-alert dark:border-dark-alert cursor-pointer"
        >
          <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
            cancel
          </span>
          <span className="font-label text-label-lg uppercase tracking-wider">
            {t.left.cancelProcessing}
          </span>
        </button>
      </div>
    );
  }

  return (
    <div role="tabpanel" className="flex flex-col gap-gutter-md flex-1">
      <div
        onClick={() => fileInputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          handleFiles(e.dataTransfer.files);
        }}
        className={`bg-light-surface dark:bg-dark-surface border border-dashed rounded p-gutter-xl flex flex-col items-center justify-center text-center gap-gutter-sm cursor-pointer transition-colors duration-state-change ${
          isDragging ? 'border-mint-flat bg-light-elevated dark:bg-dark-elevated' : 'border-mint-flat'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".wav,.mp3,.mp4,.mov,audio/*,video/*"
          className="hidden"
          onChange={(e) => handleFiles(e.target.files)}
        />
        <span
          className="material-symbols-outlined text-light-text-mint dark:text-mint-flat text-headline-lg"
          aria-hidden="true"
        >
          upload_file
        </span>
        <span className="font-label text-label-lg text-light-text-primary dark:text-dark-text-primary uppercase">
          {t.left.dropTitle}
        </span>
        <span className="font-body text-body-sm text-light-text-muted dark:text-dark-text-muted">
          {t.left.dropSub}
        </span>
      </div>

      {selectedFile ? (
        <article className="bg-light-elevated dark:bg-dark-elevated border border-mint-flat rounded p-gutter-md flex flex-col gap-gutter-sm">
          <div className="flex items-center justify-between gap-gutter-sm">
            <div className="flex items-center gap-gutter-sm min-w-0">
              <span
                className="material-symbols-outlined text-light-text-mint dark:text-mint-flat text-title-sm shrink-0"
                aria-hidden="true"
              >
                audio_file
              </span>
              <span className="font-mono text-mono-sm text-light-text-mint dark:text-dark-text-mint truncate">
                {selectedFile.name} ({selectedFile.sizeLabel})
              </span>
            </div>
            <button
              type="button"
              onClick={() => handleSelectFile(null)}
              aria-label="Remove file"
              className="text-light-text-muted dark:text-dark-text-muted hover:text-light-text-primary dark:hover:text-dark-text-primary cursor-pointer shrink-0"
            >
              <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                close
              </span>
            </button>
          </div>
          <div className="flex items-center justify-between pt-gutter-xs border-t border-light-hairline dark:border-dark-hairline">
            <span className="font-mono text-mono-sm text-light-text-mint dark:text-mint-flat uppercase">
              {t.left.readyToProcess}
            </span>
            <span className="font-mono text-mono-sm text-light-text-muted dark:text-dark-text-muted tabular-nums">
              {selectedFile.sampleRate} • {selectedFile.channels}
            </span>
          </div>
        </article>
      ) : (
        <button
          type="button"
          onClick={() => handleSelectFile(DEFAULT_SAMPLE_FILE)}
          className="bg-light-surface dark:bg-dark-surface border border-light-hairline dark:border-dark-hairline rounded px-gutter-md py-gutter-sm font-mono text-mono-sm text-light-text-mint dark:text-mint-flat hover:border-mint-flat cursor-pointer"
        >
          + {t.left.loadSample}
        </button>
      )}

      <article className="bg-light-surface dark:bg-dark-surface border border-light-hairline dark:border-dark-hairline rounded p-gutter-md flex flex-col gap-gutter-sm">
        <div className="flex items-center justify-between">
          <span className="font-label text-label-sm text-light-text-primary dark:text-dark-text-primary uppercase">
            {t.left.confidenceThreshold}
          </span>
          <span className="font-mono text-mono-md text-light-text-mint dark:text-mint-flat tabular-nums">
            {settings.confidenceThreshold.toFixed(2)}
          </span>
        </div>

        <input
          type="range"
          min="0.50"
          max="0.95"
          step="0.05"
          value={settings.confidenceThreshold}
          onChange={(e) =>
            setSettings((prev) => ({
              ...prev,
              confidenceThreshold: parseFloat(e.target.value),
            }))
          }
          className="moodio-range w-full bg-light-track dark:bg-dark-track rounded-full"
          style={{
            background: `linear-gradient(to right, #5EBE97 0%, #5EBE97 ${
              ((settings.confidenceThreshold - 0.5) / 0.45) * 100
            }%, #1E3F33 ${((settings.confidenceThreshold - 0.5) / 0.45) * 100}%, #1E3F33 100%)`,
          }}
        />

        <div className="flex items-center justify-between">
          <span className="font-mono text-mono-sm text-light-text-muted dark:text-dark-text-muted tabular-nums">
            0.50
          </span>
          <span className="font-mono text-mono-sm text-light-text-muted dark:text-dark-text-muted tabular-nums">
            0.95
          </span>
        </div>
      </article>

      <button
        type="button"
        disabled={!selectedFile}
        onClick={startOfflineBatch}
        className={`mt-auto w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-md rounded border transition-colors duration-state-change ${
          selectedFile
            ? 'bg-mint-flat text-on-mint-flat border-mint-flat cursor-pointer'
            : 'bg-light-canvas dark:bg-dark-canvas text-light-text-muted dark:text-dark-text-muted border-light-hairline dark:border-dark-hairline cursor-not-allowed'
        }`}
      >
        <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
          play_arrow
        </span>
        <span className="font-label text-label-lg uppercase tracking-wider">
          {t.left.analyzeFile}
        </span>
      </button>
    </div>
  );
}
