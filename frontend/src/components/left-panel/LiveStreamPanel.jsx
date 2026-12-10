import React from 'react';
import { useApp } from '../../context/AppContext';
import { AUDIO_DEVICES } from '../../data/mockSession';
import { VideoSlotCard } from './VideoSlotCard';

const WINDOW_OPTIONS = ['2.0s', '3.0s', '5.0s'];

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

  return (
    <div role="tabpanel" className="flex flex-col gap-gutter-md flex-1">
      <VideoSlotCard
        slotId="user-webcam"
        title={t.left.userWebcam}
        badgeText={isRecording ? t.left.webcamRec : t.left.webcamIdle}
        placeholderText={
          isRecording ? t.left.webcamPlaceholderRec : t.left.webcamPlaceholderIdle
        }
        iconName="videocam"
        isActive={isRecording}
        isAlert={isAngry}
      />

      <VideoSlotCard
        slotId="cs-agent-dummy"
        title={t.left.csAgent}
        badgeText={isRecording ? t.left.csActive : t.left.csStandby}
        placeholderText={isRecording ? t.left.csPlaceholderActive : t.left.csPlaceholderIdle}
        iconName="support_agent"
        isActive={isRecording}
      />

      {/* Inline Audio & Model Controls — Auto-appears ONLY when Mic is Active */}
      {isRecording && (
        <article className="bg-light-surface dark:bg-dark-surface border border-light-hairline dark:border-[#19201E] p-gutter-md flex flex-col gap-3">
          {/* Audio Input Device */}
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="sidebar-audio-input"
              className="font-label text-[11px] text-light-text-primary dark:text-dark-text-primary uppercase tracking-wider"
            >
              {t.settings.audioInput}
            </label>
            <select
              id="sidebar-audio-input"
              value={settings.audioInput}
              onChange={(e) =>
                setSettings((prev) => ({ ...prev, audioInput: e.target.value }))
              }
              className="w-full bg-light-canvas dark:bg-dark-canvas border border-light-hairline dark:border-dark-hairline px-2.5 py-1.5 font-mono text-[11px] text-light-text-primary dark:text-dark-text-primary focus:border-mint-flat focus:outline-none"
            >
              {AUDIO_DEVICES.map((device) => (
                <option key={device} value={device}>
                  {device}
                </option>
              ))}
            </select>
          </div>

          {/* Sliding Window Duration */}
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <span className="font-label text-[11px] text-light-text-primary dark:text-dark-text-primary uppercase tracking-wider">
                {t.settings.slidingWindow}
              </span>
              <span className="font-mono text-[11px] text-light-text-mint dark:text-mint-flat tabular-nums">
                {settings.slidingWindow}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-1 bg-light-canvas dark:bg-dark-canvas border border-light-hairline dark:border-dark-hairline p-1">
              {WINDOW_OPTIONS.map((opt) => {
                const selected = settings.slidingWindow === opt;
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() =>
                      setSettings((prev) => ({ ...prev, slidingWindow: opt }))
                    }
                    className={`py-1 font-mono text-[11px] tabular-nums cursor-pointer transition-colors ${
                      selected
                        ? 'bg-light-elevated dark:bg-dark-elevated text-light-text-mint dark:text-dark-text-mint border border-mint-flat font-semibold'
                        : 'bg-transparent text-light-text-muted dark:text-dark-text-muted border border-transparent hover:text-light-text-primary dark:hover:text-dark-text-primary'
                    }`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Confidence Threshold */}
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <span className="font-label text-[11px] text-light-text-primary dark:text-dark-text-primary uppercase tracking-wider">
                {t.settings.confidenceThreshold}
              </span>
              <span className="font-mono text-[11px] text-light-text-mint dark:text-mint-flat tabular-nums">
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
                background: `linear-gradient(to right, #00E599 0%, #00E599 ${
                  ((settings.confidenceThreshold - 0.5) / 0.45) * 100
                }%, #1A2421 ${((settings.confidenceThreshold - 0.5) / 0.45) * 100}%, #1A2421 100%)`,
              }}
            />
          </div>
        </article>
      )}

      <div className="mt-auto flex flex-col gap-gutter-xs">
        {isRecording ? (
          <button
            type="button"
            onClick={stopLiveRecording}
            className="w-full inline-flex items-center justify-center gap-gutter-sm bg-light-alert dark:bg-dark-alert text-light-on-alert dark:text-dark-on-alert px-gutter-lg py-gutter-md rounded border border-light-alert dark:border-dark-alert cursor-pointer transition-colors duration-state-change"
          >
            <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
              stop_circle
            </span>
            <span className="font-label text-label-lg uppercase tracking-wider">
              {t.left.stopMic}
            </span>
          </button>
        ) : (
          <button
            type="button"
            onClick={startLiveRecording}
            className="w-full inline-flex items-center justify-center gap-gutter-sm bg-mint-flat text-on-mint-flat px-gutter-lg py-gutter-md rounded border border-mint-flat cursor-pointer transition-colors duration-state-change"
          >
            <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
              mic
            </span>
            <span className="font-label text-label-lg uppercase tracking-wider">
              {t.left.startMic}
            </span>
          </button>
        )}
      </div>
    </div>
  );
}
