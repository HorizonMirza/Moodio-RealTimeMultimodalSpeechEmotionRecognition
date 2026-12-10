import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { AUDIO_DEVICES } from '../../data/mockSession';

const WINDOW_OPTIONS = ['2.0s', '3.0s', '5.0s'];

/**
 * Final Left Sidebar: #6 Expandable Accordion Settings + Dual Clean Video Slots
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

  const resetDefaults = () => {
    setSettings({
      audioInput: AUDIO_DEVICES[0],
      slidingWindow: '3.0s',
      confidenceThreshold: 0.75,
      csDummyAutoResponse: true,
    });
  };

  const surface =
    'bg-light-surface/95 dark:bg-[#030F0B]/95 border border-light-hairline dark:border-mint-flat/35';

  return (
    <div className="flex-1 min-h-0 flex flex-col gap-2.5 overflow-hidden">
      {/* User Webcam Placeholder Slot */}
      <div
        data-video-slot="user-webcam"
        className={`flex-1 min-h-0 rounded-2xl ${surface} ${
          isAngry ? 'border-light-alert dark:border-dark-alert' : isRecording ? 'border-mint-flat' : ''
        } flex flex-col items-center justify-center gap-1.5 p-3 text-center transition-colors`}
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

      {/* CS Agent Dummy Video Placeholder Slot */}
      <div
        data-video-slot="cs-agent-dummy"
        className={`flex-1 min-h-0 rounded-2xl ${surface} ${
          isRecording ? 'border-mint-flat' : ''
        } flex flex-col items-center justify-center gap-1.5 p-3 text-center transition-colors`}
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

      {/* Expandable Accordion Audio Config */}
      <div className={`shrink-0 rounded-2xl ${surface} overflow-hidden`}>
        <button
          type="button"
          onClick={() => setAccordionOpen((o) => !o)}
          className="w-full px-3.5 py-2.5 flex items-center justify-between cursor-pointer"
        >
          <span className="font-mono text-[11px] text-light-text-primary dark:text-dark-text-mint uppercase">
            ⚙ AUDIO CONFIG ({settings.slidingWindow} • {settings.confidenceThreshold.toFixed(2)})
          </span>
          <span className="font-mono text-[11px] text-light-text-mint dark:text-mint-flat">
            {accordionOpen ? '▾' : '▸'}
          </span>
        </button>

        {accordionOpen && (
          <div className="px-3.5 pb-3.5 flex flex-col gap-2">
            {/* Audio Input Device */}
            <div className="flex flex-col gap-1">
              <label
                htmlFor="sidebar-audio-input"
                className="font-mono text-[10px] text-light-text-muted dark:text-dark-text-muted uppercase tracking-wider"
              >
                {t.settings.audioInput}
              </label>
              <select
                id="sidebar-audio-input"
                value={settings.audioInput}
                onChange={(e) => setSettings((p) => ({ ...p, audioInput: e.target.value }))}
                className="w-full px-2.5 py-1.5 rounded-xl bg-light-canvas dark:bg-[#020A07] border border-light-hairline dark:border-mint-flat/25 font-mono text-[11px] text-light-text-primary dark:text-dark-text-primary focus:border-mint-flat focus:outline-none"
              >
                {AUDIO_DEVICES.map((d) => (
                  <option key={d} value={d} className="bg-[#030F0B] text-white">
                    {d}
                  </option>
                ))}
              </select>
            </div>

            {/* Sliding Window Duration */}
            <div className="flex flex-col gap-1">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] text-light-text-muted dark:text-dark-text-muted uppercase tracking-wider">
                  {t.settings.slidingWindow}
                </span>
                <span className="px-2 py-0.5 rounded bg-mint-flat text-black font-mono text-[10px] font-bold">
                  {settings.slidingWindow}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1 p-1 rounded-full bg-light-canvas dark:bg-[#020A07] border border-light-hairline dark:border-mint-flat/20">
                {WINDOW_OPTIONS.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setSettings((p) => ({ ...p, slidingWindow: opt }))}
                    className={`py-1 rounded-full font-mono text-[11px] cursor-pointer transition-colors ${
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

            {/* Confidence Threshold */}
            <div className="flex flex-col gap-1">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] text-light-text-muted dark:text-dark-text-muted uppercase tracking-wider">
                  {t.settings.confidenceThreshold}
                </span>
                <span className="px-2 py-0.5 rounded bg-mint-flat text-black font-mono text-[10px] font-bold">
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
                  setSettings((p) => ({ ...p, confidenceThreshold: parseFloat(e.target.value) }))
                }
                className="moodio-range w-full rounded-full"
                style={{
                  background: `linear-gradient(to right, #00E599 0%, #00E599 ${
                    ((settings.confidenceThreshold - 0.5) / 0.45) * 100
                  }%, #0A251B ${((settings.confidenceThreshold - 0.5) / 0.45) * 100}%, #0A251B 100%)`,
                }}
              />
            </div>

            {/* Reset Default */}
            <button
              type="button"
              onClick={resetDefaults}
              className="w-full py-1.5 rounded-full border border-light-hairline dark:border-mint-flat/25 bg-light-canvas dark:bg-[#020A07] hover:border-mint-flat font-mono text-[10px] text-light-text-muted dark:text-dark-text-muted hover:text-black dark:hover:text-mint-flat uppercase tracking-widest cursor-pointer transition-colors"
            >
              ↺ RESET DEFAULT
            </button>
          </div>
        )}
      </div>

      {/* Primary Action Pill Button */}
      <button
        type="button"
        onClick={isRecording ? stopLiveRecording : startLiveRecording}
        className={`shrink-0 w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full font-bold cursor-pointer transition-colors ${
          isRecording
            ? 'bg-light-alert dark:bg-dark-alert text-white dark:text-black border border-light-alert dark:border-dark-alert'
            : 'bg-mint-flat text-black border border-mint-flat hover:opacity-95'
        }`}
      >
        <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
          {isRecording ? 'stop_circle' : 'mic'}
        </span>
        <span className="font-label text-label-lg uppercase tracking-wider">
          {isRecording ? t.left.stopMic : t.left.startMic}
        </span>
      </button>
    </div>
  );
}
