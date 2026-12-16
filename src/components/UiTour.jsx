import React, { useEffect, useState } from 'react';
import { ArrowDown } from 'lucide-react';

const STEP_TAB_MAP = {
  1: 'timer',    // Bottom-left icon (Active)
  2: 'history',  // Center icon (History)
  3: 'settings', // Bottom-right icon (Settings)
};

export const UiTour = ({ step, onNext, onFinish }) => {
  const [targetLeft, setTargetLeft] = useState(null);

  useEffect(() => {
    if (!step) {
      setTargetLeft(null);
      return;
    }

    const updateTargetPosition = () => {
      const tabKey = STEP_TAB_MAP[step];
      const targetEl = tabKey ? document.querySelector(`[data-tour-tab="${tabKey}"]`) : null;
      if (targetEl) {
        const rect = targetEl.getBoundingClientRect();
        setTargetLeft(rect.left + rect.width / 2);
      } else {
        setTargetLeft(null);
      }
    };

    updateTargetPosition();
    window.addEventListener('resize', updateTargetPosition);
    window.addEventListener('scroll', updateTargetPosition, true);

    return () => {
      window.removeEventListener('resize', updateTargetPosition);
      window.removeEventListener('scroll', updateTargetPosition, true);
    };
  }, [step]);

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

  const fallbackPositionClass =
    step === 1 ? 'left-[16.66%] -translate-x-1/2' :
    step === 3 ? 'left-[83.33%] -translate-x-1/2' :
    'left-1/2 -translate-x-1/2';

  return (
    <div className="fixed inset-0 z-[100] bg-slate-900/60 backdrop-blur-sm flex flex-col justify-end p-4 sm:p-6 pb-28 sm:pb-32 transition-opacity duration-300">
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

      <div className="relative w-full h-11 mt-2">
        <div
          style={targetLeft !== null ? { left: `${targetLeft}px`, transform: 'translateX(-50%)' } : undefined}
          className={`fixed bottom-[78px] sm:bottom-[82px] text-white animate-bounce pointer-events-none ${targetLeft === null ? fallbackPositionClass : ''}`}
        >
          <ArrowDown size={34} strokeWidth={3} />
        </div>
      </div>
    </div>
  );
};