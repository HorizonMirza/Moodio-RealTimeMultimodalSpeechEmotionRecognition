import React from 'react';
import { useApp } from '../context/AppContext';
import { WelcomeBackground } from '../components/welcome/WelcomeBackgrounds';
import { WelcomeCard } from '../components/welcome/WelcomeCardVariants';

export function WelcomePage() {
  const { enterDashboard } = useApp();

  return (
    <div className="relative min-h-screen w-full overflow-hidden flex items-center justify-center p-6 bg-dark-canvas text-dark-text-primary">
      {/* Fullscreen Sunburst Background (No TopBar, No Footer) */}
      <WelcomeBackground />

      {/* Centered Short Welcome Form — Offset Poster (#5) + Live Waveform Hover (#4) */}
      <main className="relative z-10 w-full flex items-center justify-center">
        <WelcomeCard
          onStart={() => enterDashboard('live')}
          subtitle="REAL-TIME MULTIMODAL SPEECH EMOTION RECOGNITION"
          description="Real-Time Speech Emotion & Transcript Analysis from Live Audio and Call Recordings"
          ctaLabel="START MONITORING"
        />
      </main>
    </div>
  );
}
