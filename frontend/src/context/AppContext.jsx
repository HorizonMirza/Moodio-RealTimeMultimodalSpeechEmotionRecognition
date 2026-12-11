import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { translations } from '../i18n/translations';
import {
  AUDIO_DEVICES,
  DEFAULT_SAMPLE_FILE,
  LIVE_SIMULATION_SCRIPT,
  OFFLINE_BATCH_SEGMENTS,
} from '../data/mockSession';
import { playButtonSound } from '../utils/soundEngine';
import { GREEN_THEMES } from '../data/greenThemes';
import { FONT_PRESETS } from '../data/styleDemos';
import { COLOR_PALETTES } from '../data/colorPalettes';
import { APP_WELCOME_MATCH_DEMOS } from '../data/appWelcomeMatchDemos';
import { MoodioAudioStreamClient, fetchBackendHealth } from '../utils/audioStreamClient';

// Locked Light Mode Theme #4: Cool Slate Mist
const LOCKED_LIGHT_MODE = {
  canvas: '#E8EEF4',
  card: '#FFFFFF',
  cardBg: '#FFFFFF',
  cardShadow: '0 2px 6px -2px rgba(15,23,42,0.08)',
  inner: '#F1F5F9',
  border: '#CBD5E1',
  text: '#0F172A',
  muted: '#475569',
  accent: '#059669',
  accentSoft: 'rgba(5,150,105,0.11)',
  accentText: '#FFFFFF',
};

const AppContext = createContext(null);

const INITIAL_COUNTERS = { Happy: 0, Sad: 0, Angry: 0, Neutral: 0 };
const INITIAL_PROBS = { Happy: 0, Sad: 0, Angry: 0, Neutral: 0 };

function formatNowTime() {
  const d = new Date();
  return d.toTimeString().slice(0, 8);
}

function getInitialScreenFromUrl() {
  if (typeof window === 'undefined') return 'welcome';
  const path = window.location.pathname.toLowerCase().replace(/\/+$/, '') || '/';
  if (path === '/' || path === '/welcome') {
    return 'welcome';
  }
  if (path === '/app') {
    return 'dashboard';
  }
  return 'not_found';
}

