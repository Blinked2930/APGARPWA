// src/components/MilestoneStrip.jsx
import React, { useState } from 'react';
import { useAppContext } from '../context/AppProvider';
import { MilestoneEditModal } from './MilestoneEditModal';

const MILESTONE_BUTTONS = [
  { id: 'rom', label: 'ROM', icon: '💧' },
  { id: 'crown', label: 'Crown', icon: '👑' },
  { id: 'firstCry', label: 'First Cry', icon: '🗣️' },
  { id: 'placenta', label: 'Placenta', icon: '🩸' },
];

export const MilestoneStrip = ({ keys }) => {
  const { milestones, setMilestoneTime, bodyOutTimes, recordedTimeZone } = useAppContext();
  const [modalState, setModalState] = useState({
    isOpen: false,
    btn: null,
    isNewAfterBodyOut: false,
    startInManualMode: false,
  });

  const safeMilestones = milestones || {};
  const safeBodyOutTimes = Array.isArray(bodyOutTimes) ? bodyOutTimes : [];

  const buttons = keys
    ? MILESTONE_BUTTONS.filter((b) => keys.includes(b.id))
    : MILESTONE_BUTTONS;

  const formatTime = (ts) => {
    if (!ts) return '—';
    const opts = { hour: '2-digit', minute: '2-digit' };
    if (recordedTimeZone) opts.timeZone = recordedTimeZone;
    return new Date(ts).toLocaleTimeString([], opts);
  };

  const handlePillClick = (btn) => {
    const existingTs = safeMilestones[btn.id];
    const hasBodyOut = safeBodyOutTimes.length > 0;
    const isPreBirthMilestone = btn.id === 'rom' || btn.id === 'crown';

    if (existingTs) {
      setModalState({
        isOpen: true,
        btn,
        isNewAfterBodyOut: false,
        startInManualMode: false,
      });
    } else if (hasBodyOut && isPreBirthMilestone) {
      setModalState({
        isOpen: true,
        btn,
        isNewAfterBodyOut: true,
        startInManualMode: true,
      });
    } else {
      setMilestoneTime(btn.id, Date.now());
    }
  };

  const closeModal = () => {
    setModalState({
      isOpen: false,
      btn: null,
      isNewAfterBodyOut: false,
      startInManualMode: false,
    });
  };

  const handleSave = (nextTs) => {
    if (!modalState.btn) return;
    setMilestoneTime(modalState.btn.id, nextTs);
  };

  return (
    <>
      <div className="w-full flex flex-wrap justify-center gap-2 mt-2 mb-2 px-1">
        {buttons.map((btn) => {
          const isRecorded = Boolean(safeMilestones[btn.id]);
          return (
            <button
              key={btn.id}
              type="button"
              onClick={() => handlePillClick(btn)}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-bold transition-all active:scale-95 touch-manipulation border cursor-pointer ${
                isRecorded
                  ? 'bg-emerald-50 dark:bg-emerald-900/20 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400 shadow-sm'
                  : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700/50'
              }`}
            >
              <span>{btn.icon}</span>
              <span>{btn.label}</span>
              {isRecorded && (
                <span className="ml-1 px-1.5 py-0.5 bg-emerald-100 dark:bg-emerald-900/40 rounded text-xs opacity-90">
                  {formatTime(safeMilestones[btn.id])}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <MilestoneEditModal
        isOpen={modalState.isOpen}
        milestone={modalState.btn}
        timestamp={modalState.btn ? safeMilestones[modalState.btn.id] || null : null}
        referenceMaxTs={safeBodyOutTimes[0] || null}
        isNewAfterBodyOut={modalState.isNewAfterBodyOut}
        startInManualMode={modalState.startInManualMode}
        allowClear={true}
        timeZone={recordedTimeZone}
        onClose={closeModal}
        onSave={handleSave}
      />
    </>
  );
};

export default MilestoneStrip;