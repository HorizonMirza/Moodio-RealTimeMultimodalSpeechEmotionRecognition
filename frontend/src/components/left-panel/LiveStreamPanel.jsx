import React, { useEffect, useRef, useState } from 'react';
import { useApp } from '../../context/AppContext';

const WINDOW_OPTIONS = ['0.5s', '1.0s', '2.0s'];

/**
 * Final Left Sidebar:
 * - Equal-height User Webcam & CS Agent Dummy Video Slot (50/50) with locked #6 Split Header Bar Monitor design
 * - Live browser webcam + temporary CS Agent visual shown ONLY when START MIC is active
 * - Fixed AUDIO CONFIGURATION (0.5s / 1.0s / 2.0s)
 * - START MIC / STOP MIC button with hover sheen & lift effect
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

  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const [camError, setCamError] = useState(false);

  const isRecording = liveStatus === 'recording';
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

  const renderSplitHeaderStandby = ({ icon, label, channelTag, isAlert }) => (
    <div className="w-full h-full flex flex-col">
      <div
        className="px-3.5 py-2 border-b flex items-center justify-between shrink-0"
        style={{ borderColor: 'var(--p-border)', backgroundColor: 'var(--p-inner)' }}
      >
        <span className="font-mono text-[10px] font-semibold text-black dark:text-white uppercase tracking-wider">
          {label}
        </span>
        <span className="font-mono text-[9px] uppercase" style={{ color: 'var(--p-accent)' }}>
          {channelTag}
        </span>
      </div>
      <div className="flex-1 flex items-center justify-center">
        <span
          className={`material-symbols-outlined text-[30px] ${
            isAlert
              ? 'text-light-alert dark:text-dark-alert'
              : 'text-light-text-mint dark:text-mint-flat'
          }`}
          aria-hidden="true"
        >
          {icon}
        </span>
      </div>
    </div>
  );

  return (
    <div className="flex-1 min-h-0 flex flex-col gap-2.5 overflow-hidden">
      {/* 1. User Webcam Slot — Equal height with CS Agent & Top Row; live camera when START MIC is active */}
      <div
        data-video-slot="user-webcam"
        className={`relative flex-1 min-h-0 rounded-2xl ${surface} ${
          isAngry ? 'border-light-alert dark:border-dark-alert' : isRecording ? 'border-mint-flat' : ''
        } flex flex-col items-center justify-center text-center transition-colors overflow-hidden`}
        style={{ borderRadius: '10px' }}
      >
        {isRecording ? (
          camError ? (
            <div className="flex flex-col items-center justify-center gap-1.5 p-3">
              <span className="material-symbols-outlined text-headline-md text-light-text-mint dark:text-mint-flat">
                videocam_off
              </span>
              <span className="font-mono text-[10px] uppercase tracking-wider text-black dark:text-white">
                CAMERA UNAVAILABLE • AUDIO ONLY
              </span>
            </div>
          ) : (
            <>
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="w-full h-full object-cover scale-x-[-1]"
              />
              <span className="absolute top-2.5 left-2.5 inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-black/65 backdrop-blur-sm border border-mint-flat/40 font-mono text-[9px] font-bold uppercase tracking-wider text-white">
                <span className="w-1.5 h-1.5 rounded-full bg-mint-flat animate-pulse" />
                USER WEBCAM • LIVE
              </span>
            </>
          )
        ) : (
          renderSplitHeaderStandby({
            icon: 'videocam',
            label: t.left.userWebcam,
            channelTag: 'CAM 01',
            isAlert: isAngry,
          })
        )}
      </div>

      {/* 2. CS Agent Dummy Video Slot — Equal height; shows temporary CS Agent image ONLY when START MIC is active */}
      <div
        data-video-slot="cs-agent-dummy"
        className={`relative flex-1 min-h-0 rounded-2xl ${surface} ${
          isRecording ? 'border-mint-flat' : ''
        } flex flex-col items-center justify-center text-center transition-colors overflow-hidden`}
        style={{ borderRadius: '10px' }}
      >
        {isRecording ? (
          <>
            <img
              src="/cs-agent-dummy.svg"
              alt="CS Agent Dummy Video Feed"
              className="w-full h-full object-cover"
            />
            <span className="absolute top-2.5 left-2.5 inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-black/65 backdrop-blur-sm border border-mint-flat/40 font-mono text-[9px] font-bold uppercase tracking-wider text-white">
              <span className="w-1.5 h-1.5 rounded-full bg-mint-flat animate-pulse" />
              CS AGENT • CONNECTED
            </span>
          </>
        ) : (
          renderSplitHeaderStandby({
            icon: 'support_agent',
            label: t.left.csAgent,
            channelTag: 'AGENT 02',
            isAlert: false,
          })
        )}
      </div>

      {/* 3. Fixed AUDIO CONFIGURATION Card (0.5s / 1.0s / 2.0s) */}
      <div
        className={`shrink-0 rounded-2xl ${surface} p-3.5 flex flex-col gap-2.5 overflow-hidden`}
        style={{
          borderRadius: '10px',
          borderLeftWidth: '3px',
          borderLeftColor: 'var(--p-accent)',
        }}
      >
        <span className="font-mono text-[11px] font-semibold text-black dark:text-white uppercase tracking-[0.16em]">
          AUDIO CONFIGURATION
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

      {/* 4. Primary Action Button (START MIC / STOP MIC) with Hover Sheen + Lift Effect */}
      <button
        type="button"
        onClick={isRecording ? stopLiveRecording : startLiveRecording}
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
          {isRecording ? t.left.stopMic : t.left.startMic}
        </span>
      </button>
    </div>
  );
}
