import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { useAppContext } from '../context/AppProvider';
import { Clock, Eraser, CalendarClock, Calendar, Check, X } from 'lucide-react';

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
  const d = new Date(year, month - 1, day, hours, minutes, 0, 0);
  return d.getTime();
}

function formatDisplayDate(dateStr) {
  if (!dateStr) return 'Select date';
  const [year, month, day] = dateStr.split('-').map(Number);
  const d = new Date(year, month - 1, day);
  return d.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });
}

function formatDisplayTime(timeStr) {
  if (!timeStr) return 'Select time';
  const [hours, minutes] = timeStr.split(':').map(Number);
  const d = new Date(2000, 0, 1, hours, minutes);
  return d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

export const MilestoneStrip = ({ keys }) => {
  const { milestones, setMilestoneTime, bodyOutTimes } = useAppContext();
  const [pillModal, setPillModal] = useState({ isOpen: false, btn: null, isNewAfterBodyOut: false });
  const [pickingManualTime, setPickingManualTime] = useState(false);
  const [dateInput, setDateInput] = useState('');
  const [timeInput, setTimeInput] = useState('');
  const [futureError, setFutureError] = useState('');

  const allButtons = [
    { id: 'rom', label: 'ROM', icon: '💧' },
    { id: 'crown', label: 'Crown', icon: '👑' },
    { id: 'firstCry', label: 'First Cry', icon: '🗣️' },
    { id: 'placenta', label: 'Placenta', icon: '🩸' }
  ];

  const buttons = keys ? allButtons.filter(b => keys.includes(b.id)) : allButtons;

  const formatTime = (ts) => {
    const d = new Date(ts);
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const seedPickerFromTs = (ts) => {
    const clampedTs = Math.min(ts, Date.now());
    const { dateStr, timeStr } = splitTimestampParts(clampedTs);
    setDateInput(dateStr);
    setTimeInput(timeStr);
    setFutureError('');
  };

  const closeModal = () => {
    setPillModal({ isOpen: false, btn: null, isNewAfterBodyOut: false });
    setPickingManualTime(false);
    setDateInput('');
    setTimeInput('');
    setFutureError('');
  };

  const handlePillClick = (btn) => {
    const existingTs = milestones[btn.id];
    const hasBodyOut = bodyOutTimes && bodyOutTimes.length > 0;
    const isPreBirthMilestone = btn.id === 'rom' || btn.id === 'crown';

    setFutureError('');

    if (existingTs) {
      seedPickerFromTs(existingTs);
      setPickingManualTime(false);
      setPillModal({ isOpen: true, btn, isNewAfterBodyOut: false });
    } else if (hasBodyOut && isPreBirthMilestone) {
      seedPickerFromTs(bodyOutTimes[0]);
      setPickingManualTime(true);
      setPillModal({ isOpen: true, btn, isNewAfterBodyOut: true });
    } else {
      setMilestoneTime(btn.id, Date.now());
    }
  };

  const handleSetBlank = () => {
    if (pillModal.btn) {
      setMilestoneTime(pillModal.btn.id, null);
    }
    closeModal();
  };

  const handleSetCurrentTime = () => {
    if (pillModal.btn) {
      setMilestoneTime(pillModal.btn.id, Date.now());
    }
    closeModal();
  };

  const handleSaveManualTime = (e) => {
    e.preventDefault();
    if (!pillModal.btn) return;
    const parsed = combineTimestampParts(dateInput, timeInput);
    if (Number.isNaN(parsed)) return;

    if (parsed > Date.now()) {
      setFutureError('Cannot set milestone time in the future.');
      return;
    }

    setMilestoneTime(pillModal.btn.id, parsed);
    closeModal();
  };

  const todayDateStr = splitTimestampParts(Date.now()).dateStr;

  return (
    <>
      <div className="w-full flex flex-wrap justify-center gap-2 mt-2 mb-2 px-1">
        {buttons.map(btn => {
          const isRecorded = !!milestones[btn.id];
          return (
            <button
              key={btn.id}
              onClick={() => handlePillClick(btn)}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-bold transition-all active:scale-95 touch-manipulation border ${
                isRecorded
                  ? 'bg-emerald-50 dark:bg-emerald-900/20 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400 shadow-sm'
                  : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700/50'
              }`}
            >
              <span>{btn.icon}</span>
              <span>{btn.label}</span>
              {isRecorded && (
                <span className="ml-1 px-1.5 py-0.5 bg-emerald-100 dark:bg-emerald-900/40 rounded text-xs opacity-90">
                  {formatTime(milestones[btn.id])}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {pillModal.isOpen && typeof document !== 'undefined' && createPortal(
        <div
          onClick={closeModal}
          className="fixed inset-0 z-[1000] flex items-center justify-center p-4 bg-slate-900/60 dark:bg-slate-950/80 backdrop-blur-sm overflow-y-auto"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white dark:bg-slate-900 rounded-[2rem] p-5 sm:p-7 max-w-sm w-full shadow-2xl border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 my-auto"
          >
            <div className="flex flex-col items-center text-center gap-3">
              <div className="bg-indigo-50 dark:bg-indigo-950/70 border border-indigo-200/80 dark:border-indigo-800/60 p-3.5 rounded-full text-indigo-600 dark:text-indigo-400">
                <span className="text-2xl leading-none">{pillModal.btn?.icon}</span>
              </div>

              <h3 className="text-xl font-black text-slate-900 dark:text-white">
                {pillModal.isNewAfterBodyOut
                  ? `When did ${pillModal.btn?.label} happen?`
                  : pillModal.btn?.label}
              </h3>

              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-medium leading-relaxed">
                {pillModal.isNewAfterBodyOut ? (
                  <>
                    Body Out was already recorded at{' '}
                    <span className="font-bold text-slate-800 dark:text-slate-200">
                      {formatTime(bodyOutTimes[0])}
                    </span>
                    . Set the earlier time for {pillModal.btn?.label}:
                  </>
                ) : (
                  <>
                    Recorded at{' '}
                    <span className="font-bold text-slate-800 dark:text-slate-200">
                      {pillModal.btn && milestones[pillModal.btn.id]
                        ? formatTime(milestones[pillModal.btn.id])
                        : '—'}
                    </span>
                  </>
                )}
              </p>

              {!pickingManualTime ? (
                <div className="flex flex-col gap-2.5 w-full mt-2">
                  <button
                    type="button"
                    onClick={handleSetCurrentTime}
                    className="w-full py-3.5 px-4 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-black text-sm sm:text-base flex items-center justify-center gap-2 shadow-sm shadow-indigo-500/20 transition-all active:scale-95 touch-manipulation"
                  >
                    <Clock size={18} />
                    <span>Set to Current Time</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setFutureError('');
                      setPickingManualTime(true);
                    }}
                    className="w-full py-3.5 px-4 rounded-2xl bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/60 dark:hover:bg-indigo-900/50 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800/70 font-extrabold text-sm sm:text-base flex items-center justify-center gap-2 transition-all active:scale-95 touch-manipulation"
                  >
                    <CalendarClock size={18} />
                    <span>Set to Manual Time</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleSetBlank}
                    className="w-full py-3.5 px-4 rounded-2xl bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/50 dark:hover:bg-rose-900/40 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-800/60 font-extrabold text-sm sm:text-base flex items-center justify-center gap-2 transition-all active:scale-95 touch-manipulation"
                  >
                    <Eraser size={18} />
                    <span>Set to Blank</span>
                  </button>

                  <button
                    type="button"
                    onClick={closeModal}
                    className="w-full py-3 rounded-2xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 font-bold text-sm flex items-center justify-center gap-1.5 transition-all"
                  >
                    <X size={16} />
                    <span>Cancel</span>
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSaveManualTime} className="w-full mt-1 space-y-3 text-left">
                  <div className="grid grid-cols-2 gap-2.5 w-full">
                    <div className="min-w-0">
                      <label
                        htmlFor="milestone-manual-date"
                        className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5"
                      >
                        Date
                      </label>
                      <div className="relative h-12 rounded-2xl bg-slate-50 dark:bg-slate-950/90 border border-slate-200 dark:border-slate-800 focus-within:ring-2 focus-within:ring-indigo-500 focus-within:border-indigo-500 transition-all overflow-hidden">
                        <div className="pointer-events-none flex items-center justify-center gap-1.5 h-full px-2.5 text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                          <Calendar size={15} className="shrink-0 text-indigo-500 dark:text-indigo-400" />
                          <span className="truncate">{formatDisplayDate(dateInput)}</span>
                        </div>
                        <input
                          id="milestone-manual-date"
                          type="date"
                          max={todayDateStr}
                          value={dateInput}
                          onChange={(e) => {
                            setDateInput(e.target.value);
                            if (futureError) setFutureError('');
                          }}
                          required
                          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                        />
                      </div>
                    </div>

                    <div className="min-w-0">
                      <label
                        htmlFor="milestone-manual-time"
                        className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5"
                      >
                        Time
                      </label>
                      <div className="relative h-12 rounded-2xl bg-slate-50 dark:bg-slate-950/90 border border-slate-200 dark:border-slate-800 focus-within:ring-2 focus-within:ring-indigo-500 focus-within:border-indigo-500 transition-all overflow-hidden">
                        <div className="pointer-events-none flex items-center justify-center gap-1.5 h-full px-2.5 text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                          <Clock size={15} className="shrink-0 text-indigo-500 dark:text-indigo-400" />
                          <span className="truncate">{formatDisplayTime(timeInput)}</span>
                        </div>
                        <input
                          id="milestone-manual-time"
                          type="time"
                          value={timeInput}
                          onChange={(e) => {
                            setTimeInput(e.target.value);
                            if (futureError) setFutureError('');
                          }}
                          required
                          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                        />
                      </div>
                    </div>
                  </div>

                  {futureError && (
                    <p className="text-xs font-bold text-rose-600 dark:text-rose-400">
                      {futureError}
                    </p>
                  )}

                  <button
                    type="submit"
                    className="w-full py-3.5 px-4 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-sm sm:text-base flex items-center justify-center gap-2 shadow-sm shadow-emerald-500/20 transition-all active:scale-95 touch-manipulation"
                  >
                    <Check size={18} />
                    <span>Save Time</span>
                  </button>

                  {!pillModal.isNewAfterBodyOut ? (
                    <button
                      type="button"
                      onClick={() => {
                        setFutureError('');
                        setPickingManualTime(false);
                      }}
                      className="w-full py-3 rounded-2xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 font-bold text-sm transition-all"
                    >
                      Back to Options
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={closeModal}
                      className="w-full py-3 rounded-2xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 font-bold text-sm transition-all"
                    >
                      Cancel
                    </button>
                  )}
                </form>
              )}
            </div>
          </div>
        </div>,
        document.body
      )}
    </>
  );
};