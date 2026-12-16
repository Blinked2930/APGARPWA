import React from 'react';
import { ArrowDown } from 'lucide-react';

export const UiTour = ({ step, onNext, onFinish }) => {
  if (step === 0) return null;

  const tourData = {
    1: {
      title: 'Active Timer',
      desc: "This is where you'll spend your time during a delivery.",
      btn: 'Next',
      arrowOffsetClass: '-translate-x-24 sm:-translate-x-36',
    },
    2: {
      title: 'Birth History',
      desc: 'Review all your past records and timestamps here.',
      btn: 'Next',
      arrowOffsetClass: 'translate-x-0',
    },
    3: {
      title: 'Access Settings Again',
      desc: 'You can always adjust your audio and visual preferences right here.',
      btn: 'Start Using App',
      arrowOffsetClass: 'translate-x-24 sm:translate-x-36',
    },
  };

  const currentData = tourData[step];
  if (!currentData) return null;

  return (
    <div className="fixed inset-0 z-[100] bg-slate-900/60 backdrop-blur-sm flex flex-col justify-end p-4 sm:p-6 pb-24 sm:pb-28 transition-opacity duration-300">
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

      <div className="w-full flex justify-center mt-3">
        <div className={`text-white animate-bounce transition-transform duration-200 ${currentData.arrowOffsetClass}`}>
          <ArrowDown size={36} strokeWidth={3} />
        </div>
      </div>
    </div>
  );
};