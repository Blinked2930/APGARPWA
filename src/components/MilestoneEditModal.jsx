// src/components/MilestoneEditModal.jsx
import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Clock, Eraser, CalendarClock, Check, X, AlertTriangle } from 'lucide-react';
import { splitTimestampParts, combineTimestampParts } from '../utils/milestoneTime';

export const MilestoneEditModal = ({
  isOpen,
  milestone,
  timestamp,
  referenceMaxTs,
  isNewAfterBodyOut = false,
  startInManualMode = false,
  allowClear = true,
  timeZone,
  validate,
  onClose,
  onSave,
}) => {
  const [pickingManualTime, setPickingManualTime] = useState(false);
  const [confirmAction, setConfirmAction] = useState(null); // 'clear' | 'now' | null
  const [dateInput, setDateInput] = useState('');
  const [timeInput, setTimeInput] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    const seedTs = timestamp || referenceMaxTs || Date.now();
    const clamped = Math.min(seedTs, Date.now());
    const parts = splitTimestampParts(clamped, timeZone);
    setDateInput(parts.dateStr);
    setTimeInput(parts.timeStr);
    setPickingManualTime(Boolean(startInManualMode));
    setConfirmAction(null);
    setErrorMsg('');
  }, [isOpen, timestamp, referenceMaxTs, startInManualMode, milestone?.id, timeZone]);

  if (!isOpen || !milestone || typeof document === 'undefined') return null;

  const formatTime = (ts) => {
    if (!ts) return '—';
    const opts = { hour: '2-digit', minute: '2-digit' };
    if (timeZone) opts.timeZone = timeZone;
    return new Date(ts).toLocaleTimeString([], opts);
  };

  const todayDateStr = splitTimestampParts(Date.now(), timeZone).dateStr;

  const handleSaveManual = (e) => {
    e.preventDefault();
    const saved = timestamp ? splitTimestampParts(timestamp, timeZone) : null;
    if (saved && saved.dateStr === dateInput && saved.timeStr === timeInput) {
      // Unchanged: keep the original seconds
      onClose();
      return;
    }
    const parsed = combineTimestampParts(dateInput, timeInput, timeZone);
    if (Number.isNaN(parsed)) return;
    if (parsed > Date.now()) {
      setErrorMsg('Cannot set milestone time in the future.');
      return;
    }
    const orderError = validate?.(parsed);
    if (orderError) {
      setErrorMsg(orderError);
      return;
    }
    onSave(parsed);
    onClose();
  };

  const handleSetNowClick = () => {
    const orderError = validate?.(Date.now());
    if (orderError) {
      setErrorMsg(orderError);
      return;
    }
    if (timestamp) {
      setConfirmAction('now');
      return;
    }
    onSave(Date.now());
    onClose();
  };

  const handleBlankClick = () => {
    if (timestamp) {
      setConfirmAction('clear');
      return;
    }
    onSave(null);
    onClose();
  };

  const isClearConfirm = confirmAction === 'clear';

  return createPortal(
    <div
      onClick={onClose}
      className="fixed inset-0 z-[9999] flex items-center justify-center p-3 sm:p-5 bg-slate-900/50 dark:bg-slate-950/75 backdrop-blur-[2px] overflow-y-auto"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white dark:bg-slate-900 rounded-[2rem] p-5 sm:p-7 max-w-sm sm:max-w-md w-full shadow-xl border-2 border-slate-100 dark:border-slate-800 text-slate-800 dark:text-slate-100 my-auto"
      >
        {confirmAction ? (
          <div className="flex flex-col items-center text-center gap-3.5">
            <div
              className={`p-4 rounded-full border ${
                isClearConfirm
                  ? 'bg-rose-50 dark:bg-rose-900/20 border-rose-200/80 dark:border-rose-800/50 text-rose-600 dark:text-rose-400'
                  : 'bg-amber-50 dark:bg-amber-900/20 border-amber-200/80 dark:border-amber-800/50 text-amber-600 dark:text-amber-400'
              }`}
            >
              <AlertTriangle size={32} strokeWidth={2.4} />
            </div>
            <h3 className="text-xl font-black text-slate-800 dark:text-slate-100">
              {isClearConfirm ? `Clear ${milestone.label}?` : `Overwrite ${milestone.label}?`}
            </h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 font-medium">
              {isClearConfirm
                ? 'This will remove and save the cleared timestamp for this milestone.'
                : 'This will replace the existing timestamp with the current time.'}
            </p>
            <div className="flex flex-col gap-2.5 w-full mt-1">
              <button
                type="button"
                onClick={() => {
                  onSave(isClearConfirm ? null : Date.now());
                  onClose();
                }}
                className={`w-full py-3.5 rounded-2xl font-black text-sm sm:text-base border transition-all active:scale-[0.98] touch-manipulation cursor-pointer ${
                  isClearConfirm
                    ? 'bg-rose-50 hover:bg-rose-100 dark:bg-rose-900/25 dark:hover:bg-rose-900/40 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800/60'
                    : 'bg-amber-50 hover:bg-amber-100 dark:bg-amber-900/25 dark:hover:bg-amber-900/40 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800/60'
                }`}
              >
                {isClearConfirm ? 'Yes, Clear Timestamp' : 'Yes, Set to Now'}
              </button>
              <button
                type="button"
                onClick={() => setConfirmAction(null)}
                className="w-full py-3 rounded-2xl bg-slate-50 hover:bg-slate-100 dark:bg-slate-800/80 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700 font-bold text-sm transition-all touch-manipulation cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center text-center gap-3">
            <div className="bg-indigo-50/90 dark:bg-indigo-950/60 border border-indigo-200/70 dark:border-indigo-800/50 p-3.5 rounded-full text-indigo-600 dark:text-indigo-400">
              <span className="text-2xl leading-none">{milestone.icon}</span>
            </div>

            <h3 className="text-xl font-black text-slate-800 dark:text-slate-100">
              {isNewAfterBodyOut ? `When did ${milestone.label} happen?` : milestone.label}
            </h3>

            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-medium leading-relaxed">
              {isNewAfterBodyOut && referenceMaxTs ? (
                <>
                  Body Out was recorded at{' '}
                  <span className="font-bold text-slate-700 dark:text-slate-200">
                    {formatTime(referenceMaxTs)}
                  </span>
                  . Choose the earlier time for {milestone.label}:
                </>
              ) : (
                <>
                  Recorded at{' '}
                  <span className="font-bold text-emerald-700 dark:text-emerald-400">
                    {timestamp ? formatTime(timestamp) : '—'}
                  </span>
                </>
              )}
            </p>

            {!pickingManualTime ? (
              <div className="flex flex-col gap-2.5 w-full mt-2">
                {errorMsg && (
                  <p className="text-xs font-bold text-rose-600 dark:text-rose-400">
                    {errorMsg}
                  </p>
                )}
                <button
                  type="button"
                  onClick={handleSetNowClick}
                  className="w-full py-3.5 px-4 rounded-2xl bg-indigo-50/90 hover:bg-indigo-100 dark:bg-indigo-950/60 dark:hover:bg-indigo-900/50 text-indigo-700 dark:text-indigo-300 border border-indigo-200/80 dark:border-indigo-800/60 font-black text-sm sm:text-base flex items-center justify-center gap-2 transition-all active:scale-[0.98] touch-manipulation cursor-pointer"
                >
                  <Clock size={18} />
                  <span>Set to Current Time</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setErrorMsg('');
                    setPickingManualTime(true);
                  }}
                  className="w-full py-3.5 px-4 rounded-2xl bg-slate-50 hover:bg-slate-100 dark:bg-slate-800/70 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200/80 dark:border-slate-700 font-extrabold text-sm sm:text-base flex items-center justify-center gap-2 transition-all active:scale-[0.98] touch-manipulation cursor-pointer"
                >
                  <CalendarClock size={18} className="text-indigo-500 dark:text-indigo-400" />
                  <span>Set to Manual Time</span>
                </button>

                {allowClear && (
                  <button
                    type="button"
                    onClick={handleBlankClick}
                    className="w-full py-3.5 px-4 rounded-2xl bg-rose-50/80 hover:bg-rose-100 dark:bg-rose-950/40 dark:hover:bg-rose-900/40 text-rose-600 dark:text-rose-400 border border-rose-200/70 dark:border-rose-800/50 font-extrabold text-sm sm:text-base flex items-center justify-center gap-2 transition-all active:scale-[0.98] touch-manipulation cursor-pointer"
                  >
                    <Eraser size={18} />
                    <span>Set to Blank</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={onClose}
                  className="w-full py-3 rounded-2xl bg-slate-50 hover:bg-slate-100 dark:bg-slate-800/50 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-200/70 dark:border-slate-700/70 font-bold text-sm flex items-center justify-center gap-1.5 transition-all touch-manipulation cursor-pointer"
                >
                  <X size={16} />
                  <span>Cancel</span>
                </button>
              </div>
            ) : (
              <form onSubmit={handleSaveManual} className="w-full mt-1 space-y-2.5 text-left">
                <div className="flex flex-col gap-2.5">
                  <div className="flex items-center justify-between gap-3 rounded-2xl bg-slate-50/90 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800 px-4 py-2.5 focus-within:ring-2 focus-within:ring-indigo-400/60 focus-within:border-indigo-300">
                    <label
                      htmlFor="milestone-edit-date"
                      className="text-[11px] font-extrabold uppercase tracking-widest text-slate-400 shrink-0"
                    >
                      Date
                    </label>
                    <input
                      id="milestone-edit-date"
                      type="date"
                      max={todayDateStr}
                      value={dateInput}
                      onChange={(e) => {
                        setDateInput(e.target.value);
                        if (errorMsg) setErrorMsg('');
                      }}
                      required
                      className="min-w-0 bg-transparent text-sm sm:text-base font-bold text-slate-800 dark:text-slate-100 tabular-nums focus:outline-none"
                    />
                  </div>

                  <div className="flex items-center justify-between gap-3 rounded-2xl bg-slate-50/90 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800 px-4 py-2.5 focus-within:ring-2 focus-within:ring-indigo-400/60 focus-within:border-indigo-300">
                    <label
                      htmlFor="milestone-edit-time"
                      className="text-[11px] font-extrabold uppercase tracking-widest text-slate-400 shrink-0"
                    >
                      Time
                    </label>
                    <input
                      id="milestone-edit-time"
                      type="time"
                      value={timeInput}
                      onChange={(e) => {
                        setTimeInput(e.target.value);
                        if (errorMsg) setErrorMsg('');
                      }}
                      required
                      className="min-w-0 bg-transparent text-sm sm:text-base font-bold text-slate-800 dark:text-slate-100 tabular-nums focus:outline-none"
                    />
                  </div>
                </div>

                {errorMsg && (
                  <p className="text-xs font-bold text-rose-600 dark:text-rose-400">
                    {errorMsg}
                  </p>
                )}

                <button
                  type="submit"
                  className="w-full py-3.5 px-4 rounded-2xl bg-emerald-50/90 hover:bg-emerald-100 dark:bg-emerald-950/50 dark:hover:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/60 font-black text-sm sm:text-base flex items-center justify-center gap-2 transition-all active:scale-[0.98] touch-manipulation cursor-pointer"
                >
                  <Check size={18} />
                  <span>Save Time</span>
                </button>

                {!isNewAfterBodyOut ? (
                  <button
                    type="button"
                    onClick={() => {
                      setErrorMsg('');
                      setPickingManualTime(false);
                    }}
                    className="w-full py-3 rounded-2xl bg-slate-50 hover:bg-slate-100 dark:bg-slate-800/70 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700 font-bold text-sm transition-all touch-manipulation cursor-pointer"
                  >
                    Back to Options
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={onClose}
                    className="w-full py-3 rounded-2xl bg-slate-50 hover:bg-slate-100 dark:bg-slate-800/70 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700 font-bold text-sm transition-all touch-manipulation cursor-pointer"
                  >
                    Cancel
                  </button>
                )}
              </form>
            )}
          </div>
        )}
      </div>
    </div>,
    document.body
  );
};