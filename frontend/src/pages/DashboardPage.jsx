import React from 'react';
import { useApp } from '../context/AppContext';
import { TopBar } from '../components/layout/TopBar';
import { LiveStreamPanel } from '../components/left-panel/LiveStreamPanel';
import { CenterPanelDemo } from '../components/center-panel/CenterPanelDemo';
import { RightPanelDemo } from '../components/right-panel/RightPanelDemo';
import { MicPermissionModal } from '../components/modals/MicPermissionModal';

/**
 * Final Dashboard Layout: Fixed 100vh, Soft Welcome Match (#2), Zero Divider Lines, Left Sidebar #10
 */
export function DashboardPage() {
  const { activeModal } = useApp();

  return (
    <div
      data-dash-theme="5"
      data-palette-root="true"
      data-welcome-match="true"
      className="relative h-screen max-h-screen overflow-hidden flex flex-col bg-light-canvas dark:bg-dark-canvas text-light-text-primary dark:text-dark-text-primary transition-colors duration-200"
    >
      <div className="relative z-10 flex-1 min-h-0 flex flex-col overflow-hidden">
        <TopBar />

        {/* Clean 3-Column Fixed Grid (No border-t or divide-x lines between cards) */}
        <main className="flex-1 min-h-0 p-3 grid grid-cols-1 lg:grid-cols-12 gap-3 overflow-hidden">
          {/* Left Column (#10 Precision Rounded-XL + Left Accent Stripe) */}
          <section className="lg:col-span-3 flex flex-col gap-3 min-h-0 overflow-hidden">
            <LiveStreamPanel />
          </section>

          {/* Center Column (#8 Borderless Inner Flow) */}
          <section className="lg:col-span-5 flex flex-col gap-3 min-h-0 overflow-hidden">
            <CenterPanelDemo />
          </section>

          {/* Right Column (#1 TopBar-Matched Borderless Cards) */}
          <section className="lg:col-span-4 flex flex-col gap-3 min-h-0 overflow-hidden">
            <RightPanelDemo />
          </section>
        </main>
      </div>

      {activeModal === 'mic_error' && <MicPermissionModal />}
    </div>
  );
}
