import React, { useEffect, useState } from 'react';
import { useApp } from '../context/AppContext';
import { MoodioLogo } from '../components/common/MoodioLogo';

export function InitializationPage() {
  const { t, toggleTheme, setScreen } = useApp();
  const [progress, setProgress] = useState(18);

  useEffect(() => {
    const stages = [
      { delay: 350, value: 44 },
      { delay: 800, value: 72 },
      { delay: 1350, value: 100 },
      { delay: 1700, done: true },
    ];

    const timers = stages.map((stage) =>
      setTimeout(() => {
        if (stage.done) {
          setScreen('dashboard');
        } else {
          setProgress(stage.value);
        }
      }, stage.delay)
    );

    return () => timers.forEach(clearTimeout);
  }, [setScreen]);

  const completedModules = progress >= 100 ? 4 : progress >= 72 ? 3 : progress >= 44 ? 2 : 1;

  const steps = [
    {
      label: t.init.stepAcoustic,
      done: progress >= 44,
      active: progress < 44,
      meta: progress >= 44 ? '142ms' : `${progress}%`,
    },
    {
      label: t.init.stepAsr,
      done: progress >= 72,
      active: progress >= 44 && progress < 72,
      meta: progress >= 72 ? '318ms' : progress >= 44 ? `${progress}%` : 'PENDING',
    },
    {
      label: t.init.stepFusion,
      done: progress >= 100,
      active: progress >= 72 && progress < 100,
      meta: progress >= 100 ? '204ms' : progress >= 72 ? `${progress}%` : 'PENDING',
    },
    {
      label: t.init.stepPerm,
      done: progress >= 100,
      active: false,
      meta: progress >= 100 ? 'READY' : 'PENDING',
    },
  ];

  return (
    <div className="min-h-screen flex flex-col justify-between bg-light-canvas dark:bg-dark-canvas text-light-text-primary dark:text-dark-text-primary">
      <header className="w-full px-gutter-xl py-gutter-lg flex items-center justify-between border-b border-light-hairline dark:border-dark-hairline bg-light-surface dark:bg-dark-canvas">
        <div className="flex items-center gap-gutter-sm">
          <MoodioLogo size={24} />
          <span className="font-label text-label-lg text-light-text-primary dark:text-dark-text-primary tracking-widest uppercase">
            MOODIO
          </span>
        </div>

        <div className="flex items-center gap-gutter-md">
          <span className="font-mono text-mono-sm text-light-text-mint dark:text-mint-flat tabular-nums">
            {t.init.bootSeq} • {progress}%
          </span>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle Light/Dark Mode"
            className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded border border-light-hairline dark:border-dark-hairline bg-light-canvas dark:bg-dark-surface text-light-text-primary dark:text-dark-text-primary cursor-pointer"
          >
            <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
              contrast
            </span>
            <span className="font-label text-label-sm uppercase">DARK / LIGHT</span>
          </button>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center p-gutter-xl">
        <article className="bg-light-surface dark:bg-dark-surface border border-light-hairline dark:border-dark-hairline rounded w-full max-w-xl p-section flex flex-col gap-gutter-xl">
          <header className="flex items-center justify-between gap-gutter-md border-b border-light-hairline dark:border-dark-hairline pb-gutter-lg">
            <div className="flex items-center gap-gutter-md">
              <span
                className="material-symbols-outlined text-light-text-mint dark:text-mint-flat text-headline-lg"
                aria-hidden="true"
              >
                memory
              </span>
              <div>
                <h1 className="font-headline text-headline-md text-light-text-primary dark:text-dark-text-primary uppercase tracking-wide">
                  {t.init.title}
                </h1>
                <p className="font-body text-body-sm text-light-text-muted dark:text-dark-text-muted">
                  {t.init.subtitle}
                </p>
              </div>
            </div>
            <span className="font-mono text-mono-lg text-light-text-mint dark:text-dark-text-mint tabular-nums">
              {progress}%
            </span>
          </header>

          <div className="flex flex-col gap-gutter-sm">
            <div className="flex items-center justify-between">
              <span className="font-label text-label-sm text-light-text-muted dark:text-dark-text-muted uppercase">
                {t.init.pipelineProgress}
              </span>
              <span className="font-mono text-mono-sm text-light-text-mint dark:text-mint-flat tabular-nums">
                {completedModules} / 4 {t.init.modulesLabel}
              </span>
            </div>
            <div className="w-full h-3 bg-light-track dark:bg-dark-track rounded-sm overflow-hidden border border-light-hairline dark:border-dark-hairline">
              <div
                className="h-full bg-mint-flat transition-all duration-surface-enter"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>

          <div className="bg-light-canvas dark:bg-dark-canvas border border-light-hairline dark:border-dark-hairline rounded p-gutter-lg flex flex-col gap-gutter-md">
            {steps.map((step) => (
              <div
                key={step.label}
                className={`flex items-center justify-between gap-gutter-md ${
                  step.active
                    ? 'bg-light-elevated dark:bg-dark-elevated border border-light-hairline dark:border-dark-hairline rounded-sm px-gutter-sm py-gutter-xs'
                    : ''
                }`}
              >
                <div className="flex items-center gap-gutter-sm min-w-0">
                  <span
                    className={`font-mono text-mono-sm shrink-0 ${
                      step.done
                        ? 'text-light-text-mint dark:text-mint-flat'
                        : step.active
                        ? 'text-light-text-mint dark:text-dark-text-mint'
                        : 'text-light-text-muted dark:text-dark-text-muted'
                    }`}
                  >
                    {step.done ? '[OK]' : step.active ? '[LOADING]' : '[WAIT]'}
                  </span>
                  <span
                    className={`font-mono text-mono-sm truncate ${
                      step.done
                        ? 'text-light-text-primary dark:text-dark-text-primary'
                        : step.active
                        ? 'text-light-text-mint dark:text-dark-text-mint'
                        : 'text-light-text-muted dark:text-dark-text-muted'
                    }`}
                  >
                    {step.label}
                  </span>
                </div>
                <span
                  className={`font-mono text-mono-sm tabular-nums shrink-0 ${
                    step.active
                      ? 'text-light-text-mint dark:text-mint-flat'
                      : 'text-light-text-muted dark:text-dark-text-muted'
                  }`}
                >
                  {step.meta}
                </span>
              </div>
            ))}
          </div>

          <footer className="flex items-center justify-between pt-gutter-sm border-t border-light-hairline dark:border-dark-hairline">
            <span className="font-body text-body-sm text-light-text-muted dark:text-dark-text-muted">
              {t.init.waitHint}
            </span>
            <span className="font-mono text-mono-sm text-light-text-muted dark:text-dark-text-muted tabular-nums">
              STEP {completedModules}/4
            </span>
          </footer>
        </article>
      </main>

      <footer className="w-full px-gutter-xl py-gutter-md border-t border-light-hairline dark:border-dark-hairline bg-light-surface dark:bg-dark-canvas flex items-center justify-between">
        <span className="font-mono text-mono-sm text-light-text-muted dark:text-dark-text-muted">
          MODEL: MOODIO-FUSION-V2.4 (ID+EN)
        </span>
        <span className="font-mono text-mono-sm text-light-text-muted dark:text-dark-text-muted">
          {progress >= 100 ? t.init.statusReady : t.init.statusCalibrating}
        </span>
      </footer>
    </div>
  );
}
