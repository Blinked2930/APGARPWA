import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { useAppContext } from '../context/AppProvider';
import { Clock, Eraser, X } from 'lucide-react';

export const MilestoneStrip = ({ keys }) => {
  const { milestones, setMilestoneTime } = useAppContext();
  const [pillModal, setPillModal] = useState({ isOpen: false, btn: null });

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

  const handlePillClick = (btn) => {
    const isRecorded = !!milestones[btn.id];
    if (isRecorded) {
      setPillModal({ isOpen: true, btn });
    } else {
      setMilestoneTime(btn.id, Date.now());
    }
  };

  const handleSetBlank = () => {
    if (pillModal.btn) {
      setMilestoneTime(pillModal.btn.id, null);
    }
    setPillModal({ isOpen: false, btn: null });
  };

  const handleSetCurrentTime = () => {
    if (pillModal.btn) {
      setMilestoneTime(pillModal.btn.id, Date.now());
    }
    setPillModal({ isOpen: false, btn: null });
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
          onClick={() => setPillModal({ isOpen: false, btn: null })}
          className="fixed inset-0 z-[1000] flex items-center justify-center p-4 bg-slate-900/60 dark:bg-slate-950/80 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white dark:bg-slate-900 rounded-[2rem] p-6 sm:p-7 max-w-sm w-full shadow-2xl border border-slate-200/80 dark:border-slate-800"
          >
            <div className="flex flex-col items-center text-center gap-3">
              <div className="bg-indigo-100 dark:bg-indigo-900/30 p-3.5 rounded-full text-indigo-600 dark:text-indigo-400">
                <span className="text-2xl leading-none">{pillModal.btn?.icon}</span>
              </div>

              <h3 className="text-xl font-black text-slate-800 dark:text-slate-100">
                Update {pillModal.btn?.label}?
              </h3>

              <p className="text-sm text-slate-500 dark:text-slate-400 font-medium">
                Currently set to{' '}
                <span className="font-bold text-slate-700 dark:text-slate-200">
                  {pillModal.btn && milestones[pillModal.btn.id]
                    ? formatTime(milestones[pillModal.btn.id])
                    : '—'}
                </span>
                . Choose how you want to update it:
              </p>

              <div className="flex flex-col gap-2.5 w-full mt-2">
                <button
                  onClick={handleSetCurrentTime}
                  className="w-full py-3.5 px-4 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-black text-sm sm:text-base flex items-center justify-center gap-2 shadow-md shadow-indigo-500/20 transition-all active:scale-95 touch-manipulation"
                >
                  <Clock size={18} />
                  <span>Set to Current Time</span>
                </button>

                <button
                  onClick={handleSetBlank}
                  className="w-full py-3.5 px-4 rounded-2xl bg-rose-500 hover:bg-rose-600 text-white font-black text-sm sm:text-base flex items-center justify-center gap-2 shadow-md shadow-rose-500/20 transition-all active:scale-95 touch-manipulation"
                >
                  <Eraser size={18} />
                  <span>Set to Blank</span>
                </button>

                <button
                  onClick={() => setPillModal({ isOpen: false, btn: null })}
                  className="w-full py-3 rounded-2xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 font-bold text-sm flex items-center justify-center gap-1.5 transition-all"
                >
                  <X size={16} />
                  <span>Cancel</span>
                </button>
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}
    </>
  );
};