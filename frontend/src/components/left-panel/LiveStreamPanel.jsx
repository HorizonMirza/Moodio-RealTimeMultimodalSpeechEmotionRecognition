import React, { useEffect, useRef, useState } from 'react';
import { useApp } from '../../context/AppContext';

const WINDOW_OPTIONS = ['0.5s', '1.0s', '2.0s', '3.0s', '4.0s'];

/**
 * Final Left Sidebar:
 * - Equal-height USER & CUSTOMER SERVICE Split Header Bar Monitor slots (50/50)
 * - Same exact header structure before AND after pressing START MIC (no CAM 01 / AGENT 02)
 * - Fixed AUDIO CONFIGURATION (0.5s / 1.0s / 2.0s)
 * - START MIC / STOP MIC button with hover sheen & lift effect
 */
export function LiveStreamPanel() {
  const {
    t,
    liveStatus,
    liveConnectionError,
    currentEmotion,
    startLiveRecording,
    stopLiveRecording,
    settings,
    setSettings,
  } = useApp();

  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const [camError, setCamError] = useState(false);

  const isRecording = liveStatus === 'recording';
  const isConnecting = liveStatus === 'connecting';
  const isAngry = isRecording && currentEmotion.label === 'Angry';

  // Turn on real browser webcam ONLY when START MIC is active; stop cleanly on STOP MIC
  useEffect(() => {
    let cancelled = false;

    const stopStream = () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      }
      if (videoRef.current) {
        videoRef.current.srcObject = null;
      }
    };

    if (!isRecording) {
      stopStream();
      setCamError(false);
      return undefined;
    }

    // Mobile (< 1024px) hides USER & CUSTOMER SERVICE cameras — skip webcam capture on mobile
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      stopStream();
      return undefined;
    }

    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setCamError(true);
      return undefined;
    }

    navigator.mediaDevices
      .getUserMedia({ video: { width: { ideal: 640 }, height: { ideal: 360 } }, audio: false })
      .then((stream) => {
        if (cancelled) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        streamRef.current = stream;
        setCamError(false);
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      })
      .catch(() => {
        if (!cancelled) setCamError(true);
      });

    return () => {
      cancelled = true;
      stopStream();
    };
  }, [isRecording]);

  const surface =
    'bg-light-surface/95 dark:bg-[#030F0B]/95 border border-light-hairline dark:border-mint-flat/35';

  return (
    <div className="flex-1 min-h-0 flex flex-col gap-2.5 lg:overflow-hidden">
      {/* 1. USER Slot — Desktop only (hidden on mobile phones) */}
      <div
        data-video-slot="user-webcam"
        className={`hidden lg:flex relative flex-1 min-h-0 rounded-2xl ${surface} ${
          isAngry ? 'border-light-alert dark:border-dark-alert' : isRecording ? 'border-mint-flat' : ''
        } flex-col transition-colors overflow-hidden`}
        style={{ borderRadius: '10px' }}
      >
        <div
          className="px-3.5 py-2 border-b flex items-center justify-between shrink-0"
          style={{ borderColor: 'var(--p-border)', backgroundColor: 'var(--p-inner)' }}
        >
          <span className="font-mono text-[10px] font-semibold text-black dark:text-white uppercase tracking-wider">
            {t.left.userWebcam}
          </span>
        </div>

        <div className="flex-1 min-h-0 relative flex items-center justify-center overflow-hidden">
          {isRecording ? (
            camError ? (
              <div className="flex flex-col items-center justify-center gap-1.5 p-3 text-center">
                <span className="material-symbols-outlined text-headline-md text-light-text-mint dark:text-mint-flat">
                  videocam_off
                </span>
                <span className="font-mono text-[10px] uppercase tracking-wider text-black dark:text-white">
                  {t.left.cameraUnavailable}
                </span>
              </div>
            ) : (
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="w-full h-full object-cover scale-x-[-1]"
              />
            )
          ) : (
            <span
              className="material-symbols-outlined text-[30px] text-light-text-mint dark:text-mint-flat"
              aria-hidden="true"
            >
              videocam
            </span>
          )}
        </div>
      </div>

      {/* 2. CUSTOMER SERVICE Slot — Desktop only (hidden on mobile phones) */}
      <div
        data-video-slot="cs-agent-dummy"
        className={`hidden lg:flex relative flex-1 min-h-0 rounded-2xl ${surface} ${
          isRecording ? 'border-mint-flat' : ''
        } flex-col transition-colors overflow-hidden`}
        style={{ borderRadius: '10px' }}
      >
        <div
          className="px-3.5 py-2 border-b flex items-center justify-between shrink-0"
          style={{ borderColor: 'var(--p-border)', backgroundColor: 'var(--p-inner)' }}
        >
          <span className="font-mono text-[10px] font-semibold text-black dark:text-white uppercase tracking-wider">
            {t.left.csAgent}
          </span>
        </div>

        <div className="flex-1 min-h-0 relative flex items-center justify-center overflow-hidden">
          {isRecording ? (
            <video
              src="/cs-agent-cow.webm"
              autoPlay
              loop
              muted
              playsInline
              className="w-full h-full object-cover"
            />
          ) : (
            <span
              className="material-symbols-outlined text-[30px] text-light-text-mint dark:text-mint-flat"
              aria-hidden="true"
            >
              support_agent
            </span>
          )}
        </div>
      </div>

      {/* 3. Fixed AUDIO CONFIGURATION Card — Unified Split Header Monitor matching all other cards */}
      <div
        className={`shrink-0 rounded-2xl ${surface} flex flex-col overflow-hidden`}
        style={{ borderRadius: '10px' }}
      >
        <div
          className="px-3.5 py-2 border-b flex items-center justify-between shrink-0"
          style={{ borderColor: 'var(--p-border)', backgroundColor: 'var(--p-inner)' }}
        >
          <span className="font-mono text-[10px] font-semibold text-black dark:text-white uppercase tracking-wider">
            {t.left.audioConfig}
          </span>
        </div>

        <div className="p-2.5">
          <div
            className="grid grid-cols-5 gap-1 p-1 rounded-xl border"
            style={{ backgroundColor: 'var(--p-inner)', borderColor: 'var(--p-border)' }}
          >
            {WINDOW_OPTIONS.map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => setSettings((p) => ({ ...p, slidingWindow: opt }))}
                className={`py-1.5 rounded-lg font-mono text-[10.5px] cursor-pointer transition-colors ${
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
      </div>

      {/* 4. Fixed TRANSCRIPT MODE Card — Unified Split Header Monitor matching all other cards */}
      <div
        className={`shrink-0 rounded-2xl ${surface} flex flex-col overflow-hidden`}
        style={{ borderRadius: '10px' }}
      >
        <div
          className="px-3.5 py-2 border-b flex items-center justify-between shrink-0"
          style={{ borderColor: 'var(--p-border)', backgroundColor: 'var(--p-inner)' }}
        >
          <span className="font-mono text-[10px] font-semibold text-black dark:text-white uppercase tracking-wider">
            {t.left.transcriptMode}
          </span>
        </div>

        <div className="p-2.5">
          <div
            className="grid grid-cols-2 gap-1 p-1 rounded-xl border"
            style={{ backgroundColor: 'var(--p-inner)', borderColor: 'var(--p-border)' }}
          >
            <button
              type="button"
              onClick={() => setSettings((p) => ({ ...p, detectionMode: 'interval' }))}
              className={`py-1.5 rounded-lg font-mono text-[10.5px] uppercase cursor-pointer transition-colors ${
                settings.detectionMode === 'interval'
                  ? 'bg-mint-flat text-black font-bold'
                  : 'text-light-text-muted dark:text-dark-text-muted hover:text-black dark:hover:text-white'
              }`}
            >
              {t.left.modeInterval}
            </button>
            <button
              type="button"
              onClick={() => setSettings((p) => ({ ...p, detectionMode: 'utterance' }))}
              className={`py-1.5 rounded-lg font-mono text-[10.5px] uppercase cursor-pointer transition-colors ${
                settings.detectionMode === 'utterance'
                  ? 'bg-mint-flat text-black font-bold'
                  : 'text-light-text-muted dark:text-dark-text-muted hover:text-black dark:hover:text-white'
              }`}
            >
              {t.left.modeUtterance}
            </button>
          </div>
        </div>
      </div>

      {/* 4. Primary Action Button (START MIC / STOP MIC) with Hover Sheen + Lift Effect */}
      <button
        type="button"
        onClick={isRecording ? stopLiveRecording : startLiveRecording}
        disabled={isConnecting}
        className={`start-mic-hover shrink-0 w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 font-bold cursor-pointer ${
          isRecording
            ? 'moodio-stop-mic-btn'
            : 'bg-mint-flat text-black border border-mint-flat'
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
            className="mic-icon-badge material-symbols-outlined text-[18px]"
            style={{ color: '#FFFFFF' }}
            aria-hidden="true"
          >
            stop_circle
          </span>
        ) : (
          <span className="mic-icon-badge w-5 h-5 rounded-full bg-black/15 flex items-center justify-center">
            <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
              mic
            </span>
          </span>
        )}
        <span
          className="font-label text-label-lg uppercase tracking-wider"
          style={isRecording ? { color: '#FFFFFF' } : undefined}
        >
          {isRecording ? t.left.stopMic : isConnecting ? t.left.connectingMic : t.left.startMic}
        </span>
      </button>
      {liveConnectionError && <p role="alert" className="text-sm">{t.left.liveConnectionError}</p>}
    </div>
  );
}
