import React from 'react';
import { useApp } from './context/AppContext';
import { WelcomePage } from './pages/WelcomePage';
import { DashboardPage } from './pages/DashboardPage';
import { TransitionOverlay } from './components/common/TransitionOverlay';
import { ThemeLangOverlay } from './components/common/ThemeLangOverlay';

export default function App() {
  const { screen, switchBodyClass } = useApp();

  return (
    <>
      <div className={switchBodyClass}>
        {screen === 'welcome' ? <WelcomePage /> : <DashboardPage />}
      </div>
      <TransitionOverlay />
      <ThemeLangOverlay />
    </>
  );
}
