import React, { useEffect, useRef } from 'react';
import { useApp } from '../context/AppContext';
import { TopBar } from '../components/layout/TopBar';
import { LiveStreamPanel } from '../components/left-panel/LiveStreamPanel';
import { CenterPanelDemo } from '../components/center-panel/CenterPanelDemo';
import { RightPanelDemo } from '../components/right-panel/RightPanelDemo';
import { MicPermissionModal } from '../components/modals/MicPermissionModal';

/**
 * Final Dashboard Layout:
 * - Fixed 100vh, Soft Welcome Match (#2), Zero Divider Lines
 * - Pixel-perfect top-row height sync: CURRENT EMOTION & EMOTION LABEL COUNTERS match USER slot height
 * - Split Header Monitor style locked across Left Sidebar & Center Column
 */
export function DashboardPage() {
  const { activeModal } = useApp();
  const rootRef = useRef(null);

  // Sync CURRENT EMOTION & EMOTION LABEL COUNTERS exact height with USER slot
  useEffect(() => {
    const rootEl = rootRef.current;
    if (!rootEl) return undefined;
    const webcamEl = rootEl.querySelector('[data-video-slot="user-webcam"]');
    if (!webcamEl) return undefined;

    const updateHeight = () => {
      const h = Math.round(webcamEl.getBoundingClientRect().height);
      if (h > 120) {
        rootEl.style.setProperty('--top-row-h', `${h}px`);
      }
    };

    updateHeight();
    const ro = new ResizeObserver(updateHeight);
    ro.observe(webcamEl);
    window.addEventListener('resize', updateHeight);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', updateHeight);
    };
  }, []);

  return (
    <div
      ref={rootRef}
      data-dash-theme="5"
      data-palette-root="true"
      data-welcome-match="true"
      className="relative h-screen max-h-screen overflow-hidden flex flex-col bg-light-canvas dark:bg-dark-canvas text-light-text-primary dark:text-dark-text-primary transition-colors duration-200"
    >
      <div className="relative z-10 flex-1 min-h-0 flex flex-col overflow-hidden">
        <TopBar />

        {/* Clean 3-Column Fixed Grid (No border-t or divide-x lines between cards) */}
        <main className="flex-1 min-h-0 p-3 grid grid-cols-1 lg:grid-cols-12 gap-3 overflow-hidden">
          {/* Left Column (Split Header USER & CUSTOMER SERVICE + Fixed AUDIO CONFIGURATION + START MIC) */}
          <section className="lg:col-span-3 flex flex-col gap-3 min-h-0 overflow-hidden">
            <LiveStreamPanel />
          </section>

          {/* Center Column (#10 Split Header Monitor + 4-Emotion Color Bars + Newest-First Live Transcript) */}
          <section className="lg:col-span-5 flex flex-col gap-3 min-h-0 overflow-hidden">
            <CenterPanelDemo />
          </section>

          {/* Right Column (4-Emotion Color-Coded Counters & Event Log Table) */}
          <section className="lg:col-span-4 flex flex-col gap-3 min-h-0 overflow-hidden">
            <RightPanelDemo />
          </section>
        </main>
      </div>

      {activeModal === 'mic_error' && <MicPermissionModal />}
    </div>
  );
}
