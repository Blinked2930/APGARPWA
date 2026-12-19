// src/components/MilestoneEditModal.jsx
import React, { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import {
  Clock,
  Eraser,
  CalendarClock,
  Check,
  X,
  AlertTriangle,
  ChevronUp,
  ChevronDown,
  RotateCcw,
} from 'lucide-react';

const DAY_MS = 24 * 60 * 60 * 1000;
const MINUTE_MS = 60 * 1000;

function clampToNow(ts) {
  const now = Date.now();
  return Math.min(typeof ts === 'number' && !Number.isNaN(ts) ? ts : now, now);
}

function getPartsInZone(ts, timeZone) {
  const safeTs = clampToNow(ts);
  const date = new Date(safeTs);

  if (timeZone) {
    try {
      const fmt = new Intl.DateTimeFormat('en-CA', {
        timeZone,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      });
      const parts = Object.fromEntries(
        fmt
          .formatToParts(date)
          .filter((p) => p.type !== 'literal')
          .map((p) => [p.type, p.value])
      );
      const hour24 = Number(parts.hour) % 24;
      return {
        year: Number(parts.year),
        month: Number(parts.month),
        day: Number(parts.day),
        hour24,
        minute: Number(parts.minute),
      };
    } catch {
      // Fall through to local time
    }
  }

  return {
    year: date.getFullYear(),
    month: date.getMonth() + 1,
    day: date.getDate(),
    hour24: date.getHours(),
    minute: date.getMinutes(),
  };
}

function buildLocalTimestamp(draft) {
  return new Date(
    draft.year,
    draft.month - 1,
    draft.day,
    draft.hour24,
    draft.minute,
    0,
    0
  ).getTime();
}

function formatDateLabel(ts, timeZone) {
  if (!ts) return '—';
  const opts = { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' };
  if (timeZone) opts.timeZone = timeZone;
  try {
    return new Date(ts).toLocaleDateString([], opts);
  } catch {
    return new Date(ts).toLocaleDateString();
  }
}

function formatTimeLabel(ts, timeZone) {
  if (!ts) return '—';
  const opts = { hour: 'numeric', minute: '2-digit' };
  if (timeZone) opts.timeZone = timeZone;
  try {
    return new Date(ts).toLocaleTimeString([], opts);
  } catch {
    return new Date(ts).toLocaleTimeString();
  }
}

const StepperBox = ({ label, value, onIncrement, onDecrement }) => (
  <div className="flex flex-col items-center bg-slate-50 dark:bg-slate-950/80 border border-slate-200 dark:border-slate-800 rounded-2xl p-2 min-w-0">
    <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 mb-1">
      {label}
    </span>
    <button
      type="button"
      onClick={onIncrement}
      aria-label={`Increase ${label}`}
      className="w-full h-9 rounded-xl flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 hover:text-indigo-600 dark:hover:text-indigo-300 active:scale-95 transition-all touch-manipulation cursor-pointer"
    >
      <ChevronUp size={18} strokeWidth={2.5} />
    </button>
    <div className="py-1 text-lg sm:text-xl font-black tabular-nums text-slate-900 dark:text-white leading-none">
      {value}
    </div>
    <button
      type="button"
      onClick={onDecrement}
      aria-label={`Decrease ${label}`}
      className="w-full h-9 rounded-xl flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 hover:text-indigo-600 dark:hover:text-indigo-300 active:scale-95 transition-all touch-manipulation cursor-pointer"
    >
      <ChevronDown size={18} strokeWidth={2.5} />
    </button>
  </div>
);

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
  const [confirmAction, setConfirmAction] = useState(null); // 'clear' | 'now' | null
  const [draftTs, setDraftTs] = useState(() => Date.now());
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    const seed = timestamp || referenceMaxTs || Date.now();
    setDraftTs(clampToNow(seed));
    setPickingManualTime(Boolean(startInManualMode));
    setConfirmAction(null);
    setErrorMsg('');
  }, [isOpen, timestamp, referenceMaxTs, startInManualMode, milestone?.id]);

  const draftParts = useMemo(
    () => getPartsInZone(draftTs, timeZone),
    [draftTs, timeZone]
  );

  if (!isOpen || !milestone || typeof document === 'undefined') return null;

  const is12Hour = draftParts.hour24 >= 12;
  const displayHour12 = draftParts.hour24 % 12 === 0 ? 12 : draftParts.hour24 % 12;

  const adjustDraftMs = (deltaMs) => {
    setErrorMsg('');
    setDraftTs((prev) => clampToNow(prev + deltaMs));
  };

  const setDraftDatePart = (deltaDays) => {
    setErrorMsg('');
    const next = new Date(
      draftParts.year,
      draftParts.month - 1,
      draftParts.day + deltaDays,
      draftParts.hour24,
      draftParts.minute,
      0,
      0
    ).getTime();
    setDraftTs(clampToNow(next));
  };

  const setDraftHour12 = (nextHour12) => {
    setErrorMsg('');
    const normalized12 = ((nextHour12 - 1 + 12) % 12) + 1;
    const nextHour24 = is12Hour
      ? normalized12 === 12
        ? 12
        : normalized12 + 12
      : normalized12 === 12
        ? 0
        : normalized12;
    setDraftTs(clampToNow(buildLocalTimestamp({ ...draftParts, hour24: nextHour24 })));
  };

  const setDraftMinute = (nextMinute) => {
    setErrorMsg('');
    const normalizedMin = ((nextMinute % 60) + 60) % 60;
    setDraftTs(clampToNow(buildLocalTimestamp({ ...draftParts, minute: normalizedMin })));
  };

  const togglePeriod = (targetPm) => {
    setErrorMsg('');
    if (targetPm === is12Hour) return;
    const delta = targetPm ? 12 * 60 * MINUTE_MS : -12 * 60 * MINUTE_MS;
    setDraftTs((prev) => clampToNow(prev + delta));
  };

  const handleSaveManual = (e) => {
    e.preventDefault();
    if (draftTs > Date.now()) {
      setErrorMsg('Cannot set milestone time in the future.');
      return;
    }
    onSave(draftTs);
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
      className="fixed inset-0 z-[9999] flex items-end sm:items-center justify-center p-3 sm:p-5 bg-slate-900/65 dark:bg-slate-950/80 backdrop-blur-sm overflow-y-auto"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white dark:bg-slate-900 rounded-[2rem] p-5 sm:p-7 max-w-sm sm:max-w-md w-full max-h-[92dvh] overflow-y-auto shadow-2xl border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 my-auto"
      >
        {confirmAction ? (
          <div className="flex flex-col items-center text-center gap-3.5">
            <div
              className={`p-4 rounded-full ${
                isClearConfirm
                  ? 'bg-rose-100 dark:bg-rose-900/30 text-rose-500 dark:text-rose-400'
                  : 'bg-amber-100 dark:bg-amber-900/30 text-amber-500 dark:text-amber-400'
              }`}
            >
              <AlertTriangle size={34} strokeWidth={2.5} />
            </div>
            <h3 className="text-xl font-black">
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

            <div className="flex items-center justify-center gap-2">
              <h3 className="text-xl font-black text-slate-900 dark:text-white">
                {isNewAfterBodyOut ? `When did ${milestone.label} happen?` : milestone.label}
              </h3>
              <span className="text-[10px] font-black uppercase px-1.5 py-0.5 rounded bg-indigo-100 dark:bg-indigo-900/60 text-indigo-600 dark:text-indigo-300">
                v2
              </span>
            </div>

            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-medium leading-relaxed">
              {isNewAfterBodyOut && referenceMaxTs ? (
                <>
                  Body Out was recorded at{' '}
                  <span className="font-bold text-slate-800 dark:text-slate-200">
                    {formatTimeLabel(referenceMaxTs, timeZone)}
                  </span>
                  . Choose the earlier time for {milestone.label}:
                </>
              ) : (
                <>
                  Recorded at{' '}
                  <span className="font-bold text-slate-800 dark:text-slate-200">
                    {timestamp ? formatTimeLabel(timestamp, timeZone) : '—'}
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
                <div className="flex items-center justify-between gap-2 px-4 py-3 rounded-2xl bg-indigo-50/80 dark:bg-indigo-950/40 border border-indigo-200/70 dark:border-indigo-800/50">
                  <div className="min-w-0">
                    <div className="text-[10px] font-extrabold uppercase tracking-wider text-indigo-500 dark:text-indigo-400">
                      Selected Time
                    </div>
                    <div className="text-sm sm:text-base font-black text-slate-900 dark:text-white truncate">
                      {formatDateLabel(draftTs, timeZone)} · {formatTimeLabel(draftTs, timeZone)}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setErrorMsg('');
                      setDraftTs(Date.now());
                    }}
                    title="Reset to Now"
                    className="p-2 rounded-xl bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:text-indigo-600 transition-colors shrink-0 cursor-pointer"
                  >
                    <RotateCcw size={15} />
                  </button>
                </div>

                <div className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-2xl bg-slate-50 dark:bg-slate-950/80 border border-slate-200 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => setDraftDatePart(-1)}
                    className="px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-black text-slate-700 dark:text-slate-200 active:scale-95 cursor-pointer"
                  >
                    -1d
                  </button>
                  <div className="text-center font-extrabold text-sm text-slate-800 dark:text-slate-100">
                    {formatDateLabel(draftTs, timeZone)}
                  </div>
                  <button
                    type="button"
                    onClick={() => setDraftDatePart(1)}
                    disabled={
                      draftTs + DAY_MS > Date.now() &&
                      formatDateLabel(draftTs, timeZone) === formatDateLabel(Date.now(), timeZone)
                    }
                    className="px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-black text-slate-700 dark:text-slate-200 disabled:opacity-40 active:scale-95 cursor-pointer"
                  >
                    +1d
                  </button>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <StepperBox
                    label="Hour"
                    value={String(displayHour12).padStart(2, '0')}
                    onIncrement={() => setDraftHour12(displayHour12 + 1)}
                    onDecrement={() => setDraftHour12(displayHour12 - 1)}
                  />
                  <StepperBox
                    label="Minute"
                    value={String(draftParts.minute).padStart(2, '0')}
                    onIncrement={() => setDraftMinute(draftParts.minute + 1)}
                    onDecrement={() => setDraftMinute(draftParts.minute - 1)}
                  />
                  <div className="flex flex-col justify-between gap-2 bg-slate-50 dark:bg-slate-950/80 border border-slate-200 dark:border-slate-800 rounded-2xl p-2">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 text-center">
                      Period
                    </span>
                    <button
                      type="button"
                      onClick={() => togglePeriod(false)}
                      className={`flex-1 rounded-xl font-black text-sm transition-all cursor-pointer ${
                        !is12Hour
                          ? 'bg-indigo-600 text-white shadow-sm'
                          : 'bg-white dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      AM
                    </button>
                    <button
                      type="button"
                      onClick={() => togglePeriod(true)}
                      className={`flex-1 rounded-xl font-black text-sm transition-all cursor-pointer ${
                        is12Hour
                          ? 'bg-indigo-600 text-white shadow-sm'
                          : 'bg-white dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      PM
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-5 gap-1.5">
                  {[
                    { label: '-15m', delta: -15 * MINUTE_MS },
                    { label: '-5m', delta: -5 * MINUTE_MS },
                    { label: '-1m', delta: -1 * MINUTE_MS },
                    { label: '+1m', delta: 1 * MINUTE_MS },
                    { label: '+5m', delta: 5 * MINUTE_MS },
                  ].map(({ label, delta }) => (
                    <button
                      key={label}
                      type="button"
                      onClick={() => adjustDraftMs(delta)}
                      className="py-2 rounded-xl bg-slate-100 hover:bg-indigo-50 dark:bg-slate-800 dark:hover:bg-indigo-950/60 text-slate-700 dark:text-slate-200 hover:text-indigo-600 dark:hover:text-indigo-300 font-extrabold text-xs transition-colors active:scale-95 cursor-pointer"
                    >
                      {label}
                    </button>
                  ))}
                </div>

                {errorMsg && (
                  <p className="text-xs font-bold text-rose-600 dark:text-rose-400 text-center">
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