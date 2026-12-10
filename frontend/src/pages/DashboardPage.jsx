import React, { useEffect, useRef } from 'react';
import { useApp } from '../context/AppContext';
import { TopBar } from '../components/layout/TopBar';
import { UnifiedDashboardLayout } from '../components/dashboard/UnifiedDashboardDemos';
import { MicPermissionModal } from '../components/modals/MicPermissionModal';

/**
 * Final Responsive Dashboard Layout (#10 Cinema Video 4-Col + Unified Right 8-Col):
 * - Desktop (lg+): Fixed 100vh, pixel-perfect synced top-row height with USER slot
 * - Mobile (< lg): Smooth vertical scroll, cameras hidden cleanly, full touch-friendly controls
 */
export function DashboardPage() {
  const { activeModal } = useApp();
  const rootRef = useRef(null);

  // Sync top-row height with USER slot on desktop only; auto height on mobile
  useEffect(() => {
    const rootEl = rootRef.current;
    if (!rootEl) return undefined;
    const webcamEl = rootEl.querySelector('[data-video-slot="user-webcam"]');

    const updateHeight = () => {
      if (window.innerWidth < 1024 || !webcamEl) {
        rootEl.style.removeProperty('--top-row-h');
        return;
      }
      const h = Math.round(webcamEl.getBoundingClientRect().height);
      if (h > 120) {
        rootEl.style.setProperty('--top-row-h', `${h}px`);
      }
    };

    updateHeight();
    const ro = webcamEl ? new ResizeObserver(updateHeight) : null;
    if (ro && webcamEl) ro.observe(webcamEl);
    window.addEventListener('resize', updateHeight);
    return () => {
      if (ro) ro.disconnect();
      window.removeEventListener('resize', updateHeight);
    };
  }, []);

  return (
    <div
      ref={rootRef}
      data-dash-theme="5"
      data-palette-root="true"
      data-welcome-match="true"
      className="relative min-h-screen lg:h-screen lg:max-h-screen lg:overflow-hidden flex flex-col bg-light-canvas dark:bg-dark-canvas text-light-text-primary dark:text-dark-text-primary transition-colors duration-200"
    >
      <div className="relative z-10 flex-1 min-h-0 flex flex-col lg:overflow-hidden">
        <TopBar />
        <UnifiedDashboardLayout />
      </div>

      {activeModal === 'mic_error' && <MicPermissionModal />}
    </div>
  );
}
