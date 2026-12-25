import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { translations } from '../i18n/translations';
import {
  ACCENT_THEME_VARS,
  DARK_MODE_VARS,
  LIGHT_MODE_VARS,
  NUM_FONT_FAMILY,
  RIM_STYLE,
  UI_FONT_FAMILY,
} from '../data/themeConfig';
import { playButtonSound } from '../utils/soundEngine';
import { MoodioAudioStreamClient } from '../utils/audioStreamClient';
import { countEmotions, upsertEntry } from '../utils/liveEntries';

const AppContext = createContext(null);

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
  const [liveStatus, setLiveStatus] = useState('idle'); // 'idle' | 'connecting' | 'recording'
  const [liveConnectionError, setLiveConnectionError] = useState(false);

  // Telemetry & inference display state (4 emotions: Happy, Sad, Angry, Neutral)
  const [currentEmotion, setCurrentEmotion] = useState({
    label: null,
    confidence: 0,
    probabilities: INITIAL_PROBS,
  });
  const [transcripts, setTranscripts] = useState([]);
  const [eventLogs, setEventLogs] = useState([]);
  const counters = useMemo(() => countEmotions(eventLogs), [eventLogs]);

  // Real-time stream configuration
  const [settings, setSettings] = useState({
    detectionMode: 'interval', // 'interval' | 'utterance'
    slidingWindow: '2.0s',
  });

  // Modals
  const [activeModal, setActiveModal] = useState(null); // null | 'mic_error'

  const streamClientRef = useRef(null);
  const lastLiveEntryRef = useRef({ id: null, text: '' });
  const recordingCountRef = useRef(0);

  useEffect(() => () => {
    const client = streamClientRef.current;
    streamClientRef.current = null;
    client?.stop();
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

  useEffect(() => {
    const client = streamClientRef.current;
    if (liveStatus !== 'recording' || !client) return;
    client.updateConfig({
      detectionMode: settings.detectionMode,
      slidingWindowSec: parseFloat(settings.slidingWindow) || 2.0,
      language: lang,
    });
  }, [liveStatus, settings.detectionMode, settings.slidingWindow, lang]);

  const startLiveRecording = async () => {
    if (streamClientRef.current) return;
    lastLiveEntryRef.current = { id: null, text: '' };
    recordingCountRef.current += 1;
    const recording = recordingCountRef.current;
    let entryCount = 0;
    setLiveConnectionError(false);
    setLiveStatus('connecting');

    const client = new MoodioAudioStreamClient({
      detectionMode: settings.detectionMode,
      slidingWindowSec: parseFloat(settings.slidingWindow) || 2.0,
      language: lang,
      onPrediction: (pred) => {
        if (streamClientRef.current !== client) return;
        const timestamp = formatNowTime();

        setCurrentEmotion({
          label: pred.label,
          confidence: pred.confidence,
          probabilities: pred.probabilities || INITIAL_PROBS,
        });

        if (pred.log_transcript === false) return;

        const cleanText = String(pred.transcript || '').trim();
        const lastEntry = lastLiveEntryRef.current;
        // Results for the same speech share a segment ID and update one entry.
        // Backends without segment IDs keep adding an entry per result.
        entryCount += 1;
        const entryId =
          pred.segment_id === undefined
            ? `${recording}-r${entryCount}`
            : `${recording}-s${pred.segment_id}`;
        const isUpdate = entryId === lastEntry.id;
        const isDuplicateText = cleanText.toLowerCase() === lastEntry.text.toLowerCase();

        if (cleanText && (isUpdate || !isDuplicateText)) {
          lastLiveEntryRef.current = { id: entryId, text: cleanText };

          setTranscripts((prev) =>
            upsertEntry(prev, {
              id: entryId,
              timestamp,
              speaker: 'USER',
              emotion: pred.label,
              confidence: pred.confidence,
              text: cleanText,
            })
          );

          setEventLogs((prev) =>
            upsertEntry(prev, {
              id: entryId,
              timestamp,
              source: 'USER',
              emotion: pred.label,
              confidence: pred.confidence,
              transcript: cleanText,
            })
          );
        }
      },
      onClose: () => {
        if (streamClientRef.current !== client) return;
        client.stop();
        streamClientRef.current = null;
        setLiveStatus('idle');
        setLiveConnectionError(true);
      },
    });
    streamClientRef.current = client;

    try {
      await client.start();
      if (streamClientRef.current === client) setLiveStatus('recording');
    } catch (error) {
      client.stop();
      if (streamClientRef.current !== client) return;
      streamClientRef.current = null;
      setLiveStatus('idle');
      if (error?.code === 'MIC_DENIED' || error?.code === 'MIC_UNAVAILABLE') {
        setActiveModal('mic_error');
      } else {
        setLiveConnectionError(true);
      }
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
      liveConnectionError,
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
      liveConnectionError,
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
