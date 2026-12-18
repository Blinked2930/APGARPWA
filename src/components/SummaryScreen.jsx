// src/components/SummaryScreen.jsx
import React, { useState, useLayoutEffect } from 'react';
import { createPortal } from 'react-dom';
import { useAppContext } from '../context/AppProvider';
import { FileText, Edit2, CheckCircle2, AlertTriangle, Clock, Plus } from 'lucide-react';
import { getApgarCategoryLabel } from '../utils/apgarLabels';

const MODAL_BACKDROP_CLASS =
  'fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-[2px]';

const FIELD_META = {
  headOut: { label: 'Head Out Time', allowClear: false },
  bodyOut: { label: 'Body Out Time', allowClear: true },
  rom: { label: 'ROM (Membranes Ruptured)', allowClear: true },
  crown: { label: 'Crowning', allowClear: true },
  firstCry: { label: 'First Cry', allowClear: true },
  placenta: { label: 'Placenta Delivered', allowClear: true },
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

const formatTimestamp = (ts, recordedTimeZone) => {
  if (!ts) return '';
  const d = new Date(ts);
  const options = { hour: '2-digit', minute: '2-digit', second: '2-digit' };
  if (recordedTimeZone) options.timeZone = recordedTimeZone;
  return d.toLocaleTimeString([], options);
};

const TimeZoneBadge = ({ recordedTimeZone, show = true }) => {
  if (!show) return null;
  let formatted = '';
  try {
    const options = { timeZoneName: 'short' };
    if (recordedTimeZone) options.timeZone = recordedTimeZone;
    formatted = new Date().toLocaleTimeString('en-us', options).split(' ').pop();
  } catch (e) {
    formatted = new Date().toLocaleTimeString('en-us', { timeZoneName: 'short' }).split(' ').pop();
  }
  return (
    <span className="ml-2 text-xs bg-slate-100 dark:bg-slate-700/50 text-slate-500 dark:text-slate-400 rounded px-2 py-0.5 font-bold tracking-wider">
      {formatted}
    </span>
  );
};

const MilestoneTile = ({ fieldKey, label, ts, icon, recordedTimeZone, onSelect }) => {
  const hasValue = Boolean(ts);
  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        onSelect(fieldKey);
      }}
      className={`relative z-20 pointer-events-auto select-none w-full text-left flex flex-col sm:flex-row justify-between p-4 sm:p-5 rounded-2xl items-start sm:items-center transition-colors border touch-manipulation cursor-pointer ${
        hasValue
          ? 'bg-emerald-50 hover:bg-emerald-100/80 dark:bg-emerald-900/10 dark:hover:bg-emerald-900/20 border-emerald-100/80 dark:border-emerald-800/40'
          : 'bg-slate-50/90 hover:bg-slate-100 dark:bg-slate-900/40 dark:hover:bg-slate-800/70 border-dashed border-slate-200 dark:border-slate-700'
      }`}
    >
      <span
        className={`font-bold flex items-center gap-2 uppercase tracking-wider text-xs mb-1 sm:mb-0 ${
          hasValue
            ? 'text-emerald-700 dark:text-emerald-400'
            : 'text-slate-500 dark:text-slate-400'
        }`}
      >
        <span className="text-base">{icon}</span> {label}
      </span>
      <span className="font-bold text-slate-900 dark:text-white flex items-center">
        {hasValue ? (
          <>
            {formatTimestamp(ts, recordedTimeZone)} <TimeZoneBadge recordedTimeZone={recordedTimeZone} />
          </>
        ) : (
          <span className="text-slate-400 dark:text-slate-500 font-semibold">—</span>
        )}
      </span>
    </button>
  );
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
                className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-black text-[11px] touch-manipulation cursor-pointer"
              >
                {warning.actionType === 'now' ? 'Set to Now' : 'Clear'}
              </button>
              <button
                type="button"
                onClick={onClose}
                className="px-3 py-1.5 rounded-lg bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 font-bold text-[11px] touch-manipulation cursor-pointer"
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

