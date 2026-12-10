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
  const { t, mode, activeModal, setActiveModal } = useApp();

  return (
    <div className="relative min-h-screen flex flex-col bg-light-canvas dark:bg-dark-canvas text-light-text-primary dark:text-dark-text-primary overflow-x-hidden transition-colors duration-200">
      {/* Subtle glossy ambient emerald glow in dark mode */}
      <div className="pointer-events-none fixed inset-0 hidden dark:block overflow-hidden" aria-hidden="true">
        <div
          className="absolute -left-32 top-20 w-96 h-96 rounded-full blur-3xl opacity-35"
          style={{ background: 'radial-gradient(circle, var(--m-glow-strong) 0%, transparent 70%)' }}
        />
        <div
          className="absolute -right-32 bottom-16 w-96 h-96 rounded-full blur-3xl opacity-35"
          style={{ background: 'radial-gradient(circle, var(--m-glow-strong) 0%, transparent 70%)' }}
        />
      </div>

      <div className="relative z-10 flex-1 flex flex-col">
        <TopBar />

        {/* 3-Column Main Dashboard */}
        <main className="flex-1 p-page-margin grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-stretch">
          {/* Left Column (~25%) */}
          <section className="lg:col-span-3 flex flex-col gap-gutter-md">
            <ModeTabs />
            {mode === 'live' ? <LiveStreamPanel /> : <OfflineUploadPanel />}

            {/* System & Model Settings in Left Sidebar */}
            <button
              type="button"
              onClick={() => setActiveModal('settings')}
              className="w-full inline-flex items-center justify-between px-gutter-md py-gutter-sm rounded border border-light-hairline dark:border-dark-hairline bg-light-surface dark:bg-dark-surface text-light-text-primary dark:text-dark-text-primary hover:border-mint-flat cursor-pointer transition-colors duration-state-change"
            >
              <span className="inline-flex items-center gap-gutter-sm">
                <span
                  className="material-symbols-outlined text-title-sm text-light-text-mint dark:text-mint-flat"
                  aria-hidden="true"
                >
                  settings
                </span>
                <span className="font-label text-label-sm uppercase tracking-wider">
                  {t.settings.title}
                </span>
              </span>
              <span className="material-symbols-outlined text-title-sm text-dark-text-muted" aria-hidden="true">
                chevron_right
              </span>
            </button>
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
      </div>

      {activeModal === 'settings' && <SettingsModal />}
      {activeModal === 'summary' && <SessionSummaryModal />}
      {activeModal === 'mic_error' && <MicPermissionModal />}
    </div>
  );
}
