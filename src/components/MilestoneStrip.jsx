import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { useAppContext } from '../context/AppProvider';
import { Clock, Eraser, CalendarClock, Check, X } from 'lucide-react';

function toDateTimeLocalValue(ts) {
  const d = new Date(ts || Date.now());
  const pad = (n) => String(n).padStart(2, '0');
  const year = d.getFullYear();
  const month = pad(d.getMonth() + 1);
  const day = pad(d.getDate());
  const hours = pad(d.getHours());
  const minutes = pad(d.getMinutes());
  return `${year}-${month}-${day}T${hours}:${minutes}`;
}

export const MilestoneStrip = ({ keys }) => {
  const { milestones, setMilestoneTime } = useAppContext();
  const [pillModal, setPillModal] = useState({ isOpen: false, btn: null });
  const [pickingManualTime, setPickingManualTime] = useState(false);
  const [manualInput, setManualInput] = useState('');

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

  const closeModal = () => {
    setPillModal({ isOpen: false, btn: null });
    setPickingManualTime(false);
    setManualInput('');
  };

  const handlePillClick = (btn) => {
    const existingTs = milestones[btn.id];
    if (existingTs) {
      setManualInput(toDateTimeLocalValue(existingTs));
      setPickingManualTime(false);
      setPillModal({ isOpen: true, btn });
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
    if (!pillModal.btn || !manualInput) return;
    const parsed = new Date(manualInput).getTime();
    if (!Number.isNaN(parsed)) {
      setMilestoneTime(pillModal.btn.id, parsed);
      closeModal();
    }
  };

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
          className="fixed inset-0 z-[1000] flex items-center justify-center p-4 bg-slate-900/60 dark:bg-slate-950/80 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white dark:bg-slate-900 rounded-[2rem] p-6 sm:p-7 max-w-sm w-full shadow-2xl border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100"
          >
            <div className="flex flex-col items-center text-center gap-3">
              <div className="bg-indigo-50 dark:bg-indigo-950/70 border border-indigo-200/80 dark:border-indigo-800/60 p-3.5 rounded-full text-indigo-600 dark:text-indigo-400">
                <span className="text-2xl leading-none">{pillModal.btn?.icon}</span>
              </div>

              <h3 className="text-xl font-black text-slate-900 dark:text-white">
                {pillModal.btn?.label}
              </h3>

              <p className="text-sm text-slate-500 dark:text-slate-400 font-medium">
                Recorded at{' '}
                <span className="font-bold text-slate-800 dark:text-slate-200">
                  {pillModal.btn && milestones[pillModal.btn.id]
                    ? formatTime(milestones[pillModal.btn.id])
                    : '—'}
                </span>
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
                    onClick={() => setPickingManualTime(true)}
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
                <form onSubmit={handleSaveManualTime} className="w-full mt-2 space-y-3 text-left">
                  <div>
                    <label
                      htmlFor="milestone-manual-time"
                      className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5"
                    >
                      Custom Date & Time
                    </label>
                    <input
                      id="milestone-manual-time"
                      type="datetime-local"
                      value={manualInput}
                      onChange={(e) => setManualInput(e.target.value)}
                      required
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full py-3.5 px-4 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-sm sm:text-base flex items-center justify-center gap-2 shadow-sm shadow-emerald-500/20 transition-all active:scale-95 touch-manipulation"
                  >
                    <Check size={18} />
                    <span>Save Custom Time</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPickingManualTime(false)}
                    className="w-full py-3 rounded-2xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 font-bold text-sm transition-all"
                  >
                    Back to Options
                  </button>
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