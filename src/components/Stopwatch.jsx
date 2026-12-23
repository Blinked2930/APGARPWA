import React, { useEffect, useState, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useAppContext } from '../context/AppProvider';
import { Play, RotateCcw, AlertTriangle } from 'lucide-react';

const RESET_COPY = {
  timer: {
    title: 'Reset Timer?',
    message: 'This will instantly cancel the current timer and clear active timer data while keeping recorded milestones.',
    confirm: 'Yes, Reset Timer',
    cancel: 'Keep Running',
  },
  milestones: {
    title: 'Reset Milestones?',
    message: 'This will clear the recorded ROM, Crown, First Cry and Placenta times. The timer and saved births are not affected.',
    confirm: 'Yes, Reset Milestones',
    cancel: 'Keep Milestones',
  },
};

export const Stopwatch = ({ canReset = true }) => {
  const { deliveryStartTime, bodyOutTimes, apgar5MinParams, visualFlash, playChime, speakTime, vibrateAlert, startDelivery, stopDelivery, milestones, showMilestones, resetMilestones } = useAppContext();
  const [elapsed, setElapsed] = useState(0);
  const [resetTarget, setResetTarget] = useState(null); // 'timer' | 'milestones' | null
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
  const resetCopy = resetTarget ? RESET_COPY[resetTarget] : null;

  const confirmReset = () => {
    if (resetTarget === 'milestones') resetMilestones();
    else stopDelivery();
    setResetTarget(null);
  };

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

        {(canResetTimer || canResetMilestones) && (
          <div className="flex flex-wrap items-center justify-center gap-2 mb-4">
            {canResetTimer && (
              <button
                type="button"
                onClick={() => setResetTarget('timer')}
                className="flex items-center gap-2 px-4 py-2 text-rose-500 bg-rose-50 dark:bg-rose-900/10 hover:bg-rose-100 dark:hover:bg-rose-900/30 rounded-full font-bold text-xs uppercase tracking-widest transition-colors"
              >
                <RotateCcw size={14} /> Cancel / Reset Timer
              </button>
            )}
            {canResetMilestones && (
              <button
                type="button"
                onClick={() => setResetTarget('milestones')}
                className="flex items-center gap-2 px-4 py-2 text-rose-500 bg-rose-50 dark:bg-rose-900/10 hover:bg-rose-100 dark:hover:bg-rose-900/30 rounded-full font-bold text-xs uppercase tracking-widest transition-colors"
              >
                <RotateCcw size={14} /> Reset Milestones
              </button>
            )}
          </div>
        )}

        {resetCopy && typeof document !== 'undefined' && createPortal(
          <div
            onClick={() => setResetTarget(null)}
            className="fixed inset-0 z-[1000] flex items-center justify-center p-4 sm:p-6 bg-slate-900/60 dark:bg-slate-950/80 backdrop-blur-sm overflow-y-auto"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="bg-white dark:bg-slate-900 rounded-[2rem] sm:rounded-[2.5rem] p-6 sm:p-8 max-w-sm w-full max-h-[90dvh] overflow-y-auto shadow-2xl border border-slate-200 dark:border-slate-800 relative pointer-events-auto my-auto"
            >
              <div className="flex flex-col items-center text-center gap-3 sm:gap-4 relative z-10">
                <div className="bg-rose-100 dark:bg-rose-900/30 p-3.5 sm:p-4 rounded-full text-rose-500 dark:text-rose-400">
                  <AlertTriangle size={36} strokeWidth={2.5} />
                </div>
                <h3 className="text-xl sm:text-2xl font-black text-slate-800 dark:text-slate-100">{resetCopy.title}</h3>
                <p className="text-sm sm:text-base text-slate-500 dark:text-slate-400 font-medium">
                  {resetCopy.message}
                </p>

                <div className="flex flex-col gap-2.5 sm:gap-3 w-full mt-2">
                  <button
                    onClick={confirmReset}
                    className="w-full py-3.5 sm:py-4 rounded-2xl bg-rose-500 hover:bg-rose-600 text-white font-black text-base sm:text-lg shadow-lg shadow-rose-500/30 transition-all active:scale-95 touch-manipulation"
                  >
                    {resetCopy.confirm}
                  </button>
                  <button
                    onClick={() => setResetTarget(null)}
                    className="w-full py-3.5 sm:py-4 rounded-2xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 font-bold transition-all"
                  >
                    {resetCopy.cancel}
                  </button>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
      </div>
    </>
  );
};