import React, { useEffect, useState } from 'react';
import { ArrowDown } from 'lucide-react';

const STEP_TAB_MAP = {
  1: 'timer',
  2: 'history',
  3: 'settings',
};

export const UiTour = ({ step, onNext, onFinish }) => {
  const [arrowCenterX, setArrowCenterX] = useState(null);

  useEffect(() => {
    if (!step) {
      setArrowCenterX(null);
      return;
    }

    const updatePosition = () => {
      const targetTab = STEP_TAB_MAP[step];
      const el = targetTab ? document.querySelector(`[data-tour-tab="${targetTab}"]`) : null;
      if (el) {
        const rect = el.getBoundingClientRect();
        setArrowCenterX(rect.left + rect.width / 2);
      } else {
        setArrowCenterX(null);
      }
    };

    updatePosition();
    window.addEventListener('resize', updatePosition);
    return () => window.removeEventListener('resize', updatePosition);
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

  return (
    <div className="fixed inset-0 z-[100] bg-slate-900/60 backdrop-blur-sm flex flex-col justify-end p-4 sm:p-6 pb-28 sm:pb-32 transition-opacity duration-300">
      <div className="w-full max-w-xl mx-auto bg-white dark:bg-slate-900 p-6 rounded-[2rem] shadow-2xl animate-in slide-in-from-bottom-4">
        <h3 className="text-xl font-black mb-2 tracking-tight text-slate-900 dark:text-white">{currentData.title}</h3>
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

      <div className="relative w-full h-12 mt-3">
        <div
          style={arrowCenterX !== null ? { left: `${arrowCenterX}px`, transform: 'translateX(-50%)' } : undefined}
          className={`${arrowCenterX !== null ? 'absolute top-0' : 'flex justify-center'} text-white animate-bounce`}
        >
          <ArrowDown size={40} strokeWidth={3} />
        </div>
      </div>
    </div>
  );
};