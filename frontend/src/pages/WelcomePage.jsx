import React from 'react';
import { useApp } from '../context/AppContext';
import { WelcomeBackground } from '../components/welcome/WelcomeBackgrounds';
import { WelcomeCard } from '../components/welcome/WelcomeCardVariants';

export function WelcomePage() {
  const { enterDashboard } = useApp();

  return (
    <div className="relative min-h-screen w-full overflow-hidden flex items-center justify-center p-6 bg-dark-canvas text-dark-text-primary">
      <WelcomeBackground />

      <main className="relative z-10 w-full flex items-center justify-center">
        <WelcomeCard onStart={() => enterDashboard('live')} />
      </main>
    </div>
  );
}
