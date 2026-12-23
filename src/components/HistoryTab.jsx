// src/components/HistoryTab.jsx
import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { format } from 'date-fns';
import { CalendarDays, CheckCircle2, Trash2, AlertTriangle, Edit2, Info, ChevronDown, ChevronUp, Activity } from 'lucide-react';
import { ApgarModal } from './ApgarModal';
import { MilestoneEditModal } from './MilestoneEditModal';
import { alignToHeadOut, getBirthOrderError } from '../utils/milestoneTime';
import { useAppContext } from '../context/AppProvider';
import { getApgarCategoryLabel } from '../utils/apgarLabels';

const MODAL_BACKDROP_CLASS =
  'fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-[2px]';

const MILESTONE_META = {
  rom: { id: 'rom', label: 'ROM', icon: '💧', allowClear: true },
  crown: { id: 'crown', label: 'Crowning', icon: '👑', allowClear: true },
  headOut: { id: 'headOut', label: 'Head Out', icon: '👶', allowClear: false },
  bodyOut: { id: 'bodyOut', label: 'Body Out', icon: '🍼', allowClear: true },
  firstCry: { id: 'firstCry', label: 'First Cry', icon: '🗣️', allowClear: true },
  placenta: { id: 'placenta', label: 'Placenta', icon: '🩸', allowClear: true },
};

const formatDuration = (start, end) => {
  if (!start || !end) return 'In Progress...';
  if (end < start) return '—';
  const totalSecs = Math.floor((end - start) / 1000);
  const m = Math.floor(totalSecs / 60);
  const s = totalSecs % 60;
  return `${m}m ${s}s`;
};

const getTimezoneBadge = (tz) => {
  try {
    const options = { timeZoneName: 'short' };
    if (tz) options.timeZone = tz;
    const formatted = new Date().toLocaleTimeString('en-us', options).split(' ').pop();
    return (
      <span className="text-[10px] bg-slate-200/70 dark:bg-slate-700 text-slate-600 dark:text-slate-300 rounded px-1.5 py-0.5 ml-1.5 shrink-0 whitespace-nowrap">
        {formatted}
      </span>
    );
  } catch (e) {
    return null;
  }
};

const formatTimeWithTz = (ts, tz) => {
  if (!ts) return '';
  try {
    const options = { hour: 'numeric', minute: '2-digit', second: '2-digit' };
    if (tz) options.timeZone = tz;
    return new Date(ts).toLocaleTimeString('en-us', options);
  } catch (e) {
    return format(new Date(ts), 'h:mm:ss a');
  }
};