const EditSingleFieldModal = ({
  fieldKey,
  initialTimestamp,
  bodyOutTimes,
  deliveryStartTime,
  onClose,
  onSave,
}) => {
  const meta = FIELD_META[fieldKey] || { label: 'Timestamp', allowClear: true };
  const wasInitiallyEmpty = !initialTimestamp;
  const [value, setValue] = useState(() =>
    initialTimestamp ? toDatetimeLocal(initialTimestamp) : toDatetimeLocal(Date.now())
  );
  const [hasTouchedValue, setHasTouchedValue] = useState(false);
  const [pendingWarning, setPendingWarning] = useState(null);

  const applyAction = (actionType) => {
    if (actionType === 'now') {
      setValue(toDatetimeLocal(Date.now()));
    } else if (actionType === 'clear') {
      setValue('');
    }
    setHasTouchedValue(true);
  };

  const handleFieldAction = (e, actionType) => {
    const anchorEl = e?.currentTarget || null;
    const hasExistingData =
      Boolean(value && String(value).trim().length > 0) &&
      (!wasInitiallyEmpty || hasTouchedValue);
    if (hasExistingData) {
      setPendingWarning({
        label: meta.label,
        actionType,
        anchorEl,
        onConfirm: () => {
          applyAction(actionType);
          setPendingWarning(null);
        },
      });
      return;
    }
    applyAction(actionType);
  };

  const handleSave = () => {
    const parsedTs = fromDatetimeLocal(value);

    if (fieldKey === 'headOut') {
      onSave({
        nextDeliveryStartTime: parsedTs || deliveryStartTime,
      });
      return;
    }

    if (fieldKey === 'bodyOut') {
      const rest = Array.isArray(bodyOutTimes) ? bodyOutTimes.slice(1) : [];
      const nextBodyOutTimes = parsedTs ? [parsedTs, ...rest] : rest;
      onSave({
        nextBodyOutTimes,
      });
      return;
    }

    onSave({
      nextMilestones: {
        [fieldKey]: parsedTs,
      },
    });
  };

  if (typeof document === 'undefined') return null;

  return createPortal(
    <div className={MODAL_BACKDROP_CLASS}>
      <div className="bg-white dark:bg-slate-900 rounded-[2rem] p-6 sm:p-8 max-w-md w-full shadow-2xl relative border border-slate-100 dark:border-slate-800">
        <h3 className="text-2xl font-black text-slate-800 dark:text-slate-100 mb-5 flex items-center gap-2">
          <Clock className="text-indigo-500" /> Edit {meta.label}
        </h3>

        <div className="mb-7">
          <div className="flex items-center justify-between mb-1.5">
            <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest">
              {meta.label}
            </label>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={(e) => handleFieldAction(e, 'now')}
                className="px-2 py-0.5 rounded-md bg-indigo-50 dark:bg-indigo-950/70 text-indigo-600 dark:text-indigo-300 text-[11px] font-extrabold hover:bg-indigo-100 dark:hover:bg-indigo-900/70 transition-colors touch-manipulation cursor-pointer"
              >
                Now
              </button>
              {meta.allowClear && (
                <button
                  type="button"
                  onClick={(e) => handleFieldAction(e, 'clear')}
                  className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-300 text-[11px] font-bold hover:text-rose-600 dark:hover:text-rose-400 transition-colors touch-manipulation cursor-pointer"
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
              setValue(e.target.value);
              setHasTouchedValue(true);
            }}
            className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-3.5 text-slate-800 dark:text-slate-100 font-bold focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
          />
        </div>

        <div className="flex flex-col gap-3 w-full">
          <button
            type="button"
            onClick={handleSave}
            className="w-full py-4 rounded-xl bg-indigo-500 hover:bg-indigo-600 text-white font-black text-lg shadow-lg shadow-indigo-500/30 transition-all active:scale-95 touch-manipulation cursor-pointer"
          >
            Save Changes
          </button>
          <button
            type="button"
            onClick={onClose}
            className="w-full py-4 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 font-bold transition-all touch-manipulation cursor-pointer"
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

export const SummaryScreen = () => {
  const {
    recordedTimeZone,
    deliveryStartTime,
    bodyOutTimes,
    apgar1MinParams,
    apgar5MinParams,
    apgar10MinParams,
    apgar15MinParams,
    apgar20MinParams,
    ADDITIONAL_APGAR_INTERVALS,
    activeAdditionalIntervals,
    addAdditionalApgarInterval,
    milestones,
    stopDelivery,
    openApgarModal,
    updateActiveSessionTimes,
    customApgarLabels
  } = useAppContext();

  const [editingField, setEditingField] = useState(null);

  if (!deliveryStartTime) return null;

  const safeMilestones = milestones || {};

  const getInitialTimestampForField = (fieldKey) => {
    if (fieldKey === 'headOut') return deliveryStartTime;
    if (fieldKey === 'bodyOut') return bodyOutTimes?.[0] || null;
    return safeMilestones[fieldKey] || null;
  };

  const formatDuration = (ms) => {
    if (!ms) return 'N/A';
    const totalSecs = Math.floor(ms / 1000);
    const m = Math.floor(totalSecs / 60);
    const s = totalSecs % 60;
    return `${m}m ${s}s`;
  };

  const getScoreTitle = (params) => {
    if (!params) return '?';
    if (params.skipped) return 'Skipped';
    if (params.inProgress) return 'In Progress';
    return `${params.total}/10`;
  };

  const getColorClass = (params, defaultTone) => {
    if (!params || params.skipped) return 'text-slate-400';
    if (params.inProgress) return 'text-amber-500 dark:text-amber-400';
    return defaultTone;
  };

  const renderCryAndPlacentaPair = () => {
    const cryTs = safeMilestones.firstCry;
    const placentaTs = safeMilestones.placenta;

    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 relative z-20 pointer-events-auto">
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setEditingField('firstCry');
          }}
          className={`select-none text-left flex flex-col justify-between p-4 sm:p-5 rounded-2xl gap-1.5 transition-colors border touch-manipulation cursor-pointer ${
            cryTs
              ? 'bg-emerald-50 hover:bg-emerald-100/80 dark:bg-emerald-900/10 dark:hover:bg-emerald-900/20 border-emerald-100/80 dark:border-emerald-800/40'
              : 'bg-slate-50/90 hover:bg-slate-100 dark:bg-slate-900/40 dark:hover:bg-slate-800/70 border-dashed border-slate-200 dark:border-slate-700'
          }`}
        >
          <span
            className={`font-bold flex items-center gap-2 uppercase tracking-wider text-xs ${
              cryTs
                ? 'text-emerald-700 dark:text-emerald-400'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <span className="text-base">🗣️</span> First Cry
          </span>
          <span className="font-bold text-base sm:text-lg text-slate-900 dark:text-white flex items-center">
            {cryTs ? (
              <>
                {formatTimestamp(cryTs, recordedTimeZone)} <TimeZoneBadge recordedTimeZone={recordedTimeZone} />
              </>
            ) : (
              <span className="text-slate-400 dark:text-slate-500 font-semibold">—</span>
            )}
          </span>
        </button>

        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setEditingField('placenta');
          }}
          className={`select-none text-left flex flex-col justify-between p-4 sm:p-5 rounded-2xl gap-1.5 transition-colors border touch-manipulation cursor-pointer ${
            placentaTs
              ? 'bg-emerald-50 hover:bg-emerald-100/80 dark:bg-emerald-900/10 dark:hover:bg-emerald-900/20 border-emerald-100/80 dark:border-emerald-800/40'
              : 'bg-slate-50/90 hover:bg-slate-100 dark:bg-slate-900/40 dark:hover:bg-slate-800/70 border-dashed border-slate-200 dark:border-slate-700'
          }`}
        >
          <span
            className={`font-bold flex items-center gap-2 uppercase tracking-wider text-xs ${
              placentaTs
                ? 'text-emerald-700 dark:text-emerald-400'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <span className="text-base">🩸</span> Placenta Delivered
          </span>
          <span className="font-bold text-base sm:text-lg text-slate-900 dark:text-white flex items-center">
            {placentaTs ? (
              <>
                {formatTimestamp(placentaTs, recordedTimeZone)} <TimeZoneBadge recordedTimeZone={recordedTimeZone} />
              </>
            ) : (
              <span className="text-slate-400 dark:text-slate-500 font-semibold">—</span>
            )}
          </span>
        </button>
      </div>
    );
  };

  const renderDetailedScores = (params) => {
    if (!params || params.skipped || !params.scores) return null;
    const s = params.scores;
    const rows = [
      { id: 'appearance', val: s.appearance },
      { id: 'pulse', val: s.pulse },
      { id: 'grimace', val: s.grimace },
      { id: 'activity', val: s.activity },
      { id: 'respiration', val: s.respiration },
    ];
    return (
      <div className="flex flex-col gap-2 mt-5 w-full text-sm text-slate-700 dark:text-slate-200 bg-white/50 dark:bg-slate-900/40 p-4 rounded-2xl border border-white/40 dark:border-slate-700/50 shadow-sm">
        {rows.map((r, idx) => (
          <div
            key={r.id}
            className={`flex justify-between w-full gap-2 ${
              idx < rows.length - 1
                ? 'border-b border-slate-200/60 dark:border-slate-700/60 pb-1.5'
                : 'pt-1.5'
            }`}
          >
            <span className="text-slate-500">{getApgarCategoryLabel(r.id, customApgarLabels)}:</span>
            <span className="font-black text-base">{r.val ?? '-'}</span>
          </div>
        ))}
      </div>
    );
  };

  const extendedBlocks = [
    { iv: 10, params: apgar10MinParams, box: 'bg-emerald-50 dark:bg-emerald-900/10', label: 'text-emerald-800 dark:text-emerald-300', num: 'text-emerald-600 dark:text-emerald-400', meta: 'text-emerald-500/70' },
    { iv: 15, params: apgar15MinParams, box: 'bg-amber-50 dark:bg-amber-900/10', label: 'text-amber-800 dark:text-amber-300', num: 'text-amber-600 dark:text-amber-400', meta: 'text-amber-500/70' },
    { iv: 20, params: apgar20MinParams, box: 'bg-rose-50 dark:bg-rose-900/10', label: 'text-rose-800 dark:text-rose-300', num: 'text-rose-600 dark:text-rose-400', meta: 'text-rose-500/70' },
  ].filter((b) => activeAdditionalIntervals.includes(b.iv) || Boolean(b.params));

  const missingAdditionalIntervals = ADDITIONAL_APGAR_INTERVALS.filter(
    (iv) => !extendedBlocks.some((b) => b.iv === iv)
  );

  return (
    <div className="w-full mt-4 p-6 sm:p-8 bg-white dark:bg-slate-800 rounded-[2.5rem] shadow-xl shadow-slate-200/50 dark:shadow-none border-2 border-slate-100 dark:border-slate-700 relative z-20 pointer-events-auto">
      <div className="mb-6 flex items-center justify-center">
        <h3 className="text-2xl font-black flex items-center justify-center gap-2 text-slate-800 dark:text-slate-100">
          <FileText className="text-sky-500" strokeWidth={2.5} /> Birth Summary
        </h3>
      </div>

      <div className="space-y-4 text-lg relative z-20 pointer-events-auto">
        <MilestoneTile
          fieldKey="rom"
          label="ROM (Membranes Ruptured)"
          ts={safeMilestones.rom}
          icon="💧"
          recordedTimeZone={recordedTimeZone}
          onSelect={setEditingField}
        />
        <MilestoneTile
          fieldKey="crown"
          label="Crowning"
          ts={safeMilestones.crown}
          icon="👑"
          recordedTimeZone={recordedTimeZone}
          onSelect={setEditingField}
        />

        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setEditingField('headOut');
          }}
          className="relative z-20 pointer-events-auto select-none w-full text-left flex flex-col sm:flex-row justify-between bg-slate-50 hover:bg-slate-100 dark:bg-slate-700/50 dark:hover:bg-slate-700/80 p-5 rounded-2xl items-start sm:items-center transition-colors border border-transparent hover:border-slate-200 dark:hover:border-slate-600 touch-manipulation cursor-pointer"
        >
          <span className="text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider text-xs mb-1 sm:mb-0">Head Out Logged</span>
          <span className="font-bold text-slate-900 dark:text-white flex items-center">
            {formatTimestamp(deliveryStartTime, recordedTimeZone)} <TimeZoneBadge recordedTimeZone={recordedTimeZone} />
          </span>
        </button>

        {bodyOutTimes.map((ts, idx) => (
          <button
            key={idx}
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setEditingField('bodyOut');
            }}
            className="relative z-20 pointer-events-auto select-none w-full text-left flex flex-col sm:flex-row justify-between bg-rose-50 hover:bg-rose-100/80 dark:bg-rose-900/10 dark:hover:bg-rose-900/20 p-5 rounded-2xl text-rose-600 dark:text-rose-400 items-start sm:items-center transition-colors border border-transparent hover:border-rose-200 dark:hover:border-rose-800/50 touch-manipulation cursor-pointer"
          >
            <span className="font-bold flex items-center gap-2 uppercase tracking-wider text-xs mb-2 sm:mb-0">
              Baby Out {idx > 0 ? `(${idx + 1})` : ''}
            </span>
            <span className="font-black flex flex-wrap items-center gap-3 sm:justify-end text-[1.1rem]">
              <span className="bg-rose-100 dark:bg-rose-900/40 px-3 rounded-lg text-rose-500">+{formatDuration(ts - deliveryStartTime)}</span>
              <span className="flex items-center">
                {formatTimestamp(ts, recordedTimeZone)} <TimeZoneBadge recordedTimeZone={recordedTimeZone} />
              </span>
            </span>
          </button>
        ))}

        {renderCryAndPlacentaPair()}

        {apgar1MinParams && (
          <div className="flex flex-col bg-violet-50 dark:bg-violet-900/10 p-5 sm:p-6 rounded-3xl relative">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center w-full">
              <span className="font-bold text-violet-800 dark:text-violet-300 uppercase tracking-wider text-xs mb-4 sm:mb-0">1-Min APGAR</span>
              <div className="flex items-center gap-4 w-full sm:w-auto justify-between sm:justify-end">
                <div className="text-left sm:text-right">
                  <div className={`font-black text-5xl sm:text-6xl mb-1 tracking-tight ${getColorClass(apgar1MinParams, 'text-violet-600 dark:text-violet-400')}`}>{getScoreTitle(apgar1MinParams)}</div>
                  <div className="text-xs sm:text-sm text-violet-500/70 font-medium flex items-center justify-start sm:justify-end">
                    Logged: {formatTimestamp(apgar1MinParams.timeCompleted, recordedTimeZone)}
                  </div>
                </div>
                <button type="button" onClick={(e) => { e.preventDefault(); e.stopPropagation(); openApgarModal(1); }} className="p-3 bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 text-slate-400 hover:text-violet-600 transition-colors self-start sm:self-center touch-manipulation cursor-pointer"><Edit2 size={20} /></button>
              </div>
            </div>
            {renderDetailedScores(apgar1MinParams)}
          </div>
        )}

        {apgar5MinParams && (
          <div className="flex flex-col bg-sky-50 dark:bg-sky-900/10 p-5 sm:p-6 rounded-3xl relative">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center w-full">
              <span className="font-bold text-sky-800 dark:text-sky-300 uppercase tracking-wider text-xs mb-4 sm:mb-0">5-Min APGAR</span>
              <div className="flex items-center gap-4 w-full sm:w-auto justify-between sm:justify-end">
                <div className="text-left sm:text-right">
                  <div className={`font-black text-5xl sm:text-6xl mb-1 tracking-tight ${getColorClass(apgar5MinParams, 'text-sky-600 dark:text-sky-400')}`}>{getScoreTitle(apgar5MinParams)}</div>
                  <div className="text-xs sm:text-sm text-sky-500/70 font-medium flex items-center justify-start sm:justify-end">
                    Logged: {formatTimestamp(apgar5MinParams.timeCompleted, recordedTimeZone)}
                  </div>
                </div>
                <button type="button" onClick={(e) => { e.preventDefault(); e.stopPropagation(); openApgarModal(5); }} className="p-3 bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 text-slate-400 hover:text-sky-600 transition-colors self-start sm:self-center touch-manipulation cursor-pointer"><Edit2 size={20} /></button>
              </div>
            </div>
            {renderDetailedScores(apgar5MinParams)}
          </div>
        )}

        {extendedBlocks.map(({ iv, params, box, label, num, meta }) => (
          <div key={iv} className={`flex flex-col ${box} p-5 sm:p-6 rounded-3xl relative`}>
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center w-full">
              <span className={`font-bold ${label} uppercase tracking-wider text-xs mb-4 sm:mb-0`}>{iv}-Min APGAR</span>
              <div className="flex items-center gap-4 w-full sm:w-auto justify-between sm:justify-end">
                <div className="text-left sm:text-right">
                  <div className={`font-black text-5xl sm:text-6xl mb-1 tracking-tight ${getColorClass(params, num)}`}>{getScoreTitle(params)}</div>
                  {params?.timeCompleted && (
                    <div className={`text-xs sm:text-sm ${meta} font-medium flex items-center justify-start sm:justify-end`}>
                      Logged: {formatTimestamp(params.timeCompleted, recordedTimeZone)}
                    </div>
                  )}
                </div>
                <button type="button" onClick={(e) => { e.preventDefault(); e.stopPropagation(); openApgarModal(iv); }} className="p-3 bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 text-slate-400 hover:text-indigo-600 transition-colors self-start sm:self-center touch-manipulation cursor-pointer"><Edit2 size={20} /></button>
              </div>
            </div>
            {renderDetailedScores(params)}
          </div>
        ))}

        {missingAdditionalIntervals.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1 relative z-20 pointer-events-auto">
            {missingAdditionalIntervals.map((iv) => (
              <button
                key={iv}
                type="button"
                onClick={() => addAdditionalApgarInterval(iv)}
                className="py-3.5 px-4 rounded-2xl bg-slate-50 hover:bg-indigo-50 dark:bg-slate-900/50 dark:hover:bg-indigo-950/50 text-slate-700 dark:text-slate-200 hover:text-indigo-600 dark:hover:text-indigo-300 border border-dashed border-slate-300 dark:border-slate-700 font-black text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all active:scale-95 touch-manipulation cursor-pointer"
              >
                <Plus size={15} strokeWidth={3} />
                <span>Add {iv}-Min APGAR</span>
              </button>
            ))}
          </div>
        )}
      </div>

      <button
        type="button"
        onClick={() => stopDelivery(true)}
        className="mt-8 w-full py-4 sm:py-5 px-4 rounded-[2rem] bg-indigo-600 hover:bg-indigo-700 text-white font-black text-base sm:text-xl flex justify-center items-center gap-2 sm:gap-3 transition-all active:scale-95 touch-manipulation shadow-xl shadow-indigo-500/20 cursor-pointer"
      >
        <CheckCircle2 size={24} className="shrink-0" />
        <span>FINISH</span>
      </button>

      {editingField && (
        <EditSingleFieldModal
          fieldKey={editingField}
          initialTimestamp={getInitialTimestampForField(editingField)}
          bodyOutTimes={bodyOutTimes}
          deliveryStartTime={deliveryStartTime}
          onClose={() => setEditingField(null)}
          onSave={(payload) => {
            updateActiveSessionTimes(payload);
            setEditingField(null);
          }}
        />
      )}
    </div>
  );
};