// src/components/MilestoneEditModal.jsx
import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Clock, Eraser, CalendarClock, Check, X, AlertTriangle } from 'lucide-react';

function splitTimestampParts(ts) {
  const d = new Date(ts || Date.now());
  const pad = (n) => String(n).padStart(2, '0');
  return {
    dateStr: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`,
    timeStr: `${pad(d.getHours())}:${pad(d.getMinutes())}`,
  };
}

function combineTimestampParts(dateStr, timeStr) {
  if (!dateStr || !timeStr) return NaN;
  const [year, month, day] = dateStr.split('-').map(Number);
  const [hours, minutes] = timeStr.split(':').map(Number);
  return new Date(year, month - 1, day, hours, minutes, 0, 0).getTime();
}

const IOS_PICKER_STYLES = `
  .milestone-pill-input {
    -webkit-appearance: none !important;
    appearance: none !important;
    display: flex !important;
    align-items: center !important;
    justify-content: center !important;
    text-align: center !important;
    width: 100% !important;
    min-width: 0 !important;
    height: 3.5rem !important;
    padding: 0 0.875rem !important;
    font-size: 1.0625rem !important;
    line-height: 1.2 !important;
  }
  .milestone-pill-input::-webkit-datetime-edit,
  .milestone-pill-input::-webkit-datetime-edit-fields-wrapper {
    display: flex !important;
    align-items: center !important;
    justify-content: center !important;
    width: 100% !important;
    height: 100% !important;
    padding: 0 !important;
    margin: 0 !important;
    font-size: 1.0625rem !important;
    line-height: 1.2 !important;
  }
  .milestone-pill-input::-webkit-date-and-time-value {
    text-align: center !important;
    margin: 0 !important;
  }
  .milestone-pill-input::-webkit-calendar-picker-indicator {
    opacity: 0.55;
    margin-left: 0.35rem;
  }
`;

export const MilestoneEditModal = ({
  isOpen,
  milestone,
  timestamp,
  referenceMaxTs,
  isNewAfterBodyOut = false,
  startInManualMode = false,
  allowClear = true,
  timeZone,
  onClose,
  onSave,
}) => {
  const [pickingManualTime, setPickingManualTime] = useState(false);
  const [confirmAction, setConfirmAction] = useState(null);
  const [dateInput, setDateInput] = useState('');
  const [timeInput, setTimeInput] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    const seedTs = timestamp || referenceMaxTs || Date.now();
    const clamped = Math.min(seedTs, Date.now());
    const parts = splitTimestampParts(clamped);
    setDateInput(parts.dateStr);
    setTimeInput(parts.timeStr);
    setPickingManualTime(Boolean(startInManualMode));
    setConfirmAction(null);
    setErrorMsg('');
  }, [isOpen, timestamp, referenceMaxTs, startInManualMode, milestone?.id]);

  if (!isOpen || !milestone || typeof document === 'undefined') return null;

  const formatTime = (ts) => {
    if (!ts) return '—';
    const opts = { hour: '2-digit', minute: '2-digit' };
    if (timeZone) opts.timeZone = timeZone;
    return new Date(ts).toLocaleTimeString([], opts);
  };

  const todayDateStr = splitTimestampParts(Date.now()).dateStr;

  const handleSaveManual = (e) => {
    e.preventDefault();
    const parsed = combineTimestampParts(dateInput, timeInput);
    if (Number.isNaN(parsed)) return;
    if (parsed > Date.now()) {
      setErrorMsg('Cannot set milestone time in the future.');
      return;
    }
    onSave(parsed);
    onClose();
  };

  const handleSetNowClick = () => {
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
      className="fixed inset-0 z-[9999] flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 dark:bg-slate-950/80 backdrop-blur-sm overflow-y-auto"
    >
      <style>{IOS_PICKER_STYLES}</style>
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white dark:bg-slate-900 rounded-[2rem] p-5 sm:p-7 max-w-sm w-full shadow-2xl border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 my-auto overflow-hidden"
      >
        {confirmAction ? (
          <div className="flex flex-col items-center text-center gap-3 sm:gap-4">
            <div
              className={`p-3.5 sm:p-4 rounded-full ${
                isClearConfirm
                  ? 'bg-rose-100 dark:bg-rose-900/30 text-rose-500 dark:text-rose-400'
                  : 'bg-amber-100 dark:bg-amber-900/30 text-amber-500 dark:text-amber-400'
              }`}
            >
              <AlertTriangle size={34} strokeWidth={2.5} />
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
                className={`w-full py-3.5 rounded-2xl text-white font-black text-base shadow-lg transition-all active:scale-95 touch-manipulation cursor-pointer ${
                  isClearConfirm
                    ? 'bg-rose-500 hover:bg-rose-600 shadow-rose-500/30'
                    : 'bg-amber-500 hover:bg-amber-600 shadow-amber-500/30'
                }`}
              >
                {isClearConfirm ? 'Yes, Clear Timestamp' : 'Yes, Set to Now'}
              </button>
              <button
                type="button"
                onClick={() => setConfirmAction(null)}
                className="w-full py-3 rounded-2xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 font-bold text-sm transition-all touch-manipulation cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center text-center gap-3">
            <div className="bg-indigo-50 dark:bg-indigo-950/70 border border-indigo-200/80 dark:border-indigo-800/60 p-3.5 rounded-full text-indigo-600 dark:text-indigo-400">
              <span className="text-2xl leading-none">{milestone.icon}</span>
            </div>

            <h3 className="text-xl font-black text-slate-900 dark:text-white">
              {isNewAfterBodyOut ? `When did ${milestone.label} happen?` : milestone.label}
            </h3>

            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-medium leading-relaxed">
              {isNewAfterBodyOut && referenceMaxTs ? (
                <>
                  Body Out was already recorded at{' '}
                  <span className="font-bold text-slate-800 dark:text-slate-200">
                    {formatTime(referenceMaxTs)}
                  </span>
                  . Set the earlier time for {milestone.label}:
                </>
              ) : (
                <>
                  Recorded at{' '}
                  <span className="font-bold text-slate-800 dark:text-slate-200">
                    {formatTime(timestamp)}
                  </span>
                </>
              )}
            </p>

            {!pickingManualTime ? (
              <div className="flex flex-col gap-2.5 w-full mt-2">
                <button
                  type="button"
                  onClick={handleSetNowClick}
                  className="w-full py-3.5 px-4 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-black text-sm sm:text-base flex items-center justify-center gap-2 shadow-sm shadow-indigo-500/20 transition-all active:scale-95 touch-manipulation cursor-pointer"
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
                  className="w-full py-3.5 px-4 rounded-2xl bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/60 dark:hover:bg-indigo-900/50 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800/70 font-extrabold text-sm sm:text-base flex items-center justify-center gap-2 transition-all active:scale-95 touch-manipulation cursor-pointer"
                >
                  <CalendarClock size={18} />
                  <span>Set to Manual Time</span>
                </button>

                {allowClear && (
                  <button
                    type="button"
                    onClick={handleBlankClick}
                    className="w-full py-3.5 px-4 rounded-2xl bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/50 dark:hover:bg-rose-900/40 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-800/60 font-extrabold text-sm sm:text-base flex items-center justify-center gap-2 transition-all active:scale-95 touch-manipulation cursor-pointer"
                  >
                    <Eraser size={18} />
                    <span>Set to Blank</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={onClose}
                  className="w-full py-3 rounded-2xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 font-bold text-sm flex items-center justify-center gap-1.5 transition-all touch-manipulation cursor-pointer"
                >
                  <X size={16} />
                  <span>Cancel</span>
                </button>
              </div>
            ) : (
              <form onSubmit={handleSaveManual} className="w-full mt-1 space-y-3 text-left">
                <div className="space-y-3 w-full">
                  <div className="min-w-0">
                    <label
                      htmlFor="milestone-edit-date"
                      className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5"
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
                      className="milestone-pill-input rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>

                  <div className="min-w-0">
                    <label
                      htmlFor="milestone-edit-time"
                      className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5"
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
                      className="milestone-pill-input rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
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
                  className="w-full py-3.5 px-4 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-sm sm:text-base flex items-center justify-center gap-2 shadow-sm shadow-emerald-500/20 transition-all active:scale-95 touch-manipulation cursor-pointer"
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
                    className="w-full py-3 rounded-2xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 font-bold text-sm transition-all touch-manipulation cursor-pointer"
                  >
                    Back to Options
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={onClose}
                    className="w-full py-3 rounded-2xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 font-bold text-sm transition-all touch-manipulation cursor-pointer"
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