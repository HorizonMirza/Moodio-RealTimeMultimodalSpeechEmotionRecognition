import React from 'react';
import { useApp } from '../context/AppContext';
import { TopBar } from '../components/layout/TopBar';
import { LiveStreamPanel } from '../components/left-panel/LiveStreamPanel';
import { EmotionReadoutCard } from '../components/center-panel/EmotionReadoutCard';
import { LiveWaveformCard } from '../components/center-panel/LiveWaveformCard';
import { LiveTranscriptCard } from '../components/center-panel/LiveTranscriptCard';
import { EmotionCountersCard } from '../components/right-panel/EmotionCountersCard';
import { EventLogTableCard } from '../components/right-panel/EventLogTableCard';
import { MicPermissionModal } from '../components/modals/MicPermissionModal';

/**
 * Final Dashboard Layout: #5 Borderless Hairline Grid — Fixed 100vh (Zero Page Scroll)
 */
export function DashboardPage() {
  const { activeModal } = useApp();

  return (
    <div
      data-dash-theme="5"
      className="relative h-screen max-h-screen overflow-hidden flex flex-col bg-light-canvas dark:bg-dark-canvas text-light-text-primary dark:text-dark-text-primary transition-colors duration-200"
    >
      <div className="relative z-10 flex-1 min-h-0 flex flex-col overflow-hidden">
        <TopBar />

        {/* Swiss Borderless Hairline 3-Column Fixed Grid */}
        <main className="flex-1 min-h-0 mt-2.5 border-t border-light-hairline dark:border-[#19201E] grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-light-hairline dark:divide-[#19201E] overflow-hidden">
          {/* Left Column */}
          <section className="lg:col-span-3 p-3 flex flex-col gap-2.5 min-h-0 overflow-hidden">
            <LiveStreamPanel />
          </section>

          {/* Center Column */}
          <section className="lg:col-span-5 p-3 flex flex-col gap-2.5 min-h-0 overflow-hidden">
            <EmotionReadoutCard />
            <LiveWaveformCard />
            <LiveTranscriptCard />
          </section>

          {/* Right Column */}
          <section className="lg:col-span-4 p-3 flex flex-col gap-2.5 min-h-0 overflow-hidden">
            <EmotionCountersCard />
            <EventLogTableCard />
          </section>
        </main>
      </div>

      {activeModal === 'mic_error' && <MicPermissionModal />}
    </div>
  );
}
