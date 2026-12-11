import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { translations } from '../i18n/translations';
import { LIVE_SIMULATION_SCRIPT } from '../data/mockSession';
import {
  ACCENT_THEME_VARS,
  DARK_MODE_VARS,
  LIGHT_MODE_VARS,
  NUM_FONT_FAMILY,
  RIM_STYLE,
  UI_FONT_FAMILY,
} from '../data/themeConfig';
import { playButtonSound } from '../utils/soundEngine';
import { MoodioAudioStreamClient, fetchBackendHealth } from '../utils/audioStreamClient';

const AppContext = createContext(null);

const INITIAL_COUNTERS = { Happy: 0, Sad: 0, Angry: 0, Neutral: 0 };
const INITIAL_PROBS = { Happy: 0, Sad: 0, Angry: 0, Neutral: 0 };

function formatNowTime() {
  return new Date().toTimeString().slice(0, 8);
}

function getInitialScreenFromUrl() {
  if (typeof window === 'undefined') return 'welcome';
  const path = window.location.pathname.toLowerCase().replace(/\/+$/, '') || '/';
  if (path === '/' || path === '/welcome') return 'welcome';
  if (path === '/app') return 'dashboard';
  return 'not_found';
}

export function AppProvider({ children }) {
  const [screen, setScreenState] = useState(getInitialScreenFromUrl); // 'welcome' | 'dashboard' | 'not_found'
  const [theme, setTheme] = useState('dark'); // 'dark' | 'light'
  const [lang, setLang] = useState('en'); // 'en' | 'id'
  const [isMuted, setIsMuted] = useState(false);
  const [activeTransition, setActiveTransition] = useState(null);
  const [switchBodyClass, setSwitchBodyClass] = useState('');

  // Live session & backend state
  const [liveStatus, setLiveStatus] = useState('idle'); // 'idle' | 'recording'
  const [engineMode, setEngineMode] = useState('demo_fallback'); // 'live_model' | 'demo_fallback'
  const [backendHealth, setBackendHealth] = useState(null);

  // Telemetry & inference display state (4 emotions: Happy, Sad, Angry, Neutral)
  const [currentEmotion, setCurrentEmotion] = useState({
    label: null,
    confidence: 0,
    probabilities: INITIAL_PROBS,
  });
  const [transcripts, setTranscripts] = useState([]);
  const [eventLogs, setEventLogs] = useState([]);
  const [counters, setCounters] = useState(INITIAL_COUNTERS);

  // Real-time stream configuration
  const [settings, setSettings] = useState({
    detectionMode: 'interval', // 'interval' | 'utterance'
    slidingWindow: '2.0s',
    confidenceThreshold: 0.0,
  });

  // Modals
  const [activeModal, setActiveModal] = useState(null); // null | 'mic_error'

  const liveScriptIndexRef = useRef(0);
  const streamClientRef = useRef(null);
  const lastLiveTranscriptRef = useRef('');
  const isStartingMicRef = useRef(false);

  // Check backend health once on startup & stop stream cleanly on unmount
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

  // Sync browser tab title & stop active mic stream when leaving dashboard
  useEffect(() => {
    if (screen === 'welcome') document.title = 'Moodio - Welcome';
    else if (screen === 'dashboard') document.title = 'Moodio - App';
    else document.title = 'Moodio - 404 Not Found';

    if (screen !== 'dashboard') {
      if (streamClientRef.current) {
        streamClientRef.current.stop();
        streamClientRef.current = null;
      }
      isStartingMicRef.current = false;
      setLiveStatus('idle');
    }
  }, [screen]);

  // Global tactile click sound for UI buttons
  useEffect(() => {
    const handleGlobalClick = (e) => {
      if (isMuted) return;
      const btn = e.target?.closest?.('button');
      if (!btn || btn.disabled) return;
      if (btn.dataset.skipGlobalSound === 'true') return;
      playButtonSound();
    };
    document.addEventListener('click', handleGlobalClick, true);
    return () => document.removeEventListener('click', handleGlobalClick, true);
  }, [isMuted]);

  // Apply locked design tokens & fonts once on mount
  useEffect(() => {
    const root = document.documentElement;
    Object.entries(ACCENT_THEME_VARS).forEach(([key, val]) => {
      root.style.setProperty(key, val);
    });
    root.setAttribute('data-rim-style', RIM_STYLE);
    root.style.setProperty('--m-font-ui', UI_FONT_FAMILY);
    root.style.setProperty('--m-font-num', NUM_FONT_FAMILY);
  }, []);

  // Sync Dark / Light mode CSS variables and <html> class
  useEffect(() => {
    const modeVars = theme === 'dark' ? DARK_MODE_VARS : LIGHT_MODE_VARS;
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

    if (theme === 'dark') root.classList.add('dark');
    else root.classList.remove('dark');
  }, [theme]);

  const toggleTheme = () => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  const toggleLang = () => setLang((prev) => (prev === 'en' ? 'id' : 'en'));
  const toggleMute = () => setIsMuted((prev) => !prev);

  // Dark <-> Light: Frosted Glass Blur Morph
  const switchThemeWithTransition = () => {
    setSwitchBodyClass('');
    requestAnimationFrame(() => setSwitchBodyClass('sw-blur-body'));
    setTimeout(() => toggleTheme(), 180);
    setTimeout(() => setSwitchBodyClass(''), 560);
  };

  // EN <-> ID: Subtle Scale Pulse
  const switchLangWithTransition = () => {
    setSwitchBodyClass('');
    requestAnimationFrame(() => setSwitchBodyClass('sw-scale-body'));
    setTimeout(() => toggleLang(), 160);
    setTimeout(() => setSwitchBodyClass(''), 500);
  };

  // Push updated detectionMode / slidingWindow to active WebSocket stream
  useEffect(() => {
    if (liveStatus === 'recording' && engineMode === 'live_model' && streamClientRef.current) {
      const parsedSec = parseFloat(settings.slidingWindow);
      streamClientRef.current.updateConfig({
        detectionMode: settings.detectionMode,
        slidingWindowSec: Number.isFinite(parsedSec) && parsedSec > 0 ? parsedSec : 2.0,
      });
    }
  }, [liveStatus, engineMode, settings.detectionMode, settings.slidingWindow]);

  // Automatic demo fallback stream (runs ONLY when live backend is unavailable)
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
  }, [liveStatus, engineMode, settings.detectionMode, settings.slidingWindow, settings.confidenceThreshold]);

  const startLiveRecording = async () => {
    if (isStartingMicRef.current) return;
    isStartingMicRef.current = true;

    try {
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

            if (pred.log_transcript === false) return;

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

  const navigateWithTransition = (targetScreen) => {
    setActiveTransition({ variant: 15, key: Date.now() });
    setTimeout(() => setScreen(targetScreen), 580);
    setTimeout(() => setActiveTransition(null), 1340);
  };

  const enterDashboard = () => {
    navigateWithTransition('dashboard');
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
      activeTransition,
      navigateWithTransition,
      screen,
      setScreen,
      isMuted,
      toggleMute,
      liveStatus,
      engineMode,
      backendHealth,
      startLiveRecording,
      stopLiveRecording,
      currentEmotion,
      transcripts,
      eventLogs,
      counters,
      settings,
      setSettings,
      activeModal,
      setActiveModal,
      enterDashboard,
    }),
    [
      lang,
      theme,
      switchBodyClass,
      activeTransition,
      screen,
      isMuted,
      liveStatus,
      engineMode,
      backendHealth,
      currentEmotion,
      transcripts,
      eventLogs,
      counters,
      settings,
      activeModal,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