export function AppProvider({ children }) {
  const [screen, setScreenState] = useState(getInitialScreenFromUrl); // 'welcome' | 'initializing' | 'dashboard'
  const [mode, setMode] = useState('live'); // 'live' | 'offline'
  const [theme, setTheme] = useState('dark'); // 'dark' | 'light'
  const [greenThemeId, setGreenThemeId] = useState(2); // Locked to #2 Electric Jade Luxe
  const [paletteId, setPaletteId] = useState(9); // Locked to #9 Neutral Carbon & Pure Off-White
  const [appWelcomeMatchId, setAppWelcomeMatchId] = useState(2); // Locked to #2 Soft Welcome Match
  const [rimStyle, setRimStyle] = useState(4); // Locked to #4 Deep Obsidian Subtle Rim
  const [fontPresetId, setFontPresetId] = useState(10); // Locked to #10 DM Sans
  const [activeTransition, setActiveTransition] = useState(null);
  const [switchBodyClass, setSwitchBodyClass] = useState('');
  const [lang, setLang] = useState('en'); // 'en' | 'id'
  const [isMuted, setIsMuted] = useState(false);
  const [soundPreset, setSoundPreset] = useState(1);

  // Live session state
  const [liveStatus, setLiveStatus] = useState('idle'); // 'idle' | 'recording'
  const [engineMode, setEngineMode] = useState('demo_fallback'); // 'live_model' | 'demo_fallback'
  const [backendHealth, setBackendHealth] = useState(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  // Offline upload state
  const [offlineStatus, setOfflineStatus] = useState('ready'); // 'empty' | 'ready' | 'processing' | 'done'
  const [selectedFile, setSelectedFile] = useState(DEFAULT_SAMPLE_FILE);
  const [batchProgress, setBatchProgress] = useState({
    percent: 0,
    currentSegment: 0,
    totalSegments: OFFLINE_BATCH_SEGMENTS.length,
    etaSeconds: 0,
  });

  // Telemetry & inference display state (4 emotions: Happy, Sad, Angry, Neutral)
  const [currentEmotion, setCurrentEmotion] = useState({
    label: null,
    confidence: 0,
    probabilities: INITIAL_PROBS,
  });
  const [transcripts, setTranscripts] = useState([]);
  const [eventLogs, setEventLogs] = useState([]);
  const [counters, setCounters] = useState(INITIAL_COUNTERS);

  // Settings
  const [settings, setSettings] = useState({
    audioInput: AUDIO_DEVICES[0],
    detectionMode: 'interval', // 'interval' | 'utterance'
    slidingWindow: '2.0s',
    confidenceThreshold: 0.0,
    csDummyAutoResponse: true,
  });

  // Modals
  const [activeModal, setActiveModal] = useState(null); // null | 'settings' | 'summary' | 'mic_error'
  const [sessionId, setSessionId] = useState('SES-2026-041');

  const liveScriptIndexRef = useRef(0);
  const batchTimerRef = useRef(null);
  const streamClientRef = useRef(null);
  const lastLiveTranscriptRef = useRef('');
  const isStartingMicRef = useRef(false);

  // Check backend health once on startup
  useEffect(() => {
    let active = true;
    fetchBackendHealth().then((info) => {
      if (!active) return;
      setBackendHealth(info);
      if (info?.model_loaded) {
        setEngineMode('live_model');
      }
    });
    return () => {
      active = false;
      streamClientRef.current?.stop();
    };
  }, []);

  const setScreen = (nextScreen) => {
    setScreenState(nextScreen);
    if (typeof window !== 'undefined') {
      const targetPath = nextScreen === 'welcome' ? '/welcome' : '/app';
      if (window.location.pathname !== targetPath) {
        window.history.pushState({}, '', targetPath);
      }
    }
  };

  // Sync URL on initial load (/ -> /welcome), show 404 on unknown routes, handle Back/Forward
  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const rawPath = window.location.pathname.toLowerCase().replace(/\/+$/, '') || '/';
    if (rawPath === '/') {
      window.history.replaceState({}, '', '/welcome');
      setScreenState('welcome');
    } else if (rawPath === '/welcome') {
      setScreenState('welcome');
    } else if (rawPath === '/app') {
      setScreenState('dashboard');
    } else {
      setScreenState('not_found');
    }

    const onPopState = () => {
      const next = window.location.pathname.toLowerCase().replace(/\/+$/, '') || '/';
      if (next === '/' || next === '/welcome') setScreenState('welcome');
      else if (next === '/app') setScreenState('dashboard');
      else setScreenState('not_found');
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Sync browser tab title & stop active mic stream when navigating away from dashboard
  useEffect(() => {
    if (screen === 'welcome') document.title = 'Moodio - Welcome';
    else if (screen === 'dashboard') document.title = 'Moodio - App';
    else document.title = 'Moodio - 404 Not Found';

    if (screen !== 'dashboard' && streamClientRef.current) {
      streamClientRef.current.stop();
      streamClientRef.current = null;
      isStartingMicRef.current = false;
      setLiveStatus('idle');
    } else if (screen !== 'dashboard') {
      isStartingMicRef.current = false;
      setLiveStatus('idle');
    }
  }, [screen]);

  // Global button click sound across the entire application
  useEffect(() => {
    const handleGlobalClick = (e) => {
      if (isMuted) return;
      const btn = e.target?.closest?.('button');
      if (!btn || btn.disabled) return;
      if (btn.dataset.skipGlobalSound === 'true') return;
      playButtonSound(soundPreset);
    };
    document.addEventListener('click', handleGlobalClick, true);
    return () => document.removeEventListener('click', handleGlobalClick, true);
  }, [soundPreset, isMuted]);

  // Sync glossy green CSS variables across the entire app
  useEffect(() => {
    const active = GREEN_THEMES.find((g) => g.id === greenThemeId) || GREEN_THEMES[0];
    const root = document.documentElement;
    Object.entries(active.vars).forEach(([key, val]) => {
      root.style.setProperty(key, val);
    });
  }, [greenThemeId]);

  // Sync glossy rim-light style attribute across the entire app
  useEffect(() => {
    document.documentElement.setAttribute('data-rim-style', String(rimStyle));
  }, [rimStyle]);

  // Sync selected UI font (DM Sans) & Locked Number Font #7 (Sora)
  useEffect(() => {
    const preset = FONT_PRESETS.find((f) => f.id === fontPresetId) || FONT_PRESETS[0];
    document.documentElement.style.setProperty('--m-font-ui', preset.family);
    document.documentElement.style.setProperty('--m-font-num', '"Sora", sans-serif');
  }, [fontPresetId]);

  // Sync Welcome-Matched Dark Mode + Locked Light Mode #4 (Cool Slate Mist) CSS variables
  useEffect(() => {
    const pal =
      APP_WELCOME_MATCH_DEMOS.find((p) => p.id === appWelcomeMatchId) ||
      APP_WELCOME_MATCH_DEMOS[0];
    const modeVars = theme === 'dark' ? pal.dark : LOCKED_LIGHT_MODE;
    const root = document.documentElement;
    root.style.setProperty('--p-canvas', modeVars.canvas);
    root.style.setProperty('--p-card', modeVars.card);
    root.style.setProperty('--p-card-bg', modeVars.cardBg || modeVars.card);
    root.style.setProperty('--p-card-shadow', modeVars.cardShadow || 'none');
    root.style.setProperty('--p-inner', modeVars.inner);
    root.style.setProperty('--p-border', modeVars.border);
    root.style.setProperty('--p-text', modeVars.text);
    root.style.setProperty('--p-muted', modeVars.muted);
    root.style.setProperty('--p-accent', modeVars.accent);
    root.style.setProperty('--p-accent-soft', modeVars.accentSoft);
    root.style.setProperty('--p-accent-text', modeVars.accentText);
  }, [appWelcomeMatchId, paletteId, theme]);

  // Sync dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  const toggleTheme = () => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  const toggleLang = () => setLang((prev) => (prev === 'en' ? 'id' : 'en'));
  const toggleMute = () => setIsMuted((prev) => !prev);

  // Dark <-> Light: Locked to #6 Frosted Glass Blur Morph
  const switchThemeWithTransition = () => {
    setSwitchBodyClass('');
    requestAnimationFrame(() => setSwitchBodyClass('sw-blur-body'));
    setTimeout(() => toggleTheme(), 180);
    setTimeout(() => setSwitchBodyClass(''), 560);
  };

  // EN <-> ID: Locked to #7 Subtle Scale Pulse
  const switchLangWithTransition = () => {
    setSwitchBodyClass('');
    requestAnimationFrame(() => setSwitchBodyClass('sw-scale-body'));
    setTimeout(() => toggleLang(), 160);
    setTimeout(() => setSwitchBodyClass(''), 500);
  };

  // Live timer
  useEffect(() => {
    if (liveStatus !== 'recording') return undefined;
    const id = setInterval(() => {
      setElapsedSeconds((s) => s + 1);
    }, 1000);
    return () => clearInterval(id);
  }, [liveStatus]);

  // Push updated detectionMode / slidingWindow to active WebSocket stream when running live model
  useEffect(() => {
    if (liveStatus === 'recording' && engineMode === 'live_model' && streamClientRef.current) {
      const parsedSec = parseFloat(settings.slidingWindow);
      streamClientRef.current.updateConfig({
        detectionMode: settings.detectionMode,
        slidingWindowSec: Number.isFinite(parsedSec) && parsedSec > 0 ? parsedSec : 2.0,
      });
    }
  }, [liveStatus, engineMode, settings.detectionMode, settings.slidingWindow]);

  // Live mock inference stream (runs ONLY when backend/.pth is unavailable — automatic demo fallback)
  useEffect(() => {
    if (liveStatus !== 'recording' || engineMode === 'live_model') return undefined;

    const parsedSec = parseFloat(settings.slidingWindow);
    const windowMs = Number.isFinite(parsedSec) && parsedSec > 0 ? Math.round(parsedSec * 1000) : 2000;

    let tickCount = 0;
    const handleDemoTick = () => {
      tickCount += 1;
      const idx = liveScriptIndexRef.current % LIVE_SIMULATION_SCRIPT.length;
      const item = LIVE_SIMULATION_SCRIPT[idx];

      setCurrentEmotion({
        label: item.emotion,
        confidence: item.confidence,
        probabilities: item.probabilities,
      });

      const shouldLog =
        settings.detectionMode === 'interval' || tickCount === 1 || tickCount % 2 === 0;
      if (!shouldLog) return;

      liveScriptIndexRef.current += 1;
      const timestamp = formatNowTime();
      const entryId = `${Date.now()}-${idx}`;

      setTranscripts((prev) => [
        {
          id: entryId,
          timestamp,
          speaker: item.speaker,
          emotion: item.emotion,
          confidence: item.confidence,
          text: item.text,
        },
        ...prev,
      ]);

      if (item.confidence >= settings.confidenceThreshold) {
        setCounters((prev) => ({
          ...prev,
          [item.emotion]: prev[item.emotion] + 1,
        }));

        setEventLogs((prev) => [
          {
            id: entryId,
            timestamp,
            source: item.speaker,
            emotion: item.emotion,
            confidence: item.confidence,
            transcript: item.text,
          },
          ...prev,
        ]);
      }
    };

    const initialTimeout = setTimeout(handleDemoTick, Math.min(windowMs, 500));
    const intervalId = setInterval(handleDemoTick, windowMs);

    return () => {
      clearTimeout(initialTimeout);
      clearInterval(intervalId);
    };
  }, [liveStatus, engineMode, settings.detectionMode, settings.slidingWindow, settings.confidenceThreshold, settings.csDummyAutoResponse]);

  const resetSession = () => {
    streamClientRef.current?.stop();
    streamClientRef.current = null;
    lastLiveTranscriptRef.current = '';
    setLiveStatus('idle');
    if (batchTimerRef.current) {
      clearInterval(batchTimerRef.current);
      batchTimerRef.current = null;
    }
    if (offlineStatus === 'processing') {
      setOfflineStatus(selectedFile ? 'ready' : 'empty');
    }
    setElapsedSeconds(0);
    liveScriptIndexRef.current = 0;
    setCurrentEmotion({ label: null, confidence: 0, probabilities: INITIAL_PROBS });
    setTranscripts([]);
    setEventLogs([]);
    setCounters(INITIAL_COUNTERS);
    setBatchProgress({
      percent: 0,
      currentSegment: 0,
      totalSegments: OFFLINE_BATCH_SEGMENTS.length,
      etaSeconds: 0,
    });
    const randomCode = String(Math.floor(100 + Math.random() * 899));
    setSessionId(`SES-2026-${randomCode}`);
  };

  const startLiveRecording = async () => {
    if (isStartingMicRef.current) return;
    isStartingMicRef.current = true;

    try {
      setMode('live');
      streamClientRef.current?.stop();
      streamClientRef.current = null;
      lastLiveTranscriptRef.current = '';

      const health = await fetchBackendHealth();
      setBackendHealth(health);

      if (health?.model_loaded) {
        const parsedSec = parseFloat(settings.slidingWindow);
        const slidingSec = Number.isFinite(parsedSec) && parsedSec > 0 ? parsedSec : 2.0;

        const client = new MoodioAudioStreamClient({
          detectionMode: settings.detectionMode,
          slidingWindowSec: slidingSec,
          onPrediction: (pred) => {
            const timestamp = formatNowTime();
            const entryId = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

            setCurrentEmotion({
              label: pred.label,
              confidence: pred.confidence,
              probabilities: pred.probabilities || INITIAL_PROBS,
            });

            // If backend sent an interval-only emotion update during SENTENCE mode, do not log transcript yet
            if (pred.log_transcript === false) {
              return;
            }

            const cleanText = String(pred.transcript || '').trim();
            const isDuplicateText =
              cleanText && cleanText.toLowerCase() === lastLiveTranscriptRef.current.toLowerCase();

            if (cleanText && !isDuplicateText) {
              lastLiveTranscriptRef.current = cleanText;

              setTranscripts((prev) => [
                {
                  id: entryId,
                  timestamp,
                  speaker: 'USER',
                  emotion: pred.label,
                  confidence: pred.confidence,
                  text: cleanText,
                },
                ...prev,
              ]);

              setCounters((prev) => ({
                ...prev,
                [pred.label]: (prev[pred.label] || 0) + 1,
              }));

              setEventLogs((prev) => [
                {
                  id: entryId,
                  timestamp,
                  source: 'USER',
                  emotion: pred.label,
                  confidence: pred.confidence,
                  transcript: cleanText,
                },
                ...prev,
              ]);
            }
          },
          onError: () => {
            // Keep session alive; transient silence/ASR notices are non-fatal
          },
          onClose: () => {
            setLiveStatus('idle');
          },
        });

        try {
          await client.start();
          streamClientRef.current = client;
          setEngineMode('live_model');
          setLiveStatus('recording');
          return;
        } catch (err) {
          client.stop();
          if (err?.code === 'MIC_DENIED' || err?.code === 'MIC_UNAVAILABLE') {
            setActiveModal('mic_error');
            setLiveStatus('idle');
            return;
          }
          // WebSocket dropped — fall back gracefully to demo mode
        }
      }

      setEngineMode('demo_fallback');
      setLiveStatus('recording');
    } finally {
      isStartingMicRef.current = false;
    }
  };

  const stopLiveRecording = () => {
    streamClientRef.current?.stop();
    streamClientRef.current = null;
    setLiveStatus('idle');
  };

  const handleSelectFile = (fileObj) => {
    if (!fileObj) {
      setSelectedFile(null);
      setOfflineStatus('empty');
      return;
    }
    const sizeMb = fileObj.size
      ? `${(fileObj.size / (1024 * 1024)).toFixed(1)} MB`
      : fileObj.sizeLabel || '4.2 MB';
    setSelectedFile({
      name: fileObj.name,
      sizeLabel: sizeMb,
      sampleRate: fileObj.sampleRate || '16kHz',
      channels: fileObj.channels || 'MONO',
    });
    setOfflineStatus('ready');
  };

  const startOfflineBatch = () => {
    if (!selectedFile) return;
    setLiveStatus('idle');
    setTranscripts([]);
    setEventLogs([]);
    setCounters(INITIAL_COUNTERS);
    setOfflineStatus('processing');

    const total = OFFLINE_BATCH_SEGMENTS.length;
    let step = 0;
    setBatchProgress({
      percent: 8,
      currentSegment: 0,
      totalSegments: total,
      etaSeconds: total * 2,
    });

    if (batchTimerRef.current) clearInterval(batchTimerRef.current);

    batchTimerRef.current = setInterval(() => {
      if (step >= total) {
        clearInterval(batchTimerRef.current);
        batchTimerRef.current = null;
        setOfflineStatus('done');
        setBatchProgress({
          percent: 100,
          currentSegment: total,
          totalSegments: total,
          etaSeconds: 0,
        });
        return;
      }

      const seg = OFFLINE_BATCH_SEGMENTS[step];
      step += 1;
      const pct = Math.round((step / total) * 100);

      setBatchProgress({
        percent: pct,
        currentSegment: step,
        totalSegments: total,
        etaSeconds: Math.max(0, (total - step) * 2),
      });

      setCurrentEmotion({
        label: seg.emotion,
        confidence: seg.confidence,
        probabilities: seg.probabilities,
      });

      const segId = `offline-${step}-${Date.now()}`;
      setTranscripts((prev) => [
        {
          id: segId,
          timestamp: seg.time,
          speaker: `SEGMENT ${String(step).padStart(2, '0')}`,
          emotion: seg.emotion,
          confidence: seg.confidence,
          text: seg.text,
        },
        ...prev,
      ]);

      if (seg.confidence >= settings.confidenceThreshold) {
        setCounters((prev) => ({
          ...prev,
          [seg.emotion]: prev[seg.emotion] + 1,
        }));
        setEventLogs((prev) => [
          {
            id: segId,
            timestamp: seg.time,
            source: seg.source,
            emotion: seg.emotion,
            confidence: seg.confidence,
            transcript: seg.text,
          },
          ...prev,
        ]);
      }
    }, 1100);
  };

  const cancelOfflineBatch = () => {
    if (batchTimerRef.current) {
      clearInterval(batchTimerRef.current);
      batchTimerRef.current = null;
    }
    setOfflineStatus(selectedFile ? 'ready' : 'empty');
  };

  const navigateWithTransition = (targetScreen) => {
    // Locked to #15 Cinema Letterbox Bars (slow, 1300ms) for both Welcome <-> App
    setActiveTransition({ variant: 15, key: Date.now() });
    setTimeout(() => {
      setScreen(targetScreen);
    }, 580);
    setTimeout(() => {
      setActiveTransition(null);
    }, 1340);
  };

  const enterDashboard = (targetMode = 'live', clickEvent = null) => {
    setMode(targetMode);
    navigateWithTransition('dashboard', clickEvent);
  };

  const value = useMemo(
    () => ({
      t: translations[lang],
      lang,
      toggleLang,
      switchLangWithTransition,
      theme,
      toggleTheme,
      switchThemeWithTransition,
      switchBodyClass,
      greenThemeId,
      setGreenThemeId,
      paletteId,
      setPaletteId,
      appWelcomeMatchId,
      setAppWelcomeMatchId,
      rimStyle,
      setRimStyle,
      fontPresetId,
      setFontPresetId,
      activeTransition,
      navigateWithTransition,
      screen,
      setScreen,
      mode,
      setMode,
      isMuted,
      toggleMute,
      soundPreset,
      setSoundPreset,
      liveStatus,
      engineMode,
      backendHealth,
      elapsedSeconds,
      startLiveRecording,
      stopLiveRecording,
      offlineStatus,
      selectedFile,
      handleSelectFile,
      batchProgress,
      startOfflineBatch,
      cancelOfflineBatch,
      currentEmotion,
      transcripts,
      eventLogs,
      counters,
      settings,
      setSettings,
      activeModal,
      setActiveModal,
      sessionId,
      resetSession,
      enterDashboard,
    }),
    [
      lang,
      theme,
      switchBodyClass,
      greenThemeId,
      paletteId,
      appWelcomeMatchId,
      rimStyle,
      fontPresetId,
      activeTransition,
      screen,
      mode,
      isMuted,
      soundPreset,
      liveStatus,
      engineMode,
      backendHealth,
      elapsedSeconds,
      offlineStatus,
      selectedFile,
      batchProgress,
      currentEmotion,
      transcripts,
      eventLogs,
      counters,
      settings,
      activeModal,
      sessionId,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
