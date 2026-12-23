// src/components/ApgarModal.jsx
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useAppContext } from '../context/AppProvider';
import { Palette, HeartPulse, SmilePlus, Activity, Wind, CheckCircle2 } from 'lucide-react';
import { APGAR_CATEGORY_META, getApgarCategoryLabel } from '../utils/apgarLabels';

const CATEGORY_ICONS = {
  appearance: <Palette className="text-indigo-400 w-4 h-4 sm:w-5 sm:h-5" />,
  pulse: <HeartPulse className="text-indigo-400 w-4 h-4 sm:w-5 sm:h-5" />,
  grimace: <SmilePlus className="text-indigo-400 w-4 h-4 sm:w-5 sm:h-5" />,
  activity: <Activity className="text-indigo-400 w-4 h-4 sm:w-5 sm:h-5" />,
  respiration: <Wind className="text-indigo-400 w-4 h-4 sm:w-5 sm:h-5" />,
};

const getIntervalParams = (source, interval) => {
  if (!source) return null;
  if (interval === 1) return source.apgar1MinParams;
  if (interval === 5) return source.apgar5MinParams;
  if (interval === 10) return source.apgar10MinParams;
  if (interval === 15) return source.apgar15MinParams;
  if (interval === 20) return source.apgar20MinParams;
  return null;
};

