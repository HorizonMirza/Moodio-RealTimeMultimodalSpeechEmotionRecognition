import React from 'react';
import { useApp } from './context/AppContext';
import { WelcomePage } from './pages/WelcomePage';
import { InitializationPage } from './pages/InitializationPage';
import { DashboardPage } from './pages/DashboardPage';

export default function App() {
  const { screen } = useApp();

  if (screen === 'welcome') return <WelcomePage />;
  if (screen === 'initializing') return <InitializationPage />;
  return <DashboardPage />;
}
