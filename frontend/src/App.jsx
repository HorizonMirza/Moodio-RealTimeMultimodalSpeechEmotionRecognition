import React from 'react';
import { useApp } from './context/AppContext';
import { WelcomePage } from './pages/WelcomePage';
import { DashboardPage } from './pages/DashboardPage';
import { TransitionOverlay } from './components/common/TransitionOverlay';

export default function App() {
  const { screen } = useApp();

  return (
    <>
      {screen === 'welcome' ? <WelcomePage /> : <DashboardPage />}
      <TransitionOverlay />
    </>
  );
}
