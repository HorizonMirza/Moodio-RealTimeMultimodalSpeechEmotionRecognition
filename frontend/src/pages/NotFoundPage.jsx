import React from 'react';
import { useApp } from '../context/AppContext';
import { WelcomeBackground } from '../components/welcome/WelcomeBackground';
import { MoodioLogo } from '../components/common/MoodioLogo';

export function NotFoundPage() {
  const { t, theme, navigateWithTransition } = useApp();
  const isDark = theme === 'dark';
  const currentPath = typeof window !== 'undefined' ? window.location.pathname : '/404';

  return (
    <div className="relative min-h-screen w-full overflow-x-hidden overflow-y-auto flex items-center justify-center p-6">
      <WelcomeBackground />

      <main className="relative z-10 w-full max-w-lg flex items-center justify-center">
        <div className="relative w-full">
          {/* Offset layer behind the card */}
          <div
            className="pointer-events-none absolute inset-0 translate-x-2 translate-y-2 rounded-lg border"
            style={
              isDark
                ? {
                    backgroundColor: '#030E0A',
                    borderColor: 'rgba(0, 229, 153, 0.35)',
                  }
                : {
                    backgroundColor: '#E5F3EC',
                    borderColor: 'rgba(5, 150, 105, 0.35)',
                  }
            }
            aria-hidden="true"
          />

          {/* Card */}
          <div
            className="relative rounded-lg border p-9 flex flex-col items-center text-center gap-4"
            style={
              isDark
                ? {
                    background:
                      'linear-gradient(180deg, rgba(0, 229, 153, 0.16) 0%, #051610 24%, #020A07 100%)',
                    borderColor: 'rgba(0, 229, 153, 0.48)',
                    boxShadow:
                      'inset 0 1.5px 0 rgba(195, 255, 232, 0.72), inset 0 16px 28px -14px rgba(0, 229, 153, 0.45), 0 20px 44px -14px rgba(0, 0, 0, 0.92)',
                    color: '#FFFFFF',
                  }
                : {
                    background:
                      'linear-gradient(180deg, rgba(5, 150, 105, 0.10) 0%, #FFFFFF 28%, #F6FBF8 100%)',
                    borderColor: 'rgba(5, 150, 105, 0.45)',
                    boxShadow:
                      'inset 0 1.5px 0 rgba(255, 255, 255, 0.9), 0 16px 36px -12px rgba(5, 150, 105, 0.18)',
                    color: '#0D1B15',
                  }
            }
          >
            <div className="inline-flex items-center gap-2">
              <MoodioLogo size={22} />
              <span
                className="font-display text-[15px] font-bold tracking-[0.2em] uppercase"
                style={{ color: isDark ? '#FFFFFF' : '#0D1B15' }}
              >
                MOODIO
              </span>
            </div>

            <div
              className="font-mono text-[64px] font-bold leading-none tracking-tight"
              style={{ color: isDark ? '#00E599' : '#059669' }}
            >
              404
            </div>

            <span
              className="font-label text-[13px] font-semibold uppercase tracking-[0.18em]"
              style={{ color: isDark ? '#FFFFFF' : '#0D1B15' }}
            >
              {t.notFound.title}
            </span>

            <p
              className="font-body text-body-sm max-w-sm"
              style={{ color: isDark ? '#9BAFA7' : '#4C645A' }}
            >
              {t.notFound.descPrefix}{' '}
              <code className="font-mono px-1.5 py-0.5 rounded bg-black/10 dark:bg-white/10">{currentPath}</code>{' '}
              {t.notFound.descSuffix}
            </p>

            <div className="pt-2 flex flex-wrap items-center justify-center gap-2.5 w-full">
              <button
                type="button"
                onClick={() => navigateWithTransition('welcome')}
                className="glossy-emerald-btn px-6 py-2.5 rounded-md font-label text-label-md font-bold uppercase tracking-widest text-black cursor-pointer transition-all"
              >
                {t.notFound.backWelcome}
              </button>
              <button
                type="button"
                onClick={() => navigateWithTransition('dashboard')}
                className="px-5 py-2.5 rounded-md border font-label text-label-md font-semibold uppercase tracking-widest cursor-pointer transition-colors"
                style={
                  isDark
                    ? {
                        borderColor: 'rgba(0, 229, 153, 0.45)',
                        color: '#E6F7F0',
                        backgroundColor: 'rgba(0, 229, 153, 0.08)',
                      }
                    : {
                        borderColor: 'rgba(5, 150, 105, 0.45)',
                        color: '#0D1B15',
                        backgroundColor: 'rgba(5, 150, 105, 0.08)',
                      }
                }
              >
                {t.notFound.openApp}
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
