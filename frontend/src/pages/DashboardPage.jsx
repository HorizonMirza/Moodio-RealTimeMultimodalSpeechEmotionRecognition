import React, { useEffect, useRef } from 'react';
import { useApp } from '../context/AppContext';
import { TopBar } from '../components/layout/TopBar';
import { UnifiedDashboardLayout } from '../components/dashboard/UnifiedDashboardDemos';
import { MicPermissionModal } from '../components/modals/MicPermissionModal';

/**
 * Final Dashboard Layout (#10 Cinema Video 4-Col + Unified Right 8-Col):
 * - Fixed 100vh, Soft Welcome Match (#2), Zero Divider Lines
 * - Pixel-perfect top-row height sync with USER slot
 * - Unified LIVE TRANSCRIPT + EXPORT EXCEL (.xlsx)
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
        <UnifiedDashboardLayout />
      </div>

      {activeModal === 'mic_error' && <MicPermissionModal />}
    </div>
  );
}
