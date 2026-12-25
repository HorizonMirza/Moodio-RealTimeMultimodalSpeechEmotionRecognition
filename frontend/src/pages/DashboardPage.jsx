import React, { useEffect, useRef } from 'react';
import { useApp } from '../context/AppContext';
import { TopBar } from '../components/layout/TopBar';
import { UnifiedDashboardLayout } from '../components/dashboard/DashboardLayout';
import { MicPermissionModal } from '../components/modals/MicPermissionModal';

/** Dashboard page. On desktop, the top row follows the height of the user camera slot. */
export function DashboardPage() {
  const { activeModal } = useApp();
  const rootRef = useRef(null);

  // Desktop only: mobile rows keep their automatic height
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
      data-palette-root="true"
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
