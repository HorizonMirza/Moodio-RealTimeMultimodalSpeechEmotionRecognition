import React from 'react';
import { useApp } from '../../context/AppContext';

const WINDOW_OPTIONS = ['0.5s', '1.0s', '2.0s'];

/**
 * Final Left Sidebar:
 * - Equal-height User Webcam & CS Agent Dummy Video Slot (50/50 split)
 * - Fixed (non-collapsible) AUDIO CONFIG with 0.5s / 1.0s / 2.0s selector
 * - START MIC / STOP MIC button with crisp visibility in both states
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

  const isRecording = liveStatus === 'recording';
  const isAngry = isRecording && currentEmotion.label === 'Angry';

  const surface =
    'bg-light-surface/95 dark:bg-[#030F0B]/95 border border-light-hairline dark:border-mint-flat/35';

  return (
    <div className="flex-1 min-h-0 flex flex-col gap-2.5 overflow-hidden">
      {/* 1. User Webcam Placeholder Slot — Equal height with CS Agent */}
      <div
        data-video-slot="user-webcam"
        className={`flex-1 min-h-0 rounded-2xl ${surface} ${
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

      {/* 2. CS Agent Dummy Video Placeholder Slot — Equal height with User Webcam */}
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

      {/* 3. Fixed Audio Config Card (No icon, no (1.0s), non-collapsible) */}
      <div
        className={`shrink-0 rounded-2xl ${surface} p-3.5 flex flex-col gap-2.5 overflow-hidden`}
        style={{
          borderRadius: '10px',
          borderLeftWidth: '3px',
          borderLeftColor: 'var(--p-accent)',
        }}
      >
        <span className="font-mono text-[11px] font-semibold text-black dark:text-white uppercase tracking-[0.16em]">
          AUDIO CONFIG
        </span>

        <div
          className="grid grid-cols-3 gap-1 p-1 rounded-xl border"
          style={{ backgroundColor: 'var(--p-inner)', borderColor: 'var(--p-border)' }}
        >
          {WINDOW_OPTIONS.map((opt) => (
            <button
              key={opt}
              type="button"
              onClick={() => setSettings((p) => ({ ...p, slidingWindow: opt }))}
              className={`py-1.5 rounded-lg font-mono text-[11px] cursor-pointer transition-colors ${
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

      {/* 4. Primary Action Button (START MIC / STOP MIC) */}
      <button
        type="button"
        onClick={isRecording ? stopLiveRecording : startLiveRecording}
        className={`shrink-0 w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 font-bold cursor-pointer transition-all ${
          isRecording
            ? 'moodio-stop-mic-btn'
            : 'bg-mint-flat text-black border border-mint-flat hover:opacity-95'
        }`}
        style={
          isRecording
            ? {
                borderRadius: '10px',
                background: 'linear-gradient(180deg, #F43F5E 0%, #E11D48 100%)',
                border: '1px solid #FB7185',
                color: '#FFFFFF',
                boxShadow:
                  'inset 0 1px 0 rgba(255, 255, 255, 0.35), 0 0 18px -4px rgba(244, 63, 94, 0.55)',
              }
            : { borderRadius: '10px' }
        }
      >
        {isRecording ? (
          <span
            className="material-symbols-outlined text-[18px]"
            style={{ color: '#FFFFFF' }}
            aria-hidden="true"
          >
            stop_circle
          </span>
        ) : (
          <span className="w-5 h-5 rounded-full bg-black/15 flex items-center justify-center">
            <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
              mic
            </span>
          </span>
        )}
        <span
          className="font-label text-label-lg uppercase tracking-wider"
          style={isRecording ? { color: '#FFFFFF' } : undefined}
        >
          {isRecording ? t.left.stopMic : t.left.startMic}
        </span>
      </button>
    </div>
  );
}