const SessionCard = ({
  session,
  isActive,
  index,
  deleteSingleSession,
  setModalState,
  onEditScore,
  onEditMilestone,
  customApgarLabels,
}) => {
  const [expanded, setExpanded] = useState(isActive);

  const dateObj = new Date(session.deliveryStartTime);
  const dateFormatted = format(dateObj, 'MMM do, yyyy');
  const tz = session.recordedTimeZone;

  const headOutTime = formatTimeWithTz(session.deliveryStartTime, tz);
  const bodyOutMs = session.bodyOutTimes && session.bodyOutTimes.length > 0 ? session.bodyOutTimes[0] : null;
  const bodyOutTime = bodyOutMs ? formatTimeWithTz(bodyOutMs, tz) : null;
  const headToBodyDuration = bodyOutMs ? formatDuration(session.deliveryStartTime, bodyOutMs) : null;

  const m = session.milestones || {};

  const handleDelete = () => {
    setModalState({
      isOpen: true,
      type: 'danger',
      title: 'Delete Record?',
      message: 'Are you sure you want to delete this specific birth record? This cannot be undone.',
      onConfirm: () => {
        deleteSingleSession(index);
      },
    });
  };

  const renderScores = (params, interval) => {
    const s = params?.scores;
    const hasScores = s && !params?.skipped && Object.keys(s).length > 0;
    const scoreRows = hasScores
      ? [
          { id: 'appearance', val: s.appearance },
          { id: 'pulse', val: s.pulse },
          { id: 'grimace', val: s.grimace },
          { id: 'activity', val: s.activity },
          { id: 'respiration', val: s.respiration },
        ]
      : [];

    return (
      <div
        className="flex flex-col gap-0.5 mt-3 w-full text-[11px] text-slate-600 dark:text-slate-300 bg-white/60 dark:bg-slate-800/80 p-3 rounded-xl shadow-inner border border-slate-100 dark:border-slate-700 cursor-default"
        onClick={(e) => e.stopPropagation()}
      >
        {hasScores ? (
          scoreRows.map((row, rIdx) => (
            <div
              key={row.id}
              className={`flex justify-between w-full gap-2 ${
                rIdx < scoreRows.length - 1
                  ? 'border-b border-slate-100 dark:border-slate-700/50 pb-0.5'
                  : 'pt-0.5 mb-2'
              }`}
            >
              <span>{getApgarCategoryLabel(row.id, customApgarLabels)}:</span>
              <span className="font-black shrink-0">{row.val ?? '-'}</span>
            </div>
          ))
        ) : (
          <div className="text-center font-bold text-slate-400 py-2 mb-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
            No scores recorded
          </div>
        )}

        {!isActive && (
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onEditScore(interval, session, index);
            }}
            className="mt-2 flex items-center justify-center gap-1.5 py-2.5 bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-100 transition-colors rounded-xl font-black uppercase tracking-wider text-[11px] w-full active:scale-95 cursor-pointer"
          >
            <Edit2 size={14} /> {hasScores ? `Edit ${interval}-Min` : `Add ${interval}-Min`}
          </button>
        )}
      </div>
    );
  };

  const formatScoreTitle = (params) => {
    if (!params) return '?';
    if (params.skipped) return 'Skipped';
    if (params.inProgress) return 'In Progress';
    return `${params.total ?? '?'}/10`;
  };

  const renderMilestonePill = (fieldKey) => {
    const meta = MILESTONE_META[fieldKey];
    const ts =
      fieldKey === 'headOut'
        ? session.deliveryStartTime
        : fieldKey === 'bodyOut'
          ? bodyOutMs
          : m[fieldKey] || null;
    const hasValue = Boolean(ts);

    const pillContent = (
      <div
        className={`flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border transition-colors ${
          hasValue
            ? 'bg-emerald-50/80 hover:bg-emerald-100/80 dark:bg-emerald-900/10 dark:hover:bg-emerald-900/20 border-emerald-100/60 dark:border-emerald-800/40'
            : 'bg-slate-50/90 hover:bg-slate-100 dark:bg-slate-900/40 dark:hover:bg-slate-800/70 border-dashed border-slate-200 dark:border-slate-700'
        }`}
      >
        <span
          className={`text-[10px] sm:text-[11px] font-bold uppercase tracking-widest flex items-center gap-1.5 shrink-0 whitespace-nowrap ${
            hasValue
              ? 'text-emerald-700 dark:text-emerald-400'
              : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          <span className="text-sm">{meta.icon}</span> {meta.label}
        </span>
        <span className="text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-300 flex items-center shrink-0 whitespace-nowrap">
          {hasValue ? (
            <>
              {formatTimeWithTz(ts, tz)} {getTimezoneBadge(tz)}
            </>
          ) : (
            <span className="text-slate-400 dark:text-slate-500 font-bold">—</span>
          )}
        </span>
      </div>
    );

    if (isActive) {
      return <div key={fieldKey}>{pillContent}</div>;
    }

    return (
      <button
        key={fieldKey}
        type="button"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          onEditMilestone(fieldKey, session, index);
        }}
        className="w-full text-left active:scale-[0.99] transition-transform touch-manipulation cursor-pointer"
      >
        {pillContent}
      </button>
    );
  };

  let cardStyles = 'bg-white border-slate-100 dark:bg-slate-800 dark:border-slate-700';
  if (isActive) {
    cardStyles =
      'bg-indigo-50/30 border-indigo-200 shadow-indigo-500/10 shadow-lg dark:bg-indigo-900/10 dark:border-indigo-800/50';
  }

  const visibleScoreIntervals = [
    { iv: 1, params: session.apgar1MinParams, color: 'text-violet-600 dark:text-violet-400' },
    { iv: 5, params: session.apgar5MinParams, color: 'text-sky-600 dark:text-sky-400' },
    ...[
      { iv: 10, params: session.apgar10MinParams, color: 'text-emerald-600 dark:text-emerald-400' },
      { iv: 15, params: session.apgar15MinParams, color: 'text-amber-600 dark:text-amber-400' },
      { iv: 20, params: session.apgar20MinParams, color: 'text-rose-600 dark:text-rose-400' },
    ].filter((item) => Boolean(item.params)),
  ];

  return (
    <div className={`p-4 sm:p-6 rounded-[2rem] shadow-sm border-2 ${cardStyles} mb-4 relative overflow-visible group`}>
      {isActive && (
        <div className="absolute top-0 right-0 bg-indigo-500 text-white text-[10px] font-bold px-3 py-1 rounded-bl-xl rounded-tr-[1.85rem] flex items-center gap-1.5 uppercase tracking-wider shadow-sm">
          <Activity size={12} className="animate-pulse" /> Live Recording
        </div>
      )}

      <div className="flex justify-between items-center mb-4 mt-1">
        <div className="font-black text-xl sm:text-2xl text-slate-800 dark:text-slate-100">{dateFormatted}</div>

        {!isActive && (
          <button
            type="button"
            onClick={handleDelete}
            className="p-2 sm:p-2.5 bg-slate-50 hover:bg-rose-50 text-slate-400 hover:text-rose-600 dark:bg-slate-900/50 dark:hover:bg-rose-900/50 rounded-xl transition-colors border border-slate-100 dark:border-slate-700 cursor-pointer"
            title="Delete Session"
          >
            <Trash2 size={16} />
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-2.5">
        {renderMilestonePill('rom')}
        {renderMilestonePill('crown')}
      </div>

      {isActive ? (
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-2.5 gap-2.5 bg-slate-50/70 dark:bg-slate-900/30 p-3.5 rounded-2xl border border-slate-100 dark:border-slate-700/70">
          <div className="flex flex-col gap-1.5 w-full sm:w-auto">
            <div className="flex items-center justify-between sm:justify-start sm:gap-3">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-widest whitespace-nowrap">Head Out:</span>
              <span className="text-sm text-slate-700 dark:text-slate-300 font-semibold flex items-center whitespace-nowrap">
                {headOutTime} {getTimezoneBadge(tz)}
              </span>
            </div>
            {bodyOutTime && (
              <div className="flex items-center justify-between sm:justify-start sm:gap-3">
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-widest whitespace-nowrap">Body Out:</span>
                <span className="text-sm text-slate-700 dark:text-slate-300 font-semibold flex items-center gap-2 whitespace-nowrap">
                  <span>{bodyOutTime} {getTimezoneBadge(tz)}</span>
                  <span className="bg-rose-100 dark:bg-rose-900/30 text-rose-500 text-[10px] px-1.5 py-0.5 rounded-md">
                    +{headToBodyDuration}
                  </span>
                </span>
              </div>
            )}
          </div>

          <div className="flex sm:flex-col items-center sm:items-end justify-between w-full sm:w-auto pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-200/60 dark:border-slate-700/60">
            <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest whitespace-nowrap">Total Delivery</div>
            <div className="font-black text-lg sm:text-xl text-indigo-500 whitespace-nowrap">
              {formatDuration(session.deliveryStartTime, session.apgar5MinParams?.timeCompleted)}
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-2.5 mb-2.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onEditMilestone('headOut', session, index);
              }}
              className="flex items-center justify-between gap-3 bg-slate-50 hover:bg-slate-100 dark:bg-slate-900/40 dark:hover:bg-slate-800/70 px-3.5 py-2.5 rounded-xl border border-slate-200/70 dark:border-slate-700 text-left transition-colors cursor-pointer"
            >
              <span className="text-[10px] sm:text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest flex items-center gap-1.5 shrink-0 whitespace-nowrap">
                <span className="text-sm">{MILESTONE_META.headOut.icon}</span> Head Out
              </span>
              <span className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 font-semibold flex items-center shrink-0 whitespace-nowrap">
                {headOutTime} {getTimezoneBadge(tz)}
              </span>
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onEditMilestone('bodyOut', session, index);
              }}
              className="flex items-center justify-between gap-3 bg-rose-50/75 hover:bg-rose-100/75 dark:bg-rose-900/15 dark:hover:bg-rose-900/25 px-3.5 py-2.5 rounded-xl border border-rose-200/70 dark:border-rose-800/40 text-left transition-colors cursor-pointer"
            >
              <span className="text-[10px] sm:text-[11px] font-bold text-rose-600 dark:text-rose-400 uppercase tracking-widest flex items-center gap-1.5 shrink-0 whitespace-nowrap">
                <span className="text-sm">{MILESTONE_META.bodyOut.icon}</span> Body Out
              </span>
              <span className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 font-semibold flex items-center gap-1.5 shrink-0 whitespace-nowrap">
                {bodyOutTime ? (
                  <>
                    <span>{bodyOutTime}</span>
                    {headToBodyDuration && (
                      <span className="bg-rose-100 dark:bg-rose-900/40 text-rose-600 dark:text-rose-300 text-[10px] px-1.5 py-0.5 rounded-md font-bold">
                        +{headToBodyDuration}
                      </span>
                    )}
                  </>
                ) : (
                  <span className="text-slate-400 dark:text-slate-500 font-bold">—</span>
                )}
              </span>
            </button>
          </div>

          <div className="flex items-center justify-between bg-slate-50 dark:bg-slate-900/40 px-4 py-3 rounded-2xl border border-slate-100 dark:border-slate-700">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-widest whitespace-nowrap">
              Total Delivery
            </span>
            <span className="font-black text-lg sm:text-xl text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
              {formatDuration(session.deliveryStartTime, session.apgar5MinParams?.timeCompleted)}
            </span>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-4">
        {renderMilestonePill('firstCry')}
        {renderMilestonePill('placenta')}
      </div>

      <div className="w-full border-b border-slate-100 dark:border-slate-700/50 mb-4" />

      <div
        className="grid grid-cols-1 sm:grid-cols-2 gap-3 cursor-pointer"
        onClick={() => setExpanded(!expanded)}
      >
        {visibleScoreIntervals.map(({ iv, params, color }) => (
          <div
            key={iv}
            className="bg-slate-50 dark:bg-slate-900/50 rounded-2xl p-4 sm:p-5 flex flex-col justify-start items-center h-full hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors border border-slate-100 dark:border-slate-700 relative"
          >
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">{iv}-Min Score</span>
            <span
              className={`text-2xl sm:text-3xl font-black ${
                params?.inProgress ? 'text-amber-500' : params?.skipped ? 'text-slate-400' : color
              }`}
            >
              {formatScoreTitle(params)}
            </span>

            {!expanded && (
              <span className="text-[9px] text-slate-400 mt-2 uppercase tracking-widest bg-slate-200/50 dark:bg-slate-800 px-2 py-1 rounded-full flex items-center gap-1">
                <ChevronDown size={10} /> {params?.skipped || !params ? 'Tap to add' : 'Tap for details'}
              </span>
            )}
            {expanded && (
              <span className="text-[9px] text-slate-400 mt-2 uppercase tracking-widest bg-slate-200/50 dark:bg-slate-800 px-2 py-1 rounded-full flex items-center gap-1">
                <ChevronUp size={10} /> Close
              </span>
            )}

            {expanded && renderScores(params, iv)}
          </div>
        ))}
      </div>
    </div>
  );
};

export const HistoryTab = () => {
  const {
    deliveryStartTime,
    bodyOutTimes,
    apgar1MinParams,
    apgar5MinParams,
    apgar10MinParams,
    apgar15MinParams,
    apgar20MinParams,
    milestones,
    recordedTimeZone,
    customApgarLabels,
  } = useAppContext();

  const [modalState, setModalState] = useState({ isOpen: false, type: '', title: '', message: '', onConfirm: null });
  const [editApgarModal, setEditApgarModal] = useState({ isOpen: false, interval: null, session: null, index: null });
  const [milestoneModal, setMilestoneModal] = useState({ isOpen: false, fieldKey: null, session: null, index: null });

  const [historyList, setHistoryList] = useState(() => {
    const saved = localStorage.getItem('localBirthHistory');
    return saved ? JSON.parse(saved) : [];
  });

  useEffect(() => {
    localStorage.setItem('localBirthHistory', JSON.stringify(historyList));
  }, [historyList]);

  const activeSession = deliveryStartTime
    ? {
        deliveryStartTime,
        bodyOutTimes,
        apgar1MinParams,
        apgar5MinParams,
        apgar10MinParams,
        apgar15MinParams,
        apgar20MinParams,
        milestones,
        recordedTimeZone,
      }
    : null;

  const handleDeleteAll = () => {
    setModalState({
      isOpen: true,
      type: 'danger',
      title: 'Clear History?',
      message: 'This will permanently delete all recorded birth sessions from this device. This cannot be undone.',
      onConfirm: () => {
        setHistoryList([]);
      },
    });
  };

  const executeModalConfirm = () => {
    if (modalState.onConfirm) modalState.onConfirm();
    setModalState({ isOpen: false });
  };

  const deleteSingleSession = (index) => {
    const newList = [...historyList];
    newList.splice(index, 1);
    setHistoryList(newList);
  };

  const openHistoricalApgarEdit = (interval, session, index) => {
    setEditApgarModal({ isOpen: true, interval, session, index });
  };

  const openMilestoneEdit = (fieldKey, session, index) => {
    setMilestoneModal({ isOpen: true, fieldKey, session, index });
  };

  const handleHistoricalApgarSave = (interval, scoreData) => {
    const newList = [...historyList];
    const sessionToUpdate = { ...newList[editApgarModal.index] };
    if (interval === 1) sessionToUpdate.apgar1MinParams = scoreData;
    else if (interval === 5) sessionToUpdate.apgar5MinParams = scoreData;
    else if (interval === 10) sessionToUpdate.apgar10MinParams = scoreData;
    else if (interval === 15) sessionToUpdate.apgar15MinParams = scoreData;
    else if (interval === 20) sessionToUpdate.apgar20MinParams = scoreData;
    newList[editApgarModal.index] = sessionToUpdate;
    setHistoryList(newList);
    setEditApgarModal({ isOpen: false });
  };

  const handleMilestoneSave = (nextTs) => {
    const { fieldKey, index } = milestoneModal;
    if (fieldKey == null || index == null || !historyList[index]) return;

    const newList = [...historyList];
    const sessionToUpdate = { ...newList[index] };
    const existingMilestones = sessionToUpdate.milestones || {};
    const existingBodyOut = Array.isArray(sessionToUpdate.bodyOutTimes) ? sessionToUpdate.bodyOutTimes : [];

    if (fieldKey === 'headOut') {
      sessionToUpdate.deliveryStartTime = nextTs || sessionToUpdate.deliveryStartTime;
    } else if (fieldKey === 'bodyOut') {
      const rest = existingBodyOut.slice(1);
      sessionToUpdate.bodyOutTimes = nextTs
        ? [alignToHeadOut('bodyOut', nextTs, sessionToUpdate.deliveryStartTime), ...rest]
        : rest;
    } else {
      sessionToUpdate.milestones = {
        ...existingMilestones,
        [fieldKey]: nextTs,
      };
    }

    newList[index] = sessionToUpdate;
    setHistoryList(newList);
  };

  const activeMilestoneMeta = milestoneModal.fieldKey ? MILESTONE_META[milestoneModal.fieldKey] : null;
  const activeMilestoneSession = milestoneModal.session;
  const activeMilestoneTs = (() => {
    if (!activeMilestoneSession || !milestoneModal.fieldKey) return null;
    if (milestoneModal.fieldKey === 'headOut') return activeMilestoneSession.deliveryStartTime;
    if (milestoneModal.fieldKey === 'bodyOut') return activeMilestoneSession.bodyOutTimes?.[0] || null;
    return activeMilestoneSession.milestones?.[milestoneModal.fieldKey] || null;
  })();

  return (
    <div className="w-full max-w-2xl mx-auto p-4 sm:p-6 pb-32">
      <div className="mb-6 sm:mb-8 flex items-center justify-between">
        <h2 className="text-2xl sm:text-3xl font-black text-slate-800 dark:text-white flex items-center gap-3">
          <CalendarDays className="text-indigo-500" size={28} />
          History
        </h2>
        <div className="flex items-center gap-2 sm:gap-3">
          <div className="flex items-center gap-1.5 text-[10px] sm:text-xs font-bold text-slate-500 bg-slate-100 dark:bg-slate-800 px-3 py-1.5 rounded-full border border-transparent">
            <CheckCircle2 size={14} className="text-emerald-500" /> Device Saved
          </div>

          {historyList.length > 0 && (
            <button
              type="button"
              onClick={handleDeleteAll}
              className="bg-rose-50 text-rose-600 dark:bg-rose-900/20 dark:text-rose-400 p-2 sm:p-2.5 rounded-xl hover:bg-rose-100 dark:hover:bg-rose-900/40 transition-colors border border-rose-100 dark:border-rose-900/50 cursor-pointer"
            >
              <Trash2 size={16} />
            </button>
          )}
        </div>
      </div>

      {modalState.isOpen && typeof document !== 'undefined' && createPortal(
        <div className={MODAL_BACKDROP_CLASS}>
          <div className="bg-white dark:bg-slate-900 rounded-[2rem] p-6 sm:p-8 max-w-sm w-full shadow-2xl relative overflow-hidden border border-slate-100 dark:border-slate-800">
            <div className="flex flex-col items-center text-center gap-3 sm:gap-4 relative z-10">
              {modalState.type === 'danger' ? (
                <div className="bg-rose-100 dark:bg-rose-900/30 p-3 sm:p-4 rounded-full text-rose-500 dark:text-rose-400 mb-2">
                  <AlertTriangle size={32} strokeWidth={2.5} />
                </div>
              ) : (
                <div className="bg-indigo-100 dark:bg-indigo-900/30 p-3 sm:p-4 rounded-full text-indigo-500 dark:text-indigo-400 mb-2">
                  <Info size={32} strokeWidth={2.5} />
                </div>
              )}

              <h3 className="text-xl sm:text-2xl font-black text-slate-800 dark:text-slate-100">{modalState.title}</h3>
              <p className="text-sm text-slate-500 dark:text-slate-400 font-medium mb-2 sm:mb-4">{modalState.message}</p>

              <div className="flex flex-col gap-2.5 w-full">
                {modalState.type === 'danger' ? (
                  <>
                    <button
                      type="button"
                      onClick={executeModalConfirm}
                      className="w-full py-3.5 rounded-xl bg-rose-500 hover:bg-rose-600 text-white font-black text-base shadow-lg shadow-rose-500/30 transition-all active:scale-95 touch-manipulation cursor-pointer"
                    >
                      Yes, Delete
                    </button>
                    <button
                      type="button"
                      onClick={() => setModalState({ isOpen: false })}
                      className="w-full py-3.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 font-bold transition-all cursor-pointer"
                    >
                      Cancel
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => setModalState({ isOpen: false })}
                    className="w-full py-3.5 rounded-xl bg-indigo-500 hover:bg-indigo-600 text-white font-black text-base shadow-lg shadow-indigo-500/30 transition-all active:scale-95 touch-manipulation cursor-pointer"
                  >
                    Got it
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}

      <MilestoneEditModal
        isOpen={Boolean(milestoneModal.isOpen && activeMilestoneMeta)}
        milestone={activeMilestoneMeta}
        timestamp={activeMilestoneTs}
        referenceMaxTs={activeMilestoneSession?.bodyOutTimes?.[0] || null}
        allowClear={activeMilestoneMeta?.allowClear ?? true}
        timeZone={activeMilestoneSession?.recordedTimeZone}
        validate={(ts) =>
          getBirthOrderError(
            milestoneModal.fieldKey,
            ts,
            activeMilestoneSession?.deliveryStartTime,
            activeMilestoneSession?.bodyOutTimes?.[0]
          )
        }
        onClose={() => setMilestoneModal({ isOpen: false, fieldKey: null, session: null, index: null })}
        onSave={handleMilestoneSave}
      />

      {editApgarModal.isOpen && (
        <ApgarModal
          interval={editApgarModal.interval}
          historicalSession={editApgarModal.session}
          onHistoricalSave={handleHistoricalApgarSave}
          onClose={() => setEditApgarModal({ isOpen: false })}
        />
      )}

      {activeSession && (
        <div className="mb-4 sm:mb-6">
          <SessionCard
            key="active-session"
            session={activeSession}
            isActive={true}
            index={-1}
            deleteSingleSession={deleteSingleSession}
            setModalState={setModalState}
            onEditScore={openHistoricalApgarEdit}
            onEditMilestone={openMilestoneEdit}
            customApgarLabels={customApgarLabels}
          />
        </div>
      )}

      {historyList.length === 0 && !activeSession ? (
        <div className="text-center p-8 sm:p-12 bg-slate-50 dark:bg-slate-800/50 rounded-[2.5rem] border border-slate-100 dark:border-slate-800 mt-4">
          <CheckCircle2 size={40} className="text-slate-300 mx-auto mb-3" />
          <p className="font-bold text-sm text-slate-500">No birth sessions recorded yet.</p>
        </div>
      ) : (
        <div>
          {historyList.map((s, i) => (
            <SessionCard
              key={s.id || i}
              session={s}
              isActive={false}
              index={i}
              deleteSingleSession={deleteSingleSession}
              setModalState={setModalState}
              onEditScore={openHistoricalApgarEdit}
              onEditMilestone={openMilestoneEdit}
              customApgarLabels={customApgarLabels}
            />
          ))}
        </div>
      )}
    </div>
  );
};