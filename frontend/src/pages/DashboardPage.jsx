import React from 'react';
import { useApp } from '../context/AppContext';
import { TopBar } from '../components/layout/TopBar';
import { ModeTabs } from '../components/left-panel/ModeTabs';
import { LiveStreamPanel } from '../components/left-panel/LiveStreamPanel';
import { OfflineUploadPanel } from '../components/left-panel/OfflineUploadPanel';
import { EmotionReadoutCard } from '../components/center-panel/EmotionReadoutCard';
import { LiveWaveformCard } from '../components/center-panel/LiveWaveformCard';
import { LiveTranscriptCard } from '../components/center-panel/LiveTranscriptCard';
import { EmotionCountersCard } from '../components/right-panel/EmotionCountersCard';
import { EventLogTableCard } from '../components/right-panel/EventLogTableCard';
import { SettingsModal } from '../components/modals/SettingsModal';
import { SessionSummaryModal } from '../components/modals/SessionSummaryModal';
import { MicPermissionModal } from '../components/modals/MicPermissionModal';

export function DashboardPage() {
  const { mode, activeModal } = useApp();

  return (
    <div className="min-h-screen flex flex-col bg-light-canvas dark:bg-dark-canvas text-light-text-primary dark:text-dark-text-primary">
      <TopBar />

      {/* 3-Column Main Dashboard */}
      <main className="flex-1 p-page-margin grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-stretch">
        {/* Left Column (~25%) */}
        <section className="lg:col-span-3 flex flex-col gap-gutter-md">
          <ModeTabs />
          {mode === 'live' ? <LiveStreamPanel /> : <OfflineUploadPanel />}
        </section>

        {/* Center Column (~42%) */}
        <section className="lg:col-span-5 flex flex-col gap-gutter-md">
          <EmotionReadoutCard />
          <LiveWaveformCard />
          <LiveTranscriptCard />
        </section>

        {/* Right Column (~33%) */}
        <section className="lg:col-span-4 flex flex-col gap-gutter-md">
          <EmotionCountersCard />
          <EventLogTableCard />
        </section>
      </main>

      {activeModal === 'settings' && <SettingsModal />}
      {activeModal === 'summary' && <SessionSummaryModal />}
      {activeModal === 'mic_error' && <MicPermissionModal />}
    </div>
  );
}
