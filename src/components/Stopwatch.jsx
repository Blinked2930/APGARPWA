import React, { useEffect, useState, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useAppContext } from '../context/AppProvider';
import { Play, RotateCcw, Timer, ListChecks } from 'lucide-react';

export const Stopwatch = ({ canReset = true }) => {
  const { deliveryStartTime, bodyOutTimes, apgar5MinParams, visualFlash, playChime, speakTime, vibrateAlert, startDelivery, stopDelivery, milestones, showMilestones, resetMilestones } = useAppContext();
  const [elapsed, setElapsed] = useState(0);
  const [showReset, setShowReset] = useState(false);
  const [isFlashing, setIsFlashing] = useState(false); 

  const announcedBlocks = useRef(new Set());

  useEffect(() => {
    if (!deliveryStartTime) {
      announcedBlocks.current.clear();
      setElapsed(0);
      setIsFlashing(false);
      return;
    }

    const interval = setInterval(() => {
      const now = Date.now();
      
      const visualStartTime = bodyOutTimes.length > 0 ? bodyOutTimes[0] : deliveryStartTime;
      setElapsed(now - visualStartTime);

      if (bodyOutTimes.length > 0 || apgar5MinParams) return;

      const diff = now - deliveryStartTime;
      const currentBlock = Math.floor(diff / 30000); 
      const remainder = diff % 30000;

      if (currentBlock > 0 && remainder < 1000 && !announcedBlocks.current.has(currentBlock)) {
          announcedBlocks.current.add(currentBlock);
          
          if (visualFlash) {
              setIsFlashing(true);
              setTimeout(() => setIsFlashing(false), 1000); 
          }
          
          vibrateAlert();

          const liveMode = localStorage.getItem('audioMode') || 'VOICE';
          
          if (liveMode === 'VOICE') {
              speakTime(currentBlock * 30); 
          } else if (liveMode === 'CHIME') {
              playChime();
          }
      }
    }, 250); 

    return () => clearInterval(interval);
  }, [deliveryStartTime, apgar5MinParams, bodyOutTimes, playChime, speakTime, vibrateAlert, visualFlash]);

  const formatTime = (ms) => {
    const totalSeconds = Math.floor(ms / 1000);
    const m = Math.floor(totalSeconds / 60);
    const s = totalSeconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const canResetTimer = Boolean(deliveryStartTime) && canReset;
  const canResetMilestones = canReset && showMilestones && Object.values(milestones || {}).some(Boolean);
  const resetOptions = [
    canResetTimer && {
      id: 'timer',
      label: 'Reset Timer',
      desc: 'Clears the timer, Body Out and APGAR scores',
      icon: <Timer size={20} strokeWidth={2.5} />,
      run: () => stopDelivery(),
    },
    canResetMilestones && {
      id: 'milestones',
      label: 'Reset Milestones',
      desc: 'Clears ROM, Crown, First Cry and Placenta',
      icon: <ListChecks size={20} strokeWidth={2.5} />,
      run: resetMilestones,
    },
    canResetTimer && canResetMilestones && {
      id: 'both',
      label: 'Reset Both',
      desc: 'Clears everything for this birth',
      icon: <RotateCcw size={20} strokeWidth={2.5} />,
      run: () => {
        stopDelivery();
        resetMilestones();
      },
    },
  ].filter(Boolean);

  const timerLabel = !deliveryStartTime ? "TOTAL DELIVERY TIME" :
                     bodyOutTimes.length === 0 ? "TIME SINCE HEAD OUT" : 
                     "TIME SINCE BODY OUT";

  return (
    <>
      <div 
        className={`fixed inset-0 z-[999] pointer-events-none transition-opacity duration-1000 ease-out bg-indigo-500/30 dark:bg-indigo-500/40 ${isFlashing ? 'opacity-100' : 'opacity-0'}`}
      ></div>

      <div className="flex flex-col items-center justify-center py-2 w-full relative mt-2 sm:mt-4 z-10">
        <div className="text-[5.5rem] sm:text-[8rem] font-black tracking-tighter mb-1 leading-none text-slate-800 dark:text-white drop-shadow-sm font-mono origin-center">
          {formatTime(elapsed)}
        </div>
        <div className="text-slate-400 font-bold uppercase tracking-widest text-[10px] sm:text-sm mb-6 flex items-center gap-2">
          <span className="w-6 sm:w-8 h-px bg-slate-200 dark:bg-slate-700"></span>
          {timerLabel}
          <span className="w-6 sm:w-8 h-px bg-slate-200 dark:bg-slate-700"></span>
        </div>

        {!deliveryStartTime && (
          <button
            onClick={startDelivery}
            className="relative overflow-hidden group flex items-center justify-center gap-3 bg-indigo-50 dark:bg-indigo-900/20 hover:bg-indigo-100 dark:hover:bg-indigo-900/40 text-indigo-600 dark:text-indigo-400 text-2xl font-black py-5 sm:py-6 px-10 sm:px-12 w-full max-w-sm rounded-[2rem] sm:rounded-[2.5rem] shadow-sm border-2 border-indigo-200 dark:border-indigo-800/50 transition-all active:scale-95 touch-manipulation mb-4 sm:mb-6"
          >
            <Play fill="currentColor" size={28} />
            <span className="tracking-wide">HEAD OUT</span>
          </button>
        )}

        {resetOptions.length > 0 && (
          <button
            type="button"
            onClick={() => setShowReset(true)}
            className="flex items-center gap-2 px-5 py-2.5 text-rose-500 bg-rose-50 dark:bg-rose-900/10 hover:bg-rose-100 dark:hover:bg-rose-900/30 rounded-full font-bold text-xs uppercase tracking-widest transition-colors active:scale-95 touch-manipulation mb-4"
          >
            <RotateCcw size={14} /> Reset
          </button>
        )}

        {showReset && typeof document !== 'undefined' && createPortal(
          <div
            onClick={() => setShowReset(false)}
            className="fixed inset-0 z-[1000] flex items-center justify-center p-4 sm:p-6 bg-slate-900/60 dark:bg-slate-950/80 backdrop-blur-sm overflow-y-auto"
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="reset-title"
              onClick={(e) => e.stopPropagation()}
              className="bg-white dark:bg-slate-900 rounded-[2rem] sm:rounded-[2.5rem] p-6 sm:p-8 max-w-sm w-full max-h-[90dvh] overflow-y-auto shadow-2xl border border-slate-200 dark:border-slate-800 my-auto"
            >
              <h3 id="reset-title" className="text-xl sm:text-2xl font-black text-center text-slate-800 dark:text-slate-100">
                What do you want to reset?
              </h3>
              <p className="text-sm text-center text-slate-500 dark:text-slate-400 font-medium mt-2">
                This can&apos;t be undone. Saved births aren&apos;t affected.
              </p>

              <div className="flex flex-col gap-2.5 mt-5">
                {resetOptions.map(({ id, label, desc, icon, run }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      run();
                      setShowReset(false);
                    }}
                    className="w-full flex items-center gap-3.5 p-3.5 rounded-2xl text-left bg-rose-50/80 hover:bg-rose-100 dark:bg-rose-950/40 dark:hover:bg-rose-900/40 border border-rose-200/70 dark:border-rose-800/50 transition-all active:scale-[0.98] touch-manipulation"
                  >
                    <span className="p-2.5 rounded-xl bg-white dark:bg-slate-900 text-rose-500 dark:text-rose-400 shrink-0">
                      {icon}
                    </span>
                    <span className="min-w-0">
                      <span className="block font-black text-base text-rose-600 dark:text-rose-400">{label}</span>
                      <span className="block text-xs font-medium text-slate-500 dark:text-slate-400 mt-0.5">{desc}</span>
                    </span>
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setShowReset(false)}
                  className="w-full py-3.5 rounded-2xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 font-bold transition-all touch-manipulation"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
      </div>
    </>
  );
};