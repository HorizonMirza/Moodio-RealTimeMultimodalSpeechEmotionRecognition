import React from 'react';
import { useApp } from '../../context/AppContext';
import { VideoSlotCard } from './VideoSlotCard';

export function LiveStreamPanel() {
  const {
    t,
    liveStatus,
    currentEmotion,
    startLiveRecording,
    stopLiveRecording,
    setActiveModal,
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

        {!isRecording && (
          <button
            type="button"
            onClick={() => setActiveModal('mic_error')}
            className="w-full py-gutter-xs text-center font-mono text-mono-sm text-light-text-muted dark:text-dark-text-muted hover:text-light-text-primary dark:hover:text-dark-text-primary cursor-pointer"
          >
            [{t.left.testMicError}]
          </button>
        )}
      </div>
    </div>
  );
}
