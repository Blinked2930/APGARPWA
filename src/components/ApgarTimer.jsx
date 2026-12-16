import React, { useEffect, useState, useRef } from 'react';
import { useAppContext } from '../context/AppProvider';
import { Clock, Edit2, Plus, Clock3 } from 'lucide-react';

const StatusBadge = ({ interval, params, openApgarModal }) => {
  if (!params) return null;

  const isInProgress = params.inProgress;
  const isSkipped = params.skipped;

  return (
    <button
      type="button"
      onPointerDown={(e) => {
        e.preventDefault();
        e.stopPropagation();
        openApgarModal(interval);
      }}
      className="flex items-center gap-1.5 px-3.5 py-2 bg-slate-100/70 hover:bg-slate-200/70 dark:bg-slate-800/70 dark:hover:bg-slate-700/70 text-slate-700 dark:text-slate-200 rounded-xl transition-colors font-bold text-xs uppercase tracking-wider border border-slate-200 dark:border-slate-700 relative z-50 cursor-pointer active:scale-95"
    >
      {isInProgress ? <Clock3 size={14} className="text-amber-500" /> : isSkipped ? <Plus size={14} /> : <Edit2 size={14} />}
      {isInProgress ? 'Resume' : isSkipped ? 'Enter' : 'Edit'}
    </button>
  );
};

export const ApgarTimer = () => {
  const {
    bodyOutTimes,
    apgarParamsByInterval,
    activeAdditionalIntervals,
    ADDITIONAL_APGAR_INTERVALS,
    addAdditionalApgarInterval,
    openApgarModal,
    audioMode,
    playChime,
    speakTime,
    APGAR_CONFIG
  } = useAppContext();

  const [elapsed, setElapsed] = useState(0);
  const announcedMilestones = useRef(new Set());

  useEffect(() => {
    if (bodyOutTimes.length === 0) {
      announcedMilestones.current.clear();
      setElapsed(0);
      return;
    }

    const firstBodyOut = bodyOutTimes[0];

    const getVoiceText = (ms) => {
      if (ms >= 60000) {
        const mins = Math.floor(ms / 60000);
        return `${mins} minute Apgar`;
      }
      return `${Math.floor(ms / 1000)} second Apgar`;
    };

    const intervalId = setInterval(() => {
      const diff = Date.now() - firstBodyOut;
      setElapsed(diff);

      const milestonesToAnnounce = [
        { iv: 1, ms: APGAR_CONFIG.INTERVAL_1 },
        { iv: 5, ms: APGAR_CONFIG.INTERVAL_2 },
        { iv: 10, ms: APGAR_CONFIG.INTERVAL_3 },
        { iv: 15, ms: APGAR_CONFIG.INTERVAL_4 },
        { iv: 20, ms: APGAR_CONFIG.INTERVAL_5 },
      ];

      for (const { iv, ms } of milestonesToAnnounce) {
        if (diff >= ms && diff < ms + 1000 && !announcedMilestones.current.has(iv)) {
          announcedMilestones.current.add(iv);
          if (audioMode === 'VOICE') speakTime(0, getVoiceText(ms));
          else if (audioMode === 'CHIME') playChime();
        }
      }
    }, 250);

    return () => clearInterval(intervalId);
  }, [bodyOutTimes, audioMode, playChime, speakTime, APGAR_CONFIG]);

  if (bodyOutTimes.length === 0) return null;

  const getIntervalMs = (iv) => {
    if (iv === 1) return APGAR_CONFIG.INTERVAL_1;
    if (iv === 5) return APGAR_CONFIG.INTERVAL_2;
    if (iv === 10) return APGAR_CONFIG.INTERVAL_3;
    if (iv === 15) return APGAR_CONFIG.INTERVAL_4;
    return APGAR_CONFIG.INTERVAL_5;
  };

  const formatStatus = (targetMs, currentMs, params) => {
    if (!params) {
      const remaining = Math.max(0, Math.ceil((targetMs - currentMs) / 1000));
      const m = Math.floor(remaining / 60);
      const s = remaining % 60;
      return `in ${m}:${s.toString().padStart(2, '0')}`;
    }

    if (params.skipped) return 'Skipped';
    if (params.inProgress) return 'In Progress';
    return 'Completed';
  };

  const getTextColor = (params) => {
    if (!params) return 'text-slate-800 dark:text-slate-200';
    if (params.skipped) return 'text-slate-400';
    if (params.inProgress) return 'text-amber-500 dark:text-amber-400';
    return 'text-indigo-600 dark:text-indigo-400';
  };

  const getBarColor = (params) => {
    if (!params) return 'bg-slate-800 dark:bg-slate-400';
    if (params.skipped) return 'bg-slate-400';
    if (params.inProgress) return 'bg-amber-400';
    return 'bg-indigo-500';
  };

  const intervalsShown = [1, 5, ...activeAdditionalIntervals];
  const unaddedAdditionalIntervals = ADDITIONAL_APGAR_INTERVALS.filter(
    (iv) => !activeAdditionalIntervals.includes(iv)
  );

  return (
    <div className="w-full bg-white/60 dark:bg-slate-800/60 backdrop-blur-xl rounded-[2.5rem] p-6 shadow-2xl shadow-slate-200/40 dark:shadow-none border border-white/50 dark:border-slate-700/50 flex flex-col gap-6 mt-4 relative overflow-hidden">
      <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/10 dark:bg-indigo-400/5 rounded-full blur-3xl -mr-16 -mt-16 pointer-events-none"></div>

      <div className="flex items-center justify-between gap-2 relative z-10">
        <h3 className="text-lg font-black flex items-center gap-2 text-slate-800 dark:text-slate-100 uppercase tracking-widest">
          <Clock className="text-indigo-500" strokeWidth={3} size={20} />
          Apgar
        </h3>

        {unaddedAdditionalIntervals.length > 0 && (
          <div className="flex items-center gap-1.5 flex-wrap justify-end">
            {unaddedAdditionalIntervals.map((iv) => (
              <button
                key={iv}
                type="button"
                onClick={() => addAdditionalApgarInterval(iv)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-100/80 hover:bg-indigo-50 dark:bg-slate-900/70 dark:hover:bg-indigo-950/60 text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-300 border border-slate-200/80 dark:border-slate-700/80 font-extrabold text-[11px] uppercase tracking-wider transition-all active:scale-95 touch-manipulation cursor-pointer"
                title={`Add ${iv}-minute APGAR timer`}
              >
                <Plus size={12} strokeWidth={3} />
                <span>{iv}m</span>
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="space-y-6 relative z-10">
        {intervalsShown.map((iv) => {
          const targetMs = getIntervalMs(iv);
          const params = apgarParamsByInterval?.[iv];
          const progress = Math.min((elapsed / targetMs) * 100, 100);

          return (
            <div key={iv} className="flex flex-col gap-3">
              <div className="flex justify-between items-center">
                <div className="flex flex-col">
                  <span className="font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest text-[0.65rem]">
                    {iv}-Minute
                  </span>
                  <span className={`font-black text-xl tracking-tighter ${getTextColor(params)}`}>
                    {formatStatus(targetMs, elapsed, params)}
                  </span>
                </div>
                <StatusBadge interval={iv} params={params} openApgarModal={openApgarModal} />
              </div>
              <div className="h-4 w-full bg-slate-200/50 dark:bg-slate-900/50 rounded-full overflow-hidden flex relative border border-slate-200 dark:border-slate-800">
                <div
                  className={`h-full rounded-full transition-all duration-300 ease-linear ${getBarColor(params)}`}
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};