import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';

const WINDOW_OPTIONS = ['0.5s', '1.0s', '2.0s'];

/**
 * Locked Left Sidebar (#10 Precision Rounded-XL + Left Accent Stripe on Audio Config)
 * Exact approved structure: User Webcam, CS Agent Dummy Slot, Audio Config (0.5s/1.0s/2.0s), Audio Live CTA
 */
export function LiveStreamPanel() {
  const {
    t,
    liveStatus,
    currentEmotion,
    startLiveRecording,
    stopLiveRecording,
    settings,
    setSettings,
  } = useApp();

  const [accordionOpen, setAccordionOpen] = useState(true);

  const isRecording = liveStatus === 'recording';
  const isAngry = isRecording && currentEmotion.label === 'Angry';

  const surface =
    'bg-light-surface/95 dark:bg-[#030F0B]/95 border border-light-hairline dark:border-mint-flat/35';

  return (
    <div className="flex-1 min-h-0 flex flex-col gap-2.5 overflow-hidden">
      {/* 1. User Webcam Placeholder Slot — Fixed 236px top-row height aligned with Current Emotion & Counters */}
      <div
        data-video-slot="user-webcam"
        className={`h-[236px] shrink-0 rounded-2xl ${surface} ${
          isAngry ? 'border-light-alert dark:border-dark-alert' : isRecording ? 'border-mint-flat' : ''
        } flex flex-col items-center justify-center gap-2 p-3 text-center transition-colors`}
        style={{ borderRadius: '10px' }}
      >
        <span
          className={`material-symbols-outlined text-headline-md ${
            isAngry
              ? 'text-light-alert dark:text-dark-alert'
              : 'text-light-text-mint dark:text-mint-flat'
          }`}
          aria-hidden="true"
        >
          videocam
        </span>
        <span className="font-mono text-[10px] text-light-text-primary dark:text-dark-text-mint uppercase tracking-wider">
          {t.left.userWebcam}
        </span>
      </div>

      {/* 2. CS Agent Dummy Video Placeholder Slot */}
      <div
        data-video-slot="cs-agent-dummy"
        className={`flex-1 min-h-0 rounded-2xl ${surface} ${
          isRecording ? 'border-mint-flat' : ''
        } flex flex-col items-center justify-center gap-2 p-3 text-center transition-colors`}
        style={{ borderRadius: '10px' }}
      >
        <span
          className="material-symbols-outlined text-headline-md text-light-text-mint dark:text-mint-flat"
          aria-hidden="true"
        >
          support_agent
        </span>
        <span className="font-mono text-[10px] text-light-text-primary dark:text-dark-text-mint uppercase tracking-wider">
          {t.left.csAgent}
        </span>
      </div>

      {/* 3. Expandable Accordion Audio Config — Left Accent Stripe + Sliding Window (0.5s / 1.0s / 2.0s) */}
      <div
        className={`shrink-0 rounded-2xl ${surface} overflow-hidden`}
        style={{
          borderRadius: '10px',
          borderLeftWidth: '3px',
          borderLeftColor: 'var(--p-accent)',
        }}
      >
        <button
          type="button"
          onClick={() => setAccordionOpen((o) => !o)}
          className="w-full px-3.5 py-2.5 flex items-center justify-between cursor-pointer"
        >
          <span className="font-mono text-[11px] text-light-text-primary dark:text-dark-text-mint uppercase">
            ⚙ AUDIO CONFIG ({settings.slidingWindow})
          </span>
          <span className="font-mono text-[11px] text-light-text-mint dark:text-mint-flat">
            {accordionOpen ? '▾' : '▸'}
          </span>
        </button>

        {accordionOpen && (
          <div className="px-3.5 pb-3.5 flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10px] text-light-text-muted dark:text-dark-text-muted uppercase tracking-wider">
                {t.settings.slidingWindow}
              </span>
              <span className="px-2 py-0.5 rounded-md bg-mint-flat text-black font-mono text-[10px] font-bold">
                {settings.slidingWindow}
              </span>
            </div>

            <div
              className="grid grid-cols-3 gap-1 p-1 rounded-xl border"
              style={{ backgroundColor: 'var(--p-inner)', borderColor: 'var(--p-border)' }}
            >
              {WINDOW_OPTIONS.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setSettings((p) => ({ ...p, slidingWindow: opt }))}
                  className={`py-1 rounded-lg font-mono text-[11px] cursor-pointer transition-colors ${
                    settings.slidingWindow === opt
                      ? 'bg-mint-flat text-black font-bold'
                      : 'text-light-text-muted dark:text-dark-text-muted hover:text-black dark:hover:text-white'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* 4. Primary Action Button (Rounded-XL + Circular Mic Badge) */}
      <button
        type="button"
        onClick={isRecording ? stopLiveRecording : startLiveRecording}
        className={`shrink-0 w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl font-bold cursor-pointer transition-all ${
          isRecording
            ? 'bg-light-alert dark:bg-dark-alert text-white dark:text-black border border-light-alert dark:border-dark-alert'
            : 'bg-mint-flat text-black border border-mint-flat hover:opacity-95'
        }`}
      >
        {isRecording ? (
          <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
            stop_circle
          </span>
        ) : (
          <span className="w-5 h-5 rounded-full bg-black/15 flex items-center justify-center">
            <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
              mic
            </span>
          </span>
        )}
        <span className="font-label text-label-lg uppercase tracking-wider">
          {isRecording ? t.left.stopMic : t.left.startMic}
        </span>
      </button>
    </div>
  );
}
