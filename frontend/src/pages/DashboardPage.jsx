import React from 'react';
import { useApp } from '../context/AppContext';
import { TopBar } from '../components/layout/TopBar';
import { LiveStreamPanel } from '../components/left-panel/LiveStreamPanel';
import { EmotionReadoutCard } from '../components/center-panel/EmotionReadoutCard';
import { LiveWaveformCard } from '../components/center-panel/LiveWaveformCard';
import { LiveTranscriptCard } from '../components/center-panel/LiveTranscriptCard';
import { EmotionCountersCard } from '../components/right-panel/EmotionCountersCard';
import { EventLogTableCard } from '../components/right-panel/EventLogTableCard';
import { SessionSummaryModal } from '../components/modals/SessionSummaryModal';
import { MicPermissionModal } from '../components/modals/MicPermissionModal';

/**
 * Final Dashboard Layout: #5 Borderless Hairline Grid (Swiss Editorial — Live Stream Focused)
 */
export function DashboardPage() {
  const { activeModal } = useApp();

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
            <LiveStreamPanel />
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

      {activeModal === 'summary' && <SessionSummaryModal />}
      {activeModal === 'mic_error' && <MicPermissionModal />}
    </div>
  );
}