export const ApgarModal = ({ interval, onClose, historicalSession, onHistoricalSave }) => {
  const {
    saveApgarScore,
    apgar1MinParams,
    apgar5MinParams,
    apgar10MinParams,
    apgar15MinParams,
    apgar20MinParams,
    customApgarLabels,
  } = useAppContext();

  const existingParams = useMemo(() => {
    if (historicalSession) {
      return getIntervalParams(historicalSession, interval);
    }
    return getIntervalParams(
      {
        apgar1MinParams,
        apgar5MinParams,
        apgar10MinParams,
        apgar15MinParams,
        apgar20MinParams,
      },
      interval
    );
  }, [
    historicalSession,
    interval,
    apgar1MinParams,
    apgar5MinParams,
    apgar10MinParams,
    apgar15MinParams,
    apgar20MinParams,
  ]);

  const [scores, setScores] = useState(() => existingParams?.scores || {});
  const [canClose, setCanClose] = useState(false);
  const isSubmittingRef = useRef(false);
  const scoresRef = useRef(scores);

  useEffect(() => {
    const timer = setTimeout(() => setCanClose(true), 200);
    return () => clearTimeout(timer);
  }, []);

  const handleScore = (categoryId, value) => {
    const next = { ...scoresRef.current, [categoryId]: value };
    scoresRef.current = next;
    setScores(next);

    // Keep a live, unfinished score as it is entered, so it survives the next
    // APGAR coming due, a tab change or a reload
    if (!historicalSession && (!existingParams || existingParams.inProgress)) {
      saveApgarScore(interval, { scores: next, inProgress: true, timeCompleted: Date.now() });
    }
  };

  const isComplete = APGAR_CATEGORY_META.every((c) => scores[c.id] !== undefined);
  const isStarted = Object.keys(scores).length > 0;

  const isAlreadySaved = () => {
    if (!existingParams) return false;
    if (!isStarted) return true;
    if (existingParams.skipped || Boolean(existingParams.inProgress) === isComplete) return false;
    return APGAR_CATEGORY_META.every((c) => scores[c.id] === existingParams.scores?.[c.id]);
  };

  const handleSubmit = (e) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    if (isSubmittingRef.current) return;
    isSubmittingRef.current = true;

    // Nothing changed, so leave the saved score and its time alone
    if (isAlreadySaved()) {
      onClose?.();
      return;
    }

    // Correcting a score later must not move the time it was taken
    const wasCompleted = existingParams && !existingParams.skipped && !existingParams.inProgress;
    const timeCompleted = historicalSession || wasCompleted
      ? existingParams?.timeCompleted ?? null
      : Date.now();

    let scorePayload = {};
    if (isComplete) {
      const total = Object.values(scores).reduce((a, b) => a + b, 0);
      scorePayload = { scores, total, timeCompleted, inProgress: false };
    } else if (isStarted) {
      scorePayload = { scores, inProgress: true, timeCompleted };
    } else {
      scorePayload = { skipped: true, timeCompleted, inProgress: false };
    }

    if (onHistoricalSave) {
      onHistoricalSave(interval, scorePayload);
    } else {
      saveApgarScore(interval, scorePayload);
    }

    onClose?.();
  };

  const handleDismiss = (e) => {
    if (!canClose) return;
    // Closing an empty score on a saved birth is a cancel, not a skip
    if (historicalSession && !isStarted) {
      onClose?.();
      return;
    }
    handleSubmit(e);
  };

  const handleBackdropClick = (e) => {
    if (e.target === e.currentTarget) handleDismiss(e);
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex flex-col justify-center items-center p-2 sm:p-4 bg-slate-900/40 dark:bg-slate-950/60 backdrop-blur-[4px] transition-all"
      onClick={handleBackdropClick}
    >
      <div
        className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl rounded-[1.5rem] shadow-2xl shadow-indigo-500/10 w-full max-w-xl mx-auto p-3 sm:p-5 border border-white/50 dark:border-slate-700 pointer-events-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-between items-center mb-3 pb-2 border-b border-slate-100 dark:border-slate-800/50">
          <div className="w-8" />
          <h2 className="text-xl sm:text-2xl font-black text-center text-slate-800 dark:text-white flex items-center justify-center gap-2 m-0">
            <div className="h-8 w-8 sm:h-10 sm:w-10 text-base sm:text-lg bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center rounded-lg shadow-inner border border-indigo-100 dark:border-indigo-500/20">
              {interval}
            </div>
            Min APGAR
          </h2>
          <button
            type="button"
            onClick={handleDismiss}
            className="w-8 h-8 flex items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700 transition-all font-bold text-[9px] uppercase tracking-tighter cursor-pointer"
          >
            ✕
          </button>
        </div>

        <div className="space-y-1.5 sm:space-y-2 mb-4">
          {APGAR_CATEGORY_META.map((cat) => (
            <div
              key={cat.id}
              className="flex flex-row items-center justify-between gap-2 bg-slate-50/50 dark:bg-slate-800/30 border border-slate-100 dark:border-slate-800 p-2 sm:p-2.5 rounded-xl sm:rounded-2xl"
            >
              <div className="flex items-center gap-2 min-w-0">
                <div className="bg-white dark:bg-slate-800 p-1.5 sm:p-2 rounded-lg shadow-sm border border-slate-100 dark:border-slate-700 shrink-0">
                  {CATEGORY_ICONS[cat.id]}
                </div>
                <span className="text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-300 leading-tight">
                  {getApgarCategoryLabel(cat.id, customApgarLabels)}
                </span>
              </div>
              <div className="flex gap-1.5 sm:gap-2 w-[50%] sm:w-[55%] shrink-0">
                {[0, 1, 2].map((val) => {
                  const isSelected = scores[cat.id] === val;
                  return (
                    <button
                      key={val}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleScore(cat.id, val);
                      }}
                      className={`h-9 sm:h-10 flex-1 text-base sm:text-lg font-black rounded-lg sm:rounded-xl transition-all active:scale-95 touch-manipulation cursor-pointer
                        ${
                          isSelected
                            ? 'bg-gradient-to-br from-indigo-500 to-indigo-600 text-white shadow-md shadow-indigo-500/20 scale-[1.02] border-transparent'
                            : 'bg-white dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700/50 border border-slate-200 dark:border-slate-700'
                        }`}
                    >
                      {val}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={handleSubmit}
          className={`w-full py-3 sm:py-4 rounded-xl text-sm sm:text-base font-black flex items-center justify-center gap-2 transition-all active:scale-95 touch-manipulation cursor-pointer
            ${
              isComplete
                ? 'bg-gradient-to-r from-indigo-500 to-indigo-600 hover:from-indigo-600 hover:to-indigo-700 text-white shadow-lg shadow-indigo-500/20'
                : isStarted
                  ? 'bg-amber-400 hover:bg-amber-500 text-white'
                  : 'bg-slate-200 dark:bg-slate-800 text-slate-500'
            }`}
        >
          {isComplete ? (
            <>
              <CheckCircle2 className="w-5 h-5 sm:w-6 sm:h-6" /> COMPLETE & SAVE
            </>
          ) : isStarted ? (
            'SAVE IN PROGRESS'
          ) : (
            'SKIP FOR NOW'
          )}
        </button>
      </div>
    </div>
  );
};