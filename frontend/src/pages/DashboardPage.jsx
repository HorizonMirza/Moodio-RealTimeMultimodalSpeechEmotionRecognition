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

/**
 * Final Dashboard Layout: #5 Borderless Hairline Grid (Swiss Editorial — Zero Excessive Glow)
 */
export function DashboardPage() {
  const { t, mode, activeModal, setActiveModal } = useApp();

  return (
    <div
      data-dash-theme="5"
      className="relative min-h-screen flex flex-col bg-light-canvas dark:bg-dark-canvas text-light-text-primary dark:text-dark-text-primary overflow-x-hidden transition-colors duration-200"
    >
      <div className="relative z-10 flex-1 flex flex-col">
        <TopBar />

        {/* Swiss Borderless Hairline 3-Column Grid */}
        <main className="flex-1 mt-3 border-t border-light-hairline dark:border-[#19201E] grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-light-hairline dark:divide-[#19201E]">
          {/* Left Column */}
          <section className="lg:col-span-3 p-4 flex flex-col gap-4">
            <ModeTabs />
            {mode === 'live' ? <LiveStreamPanel /> : <OfflineUploadPanel />}

            {/* System & Model Settings in Left Sidebar */}
            <button
              type="button"
              onClick={() => setActiveModal('settings')}
              className="w-full inline-flex items-center justify-between px-gutter-md py-gutter-sm border border-light-hairline dark:border-[#19201E] bg-light-surface dark:bg-transparent text-light-text-primary dark:text-dark-text-primary hover:border-mint-flat cursor-pointer transition-colors duration-state-change"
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

          {/* Center Column */}
          <section className="lg:col-span-5 p-4 flex flex-col gap-4">
            <EmotionReadoutCard />
            <LiveWaveformCard />
            <LiveTranscriptCard />
          </section>

          {/* Right Column */}
          <section className="lg:col-span-4 p-4 flex flex-col gap-4">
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
