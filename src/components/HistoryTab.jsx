// src/components/HistoryTab.jsx
import React, { useState, useEffect, useLayoutEffect } from 'react';
import { createPortal } from 'react-dom';
import { format } from "date-fns";
import { CalendarDays, CheckCircle2, Trash2, AlertTriangle, Edit2, Info, Clock, ChevronDown, ChevronUp, Activity, Droplets } from "lucide-react";
import { ApgarModal } from './ApgarModal';
import { useAppContext } from '../context/AppProvider';
import { getApgarCategoryLabel } from '../utils/apgarLabels';

const MODAL_BACKDROP_CLASS =
  'fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-[2px]';

const formatDuration = (start, end) => {
  if (!start || !end) return 'In Progress...';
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
    return <span className="text-[10px] bg-slate-200/50 dark:bg-slate-700 text-slate-500 rounded px-1 ml-1">{formatted}</span>;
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
    return format(new Date(ts), "h:mm:ss a");
  }
};

const toDatetimeLocal = (timestamp) => {
  if (!timestamp) return '';
  const date = new Date(timestamp);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};

const fromDatetimeLocal = (str) => {
  if (!str) return null;
  const parsed = new Date(str).getTime();
  return Number.isNaN(parsed) ? null : parsed;
};

const AnchoredActionWarning = ({ warning, onClose }) => {
  const [pos, setPos] = useState({ top: 80, left: 16, width: 320 });

  useLayoutEffect(() => {
    if (!warning) return;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const cardWidth = Math.min(340, vw - 24);
    const estimatedHeight = 152;

    if (warning.anchorEl && typeof warning.anchorEl.getBoundingClientRect === 'function') {
      const rect = warning.anchorEl.getBoundingClientRect();
      let left = rect.left + rect.width / 2 - cardWidth / 2;
      left = Math.max(12, Math.min(left, vw - cardWidth - 12));

      let top = rect.top - estimatedHeight / 2;
      if (top < 12) {
        top = Math.min(rect.bottom + 8, vh - estimatedHeight - 12);
      } else {
        top = Math.min(top, vh - estimatedHeight - 12);
      }
      setPos({ top, left, width: cardWidth });
    } else {
      setPos({
        top: Math.max(12, (vh - estimatedHeight) / 2),
        left: Math.max(12, (vw - cardWidth) / 2),
        width: cardWidth,
      });
    }
  }, [warning]);

  if (!warning || typeof document === 'undefined') return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[10000] bg-slate-950/35"
      onClick={onClose}
    >
      <div
        style={{ top: `${pos.top}px`, left: `${pos.left}px`, width: `${pos.width}px` }}
        onClick={(e) => e.stopPropagation()}
        className="fixed z-[10001] p-4 rounded-2xl bg-amber-50 dark:bg-stone-900 border-2 border-amber-400 dark:border-amber-600 shadow-2xl"
      >
        <div className="flex items-start gap-2.5">
          <AlertTriangle size={18} className="text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
          <div className="text-xs text-amber-950 dark:text-amber-100 font-bold leading-relaxed flex-1">
            <div>
              {warning.label} already has data.{' '}
              {warning.actionType === 'now' ? 'Overwrite with Now?' : 'Clear this timestamp?'}
            </div>
            <div className="flex items-center gap-2 mt-3">
              <button
                type="button"
                onClick={warning.onConfirm}
                className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-black text-[11px] cursor-pointer"
              >
                {warning.actionType === 'now' ? 'Set to Now' : 'Clear'}
              </button>
              <button
                type="button"
                onClick={onClose}
                className="px-3 py-1.5 rounded-lg bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 font-bold text-[11px] cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};

const EditSessionModal = ({ session, onClose, onSave }) => {
  const existingMilestones = session.milestones || {};
  const nowLocal = toDatetimeLocal(Date.now());

  const initialValues = {
    headOut: toDatetimeLocal(session.deliveryStartTime),
    bodyOut: session.bodyOutTimes?.[0] ? toDatetimeLocal(session.bodyOutTimes[0]) : '',
    rom: toDatetimeLocal(existingMilestones.rom),
    crown: toDatetimeLocal(existingMilestones.crown),
    firstCry: toDatetimeLocal(existingMilestones.firstCry),
    placenta: toDatetimeLocal(existingMilestones.placenta),
  };

  const [headOut, setHeadOut] = useState(initialValues.headOut || nowLocal);
  const [bodyOut, setBodyOut] = useState(initialValues.bodyOut || nowLocal);
  const [rom, setRom] = useState(initialValues.rom || nowLocal);
  const [crown, setCrown] = useState(initialValues.crown || nowLocal);
  const [firstCry, setFirstCry] = useState(initialValues.firstCry || nowLocal);
  const [placenta, setPlacenta] = useState(initialValues.placenta || nowLocal);

  const [touchedFields, setTouchedFields] = useState({});
  const [pendingWarning, setPendingWarning] = useState(null);

  const applyAction = (fieldKey, actionType, setter) => {
    if (actionType === 'now') {
      setter(toDatetimeLocal(Date.now()));
    } else if (actionType === 'clear') {
      setter('');
    }
    setTouchedFields((prev) => ({ ...prev, [fieldKey]: true }));
  };

  const handleFieldAction = (e, fieldKey, label, actionType, currentValue, setter) => {
    const anchorEl = e?.currentTarget || null;
    const wasInitiallyEmpty = !initialValues[fieldKey];
    const hasExistingData =
      Boolean(currentValue && String(currentValue).trim().length > 0) &&
      (!wasInitiallyEmpty || Boolean(touchedFields[fieldKey]));

    if (hasExistingData) {
      setPendingWarning({
        label,
        actionType,
        anchorEl,
        onConfirm: () => {
          applyAction(fieldKey, actionType, setter);
          setPendingWarning(null);
        },
      });
      return;
    }
    applyAction(fieldKey, actionType, setter);
  };

  const handleSubmit = () => {
    const updatedSession = {
      ...session,
      deliveryStartTime: fromDatetimeLocal(headOut) || session.deliveryStartTime,
      bodyOutTimes: bodyOut ? [fromDatetimeLocal(bodyOut)] : [],
      milestones: {
        ...existingMilestones,
        rom: fromDatetimeLocal(rom),
        crown: fromDatetimeLocal(crown),
        firstCry: fromDatetimeLocal(firstCry),
        placenta: fromDatetimeLocal(placenta),
      },
    };
    onSave(updatedSession);
  };

  const renderTimestampField = (fieldKey, label, value, setter, allowClear = true) => (
    <div>
      <div className="flex items-center justify-between mb-1.5">
        <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest">{label}</label>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={(e) => handleFieldAction(e, fieldKey, label, 'now', value, setter)}
            className="px-2 py-0.5 rounded-md bg-indigo-50 dark:bg-indigo-950/70 text-indigo-600 dark:text-indigo-300 text-[11px] font-extrabold hover:bg-indigo-100 dark:hover:bg-indigo-900/70 transition-colors cursor-pointer"
          >
            Now
          </button>
          {allowClear && (
            <button
              type="button"
              onClick={(e) => handleFieldAction(e, fieldKey, label, 'clear', value, setter)}
              className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-300 text-[11px] font-bold hover:text-rose-600 dark:hover:text-rose-400 transition-colors cursor-pointer"
            >
              Clear
            </button>
          )}
        </div>
      </div>
      <input
        type="datetime-local"
        value={value}
        onChange={(e) => {
          setter(e.target.value);
          setTouchedFields((prev) => ({ ...prev, [fieldKey]: true }));
        }}
        className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-3.5 text-slate-800 dark:text-slate-100 font-bold focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
      />
    </div>
  );

  if (typeof document === 'undefined') return null;

  return createPortal(
    <div className={MODAL_BACKDROP_CLASS}>
      <div className="bg-white dark:bg-slate-900 rounded-[2rem] p-6 sm:p-8 max-w-md w-full max-h-[90dvh] overflow-y-auto shadow-2xl relative border border-slate-100 dark:border-slate-800">
        <h3 className="text-2xl font-black text-slate-800 dark:text-slate-100 mb-5 flex items-center gap-2">
          <Clock className="text-indigo-500" /> Edit Session & Milestones
        </h3>

        <div className="space-y-4 mb-7">
          {renderTimestampField('headOut', 'Head Out Time', headOut, setHeadOut, false)}
          {renderTimestampField('bodyOut', 'Body Out Time (Optional)', bodyOut, setBodyOut, true)}
          {renderTimestampField('rom', 'ROM (Membranes Ruptured)', rom, setRom, true)}
          {renderTimestampField('crown', 'Crowning', crown, setCrown, true)}
          {renderTimestampField('firstCry', 'First Cry', firstCry, setFirstCry, true)}
          {renderTimestampField('placenta', 'Placenta Delivered', placenta, setPlacenta, true)}
        </div>

        <div className="flex flex-col gap-3 w-full">
          <button
            type="button"
            onClick={handleSubmit}
            className="w-full py-4 rounded-xl bg-indigo-500 hover:bg-indigo-600 text-white font-black text-lg shadow-lg shadow-indigo-500/30 transition-all active:scale-95 touch-manipulation cursor-pointer"
          >
            Save Changes
          </button>
          <button
            type="button"
            onClick={onClose}
            className="w-full py-4 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 font-bold transition-all cursor-pointer"
          >
            Cancel
          </button>
        </div>
      </div>

      <AnchoredActionWarning
        warning={pendingWarning}
        onClose={() => setPendingWarning(null)}
      />
    </div>,
    document.body
  );
};

const SessionCard = ({ session, isActive, index, deleteSingleSession, setModalState, onEditScore, onFullEdit, customApgarLabels }) => {
  const [expanded, setExpanded] = useState(isActive);

  const dateObj = new Date(session.deliveryStartTime);
  const dateFormatted = format(dateObj, "MMM do, yyyy");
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
      }
    });
  };

  const renderScores = (params, interval) => {
    const s = params?.scores;
    const hasScores = s && !params?.skipped && Object.keys(s).length > 0;
    const scoreRows = hasScores ? [
      { id: 'appearance', val: s.appearance },
      { id: 'pulse', val: s.pulse },
      { id: 'grimace', val: s.grimace },
      { id: 'activity', val: s.activity },
      { id: 'respiration', val: s.respiration },
    ] : [];

    return (
      <div
        className="flex flex-col gap-0.5 mt-3 w-full text-[11px] text-slate-600 dark:text-slate-300 bg-white/60 dark:bg-slate-800/80 p-3 rounded-xl shadow-inner border border-slate-100 dark:border-slate-700 cursor-default"
        onClick={(e) => e.stopPropagation()}
      >
        {hasScores ? (
          <>
            {scoreRows.map((row, rIdx) => (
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
            ))}
          </>
        ) : (
          <div className="text-center font-bold text-slate-400 py-2 mb-1 bg-slate-100 dark:bg-slate-800 rounded-lg">No scores recorded</div>
        )}

        {!isActive && (
          <button
            type="button"
            onClick={(e) => { e.preventDefault(); e.stopPropagation(); onEditScore(interval, session, index); }}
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

  const MilestoneRow = ({ label, ts, icon }) => {
    if (!ts) return null;
    return (
      <div className="flex justify-between items-center bg-emerald-50/80 dark:bg-emerald-900/10 px-3 py-2 rounded-xl mb-1.5 border border-emerald-100/50 dark:border-emerald-800/30">
        <span className="text-[10px] sm:text-[11px] font-bold text-emerald-700 dark:text-emerald-400 uppercase tracking-widest flex items-center gap-1.5">
          <span className="text-sm">{icon}</span> {label}
        </span>
        <span className="text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-300">
          {formatTimeWithTz(ts, tz)} {getTimezoneBadge(tz)}
        </span>
      </div>
    );
  };

  const renderCryAndPlacentaPair = () => {
    const hasCry = Boolean(m.firstCry);
    const hasPlacenta = Boolean(m.placenta);
    if (!hasCry && !hasPlacenta) return null;

    if (hasCry && hasPlacenta) {
      return (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-4">
          <div className="flex justify-between items-center bg-emerald-50/80 dark:bg-emerald-900/10 px-3 py-2 rounded-xl border border-emerald-100/50 dark:border-emerald-800/30">
            <span className="text-[10px] sm:text-[11px] font-bold text-emerald-700 dark:text-emerald-400 uppercase tracking-widest flex items-center gap-1.5">
              <span className="text-sm">🗣️</span> First Cry
            </span>
            <span className="text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-300">
              {formatTimeWithTz(m.firstCry, tz)} {getTimezoneBadge(tz)}
            </span>
          </div>
          <div className="flex justify-between items-center bg-emerald-50/80 dark:bg-emerald-900/10 px-3 py-2 rounded-xl border border-emerald-100/50 dark:border-emerald-800/30">
            <span className="text-[10px] sm:text-[11px] font-bold text-emerald-700 dark:text-emerald-400 uppercase tracking-widest flex items-center gap-1.5">
              <span className="text-sm">🩸</span> Placenta
            </span>
            <span className="text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-300">
              {formatTimeWithTz(m.placenta, tz)} {getTimezoneBadge(tz)}
            </span>
          </div>
        </div>
      );
    }

    return (
      <div className="mb-4">
        <MilestoneRow label="First Cry" ts={m.firstCry} icon="🗣️" />
        <MilestoneRow label="Placenta" ts={m.placenta} icon="🩸" />
      </div>
    );
  };

  let cardStyles = 'bg-white border-slate-100 dark:bg-slate-800 dark:border-slate-700';
  if (isActive) cardStyles = 'bg-indigo-50/30 border-indigo-200 shadow-indigo-500/10 shadow-lg dark:bg-indigo-900/10 dark:border-indigo-800/50';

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
    <div className={`p-4 sm:p-6 rounded-[2rem] shadow-sm border-2 ${cardStyles} mb-4 relative overflow-hidden group`}>
      {isActive && (
        <div className="absolute top-0 right-0 bg-indigo-500 text-white text-[10px] font-bold px-3 py-1 rounded-bl-xl flex items-center gap-1.5 uppercase tracking-wider shadow-sm">
          <Activity size={12} className="animate-pulse" /> Live Recording
        </div>
      )}

      <div className="flex justify-between items-center mb-5 mt-2">
        <div className="font-black text-xl sm:text-2xl text-slate-800 dark:text-slate-100">{dateFormatted}</div>

        {!isActive && (
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => onFullEdit(session, index)}
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-slate-50 hover:bg-indigo-50 text-slate-600 hover:text-indigo-600 dark:bg-slate-900/50 dark:text-slate-300 dark:hover:bg-indigo-900/50 rounded-xl transition-colors border border-slate-100 dark:border-slate-700 text-xs font-extrabold cursor-pointer"
              title="Edit Times & Milestones (including Placenta)"
            >
              <Edit2 size={14} />
              <span>{m.placenta ? 'Edit Details' : 'Add Placenta / Edit'}</span>
            </button>
            <button
              type="button"
              onClick={handleDelete}
              className="p-2 sm:p-2.5 bg-slate-50 hover:bg-rose-50 text-slate-400 hover:text-rose-600 dark:bg-slate-900/50 dark:hover:bg-rose-900/50 rounded-xl transition-colors border border-slate-100 dark:border-slate-700 cursor-pointer"
              title="Delete Session"
            >
              <Trash2 size={16} />
            </button>
          </div>
        )}
      </div>

      {(m.rom || m.crown) && (
        <div className="mb-3">
          <MilestoneRow label="ROM" ts={m.rom} icon="💧" />
          <MilestoneRow label="Crowning" ts={m.crown} icon="👑" />
        </div>
      )}

      <div className="flex flex-col sm:flex-row justify-between items-start mb-3 gap-3">
        <div className="w-full sm:w-auto">
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between sm:justify-start sm:gap-2 bg-slate-50 dark:bg-slate-900/30 p-2 sm:p-0 sm:bg-transparent rounded-lg">
              <span className="text-[11px] sm:text-xs font-bold text-slate-400 uppercase tracking-widest w-16 sm:w-20">Head Out:</span>
              <span className="text-sm sm:text-base text-slate-700 dark:text-slate-300 font-semibold flex items-center">
                {headOutTime} {getTimezoneBadge(tz)}
              </span>
            </div>
            {bodyOutTime && (
              <div className="flex items-center justify-between sm:justify-start sm:gap-2 bg-slate-50 dark:bg-slate-900/30 p-2 sm:p-0 sm:bg-transparent rounded-lg">
                <span className="text-[11px] sm:text-xs font-bold text-slate-400 uppercase tracking-widest w-16 sm:w-20">Body Out:</span>
                <span className="text-sm sm:text-base text-slate-700 dark:text-slate-300 font-semibold flex items-center gap-2">
                  <span className="flex items-center">{bodyOutTime} {getTimezoneBadge(tz)}</span>
                  <span className="bg-rose-100 dark:bg-rose-900/30 text-rose-500 text-[9px] sm:text-[10px] px-1.5 py-0.5 rounded-md">
                    +{headToBodyDuration}
                  </span>
                </span>
              </div>
            )}
          </div>
        </div>

        <div className="text-left sm:text-right bg-slate-50 dark:bg-slate-900/30 p-3 rounded-2xl w-full sm:w-auto border border-slate-100 dark:border-slate-700">
          <div className="text-[10px] sm:text-xs font-bold text-slate-400 uppercase tracking-widest mb-0.5">Total Delivery</div>
          <div className={`font-black text-lg sm:text-xl ${isActive ? 'text-indigo-500' : 'text-emerald-600 dark:text-emerald-400'}`}>
            {formatDuration(session.deliveryStartTime, session.apgar5MinParams?.timeCompleted)}
          </div>
        </div>
      </div>

      {renderCryAndPlacentaPair()}

      {!isActive && !m.placenta && (
        <div className="mb-4">
          <button
            type="button"
            onClick={() => onFullEdit(session, index)}
            className="w-full py-2.5 px-3.5 rounded-xl bg-amber-50/80 hover:bg-amber-100/80 dark:bg-amber-950/25 dark:hover:bg-amber-950/40 text-amber-800 dark:text-amber-300 border border-amber-200/80 dark:border-amber-800/50 text-xs font-extrabold flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Droplets size={14} />
            <span>Record Placenta Time</span>
          </button>
        </div>
      )}

      <div className="w-full border-b border-slate-100 dark:border-slate-700/50 mb-4"></div>

      <div
        className="grid grid-cols-1 sm:grid-cols-2 gap-3 cursor-pointer"
        onClick={() => setExpanded(!expanded)}
      >
        {visibleScoreIntervals.map(({ iv, params, color }) => (
          <div key={iv} className="bg-slate-50 dark:bg-slate-900/50 rounded-2xl p-4 sm:p-5 flex flex-col justify-start items-center h-full hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors border border-slate-100 dark:border-slate-700 relative">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">{iv}-Min Score</span>
            <span className={`text-2xl sm:text-3xl font-black ${params?.inProgress ? 'text-amber-500' : params?.skipped ? 'text-slate-400' : color}`}>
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
    customApgarLabels
  } = useAppContext();

  const [modalState, setModalState] = useState({ isOpen: false, type: '', title: '', message: '', onConfirm: null });
  const [editApgarModal, setEditApgarModal] = useState({ isOpen: false, interval: null, session: null, index: null });
  const [fullEditModal, setFullEditModal] = useState({ isOpen: false, session: null, index: null });

  const [historyList, setHistoryList] = useState(() => {
    const saved = localStorage.getItem('localBirthHistory');
    return saved ? JSON.parse(saved) : [];
  });

  useEffect(() => {
    localStorage.setItem('localBirthHistory', JSON.stringify(historyList));
  }, [historyList]);

  const activeSession = deliveryStartTime ? {
    deliveryStartTime,
    bodyOutTimes,
    apgar1MinParams,
    apgar5MinParams,
    apgar10MinParams,
    apgar15MinParams,
    apgar20MinParams,
    milestones,
    recordedTimeZone
  } : null;

  const handleDeleteAll = () => {
    setModalState({
      isOpen: true,
      type: 'danger',
      title: 'Clear History?',
      message: 'This will permanently delete all recorded birth sessions from this device. This cannot be undone.',
      onConfirm: () => {
        setHistoryList([]);
      }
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

  const openFullEdit = (session, index) => {
    setFullEditModal({ isOpen: true, session, index });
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

  const handleFullEditSave = (updatedSession) => {
    const newList = [...historyList];
    newList[fullEditModal.index] = updatedSession;
    setHistoryList(newList);
    setFullEditModal({ isOpen: false });
  };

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
                    <button type="button" onClick={executeModalConfirm} className="w-full py-3.5 rounded-xl bg-rose-500 hover:bg-rose-600 text-white font-black text-base shadow-lg shadow-rose-500/30 transition-all active:scale-95 touch-manipulation cursor-pointer">
                      Yes, Delete
                    </button>
                    <button type="button" onClick={() => setModalState({ isOpen: false })} className="w-full py-3.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 font-bold transition-all cursor-pointer">
                      Cancel
                    </button>
                  </>
                ) : (
                  <button type="button" onClick={() => setModalState({ isOpen: false })} className="w-full py-3.5 rounded-xl bg-indigo-500 hover:bg-indigo-600 text-white font-black text-base shadow-lg shadow-indigo-500/30 transition-all active:scale-95 touch-manipulation cursor-pointer">
                    Got it
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}

      {fullEditModal.isOpen && (
        <EditSessionModal
          session={fullEditModal.session}
          onClose={() => setFullEditModal({ isOpen: false })}
          onSave={handleFullEditSave}
        />
      )}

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
            onFullEdit={openFullEdit}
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
              onFullEdit={openFullEdit}
              customApgarLabels={customApgarLabels}
            />
          ))}
        </div>
      )}
    </div>
  );
};