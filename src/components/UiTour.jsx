import React, { useEffect, useState, useCallback } from 'react';
import { ArrowDown } from 'lucide-react';

const STEP_TAB_MAP = {
  1: 'timer',
  2: 'history',
  3: 'settings',
};

export const UiTour = ({ step, onNext, onFinish }) => {
  const [arrowLeft, setArrowLeft] = useState(null);

  const measureTarget = useCallback(() => {
    if (!step) {
      setArrowLeft(null);
      return;
    }
    const tabKey = STEP_TAB_MAP[step];
    const el = tabKey ? document.querySelector(`[data-tour-tab="${tabKey}"]`) : null;
    if (!el) {
      setArrowLeft(null);
      return;
    }
    const rect = el.getBoundingClientRect();
    setArrowLeft(rect.left + rect.width / 2);
  }, [step]);

  useEffect(() => {
    if (!step) {
      setArrowLeft(null);
      return;
    }

    const rafId = requestAnimationFrame(measureTarget);
    const timeoutId = setTimeout(measureTarget, 60);
    window.addEventListener('resize', measureTarget);
    window.addEventListener('orientationchange', measureTarget);

    let resizeObserver;
    const tabKey = STEP_TAB_MAP[step];
    const targetEl = tabKey ? document.querySelector(`[data-tour-tab="${tabKey}"]`) : null;
    if (typeof ResizeObserver !== 'undefined' && targetEl) {
      resizeObserver = new ResizeObserver(measureTarget);
      resizeObserver.observe(targetEl);
      if (targetEl.parentElement) {
        resizeObserver.observe(targetEl.parentElement);
      }
    }

    return () => {
      cancelAnimationFrame(rafId);
      clearTimeout(timeoutId);
      window.removeEventListener('resize', measureTarget);
      window.removeEventListener('orientationchange', measureTarget);
      if (resizeObserver) resizeObserver.disconnect();
    };
  }, [step, measureTarget]);

  if (!step) return null;

  const tourData = {
    1: {
      title: 'Active Timer',
      desc: "This is where you'll spend your time during a delivery.",
      btn: 'Next',
    },
    2: {
      title: 'Birth History',
      desc: 'Review all your past records and timestamps here.',
      btn: 'Next',
    },
    3: {
      title: 'Access Settings Again',
      desc: 'You can always adjust your audio and visual preferences right here.',
      btn: 'Start Using App',
    },
  };

  const currentData = tourData[step];
  if (!currentData) return null;

  return (
    <div className="fixed inset-0 z-[100] bg-slate-900/60 backdrop-blur-sm flex flex-col justify-end p-4 sm:p-6 pb-44 sm:pb-52 transition-opacity duration-300">
      <div className="w-full max-w-xl mx-auto bg-white dark:bg-slate-900 p-6 rounded-[2rem] shadow-2xl animate-in slide-in-from-bottom-4">
        <h3 className="text-xl font-black mb-2 tracking-tight text-slate-900 dark:text-white">
          {currentData.title}
        </h3>
        <p className="text-slate-500 dark:text-slate-400 text-sm font-medium mb-6 leading-relaxed">
          {currentData.desc}
        </p>
        <button
          onClick={step === 3 ? onFinish : onNext}
          className="w-full py-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-black text-lg transition-all active:scale-95 shadow-lg shadow-indigo-500/20"
        >
          {currentData.btn}
        </button>
      </div>

      {arrowLeft !== null && (
        <div
          style={{ left: `${arrowLeft}px`, transform: 'translateX(-50%)' }}
          className="fixed bottom-[100px] sm:bottom-[108px] text-white pointer-events-none drop-shadow"
        >
          <ArrowDown size={36} strokeWidth={3} className="animate-bounce" />
        </div>
      )}
    </div>
  );
};