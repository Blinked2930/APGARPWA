// src/components/SummaryScreen.jsx
import React, { useState } from 'react';
import { useAppContext } from '../context/AppProvider';
import { FileText, Edit2, CheckCircle2, Plus } from 'lucide-react';
import { getApgarCategoryLabel } from '../utils/apgarLabels';
import { MilestoneEditModal } from './MilestoneEditModal';
import { alignToHeadOut, getBirthOrderError } from '../utils/milestoneTime';

const FIELD_META = {
  rom: { id: 'rom', label: 'ROM (Membranes Ruptured)', icon: '💧', allowClear: true },
  crown: { id: 'crown', label: 'Crowning', icon: '👑', allowClear: true },
  headOut: { id: 'headOut', label: 'Head Out Time', icon: '👶', allowClear: false },
  bodyOut: { id: 'bodyOut', label: 'Body Out Time', icon: '🍼', allowClear: true },
  firstCry: { id: 'firstCry', label: 'First Cry', icon: '🗣️', allowClear: true },
  placenta: { id: 'placenta', label: 'Placenta Delivered', icon: '🩸', allowClear: true },
};

const formatTimestamp = (ts, recordedTimeZone) => {
  if (!ts) return '';
  const d = new Date(ts);
  const options = { hour: '2-digit', minute: '2-digit', second: '2-digit' };
  if (recordedTimeZone) options.timeZone = recordedTimeZone;
  return d.toLocaleTimeString([], options);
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
        {hasValue ? formatTimestamp(ts, recordedTimeZone) : (
          <span className="text-slate-400 dark:text-slate-500 font-semibold">—</span>
        )}
      </span>
    </button>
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
    customApgarLabels,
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
    if (!Number.isFinite(ms) || ms < 0) return 'N/A';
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
            {cryTs ? formatTimestamp(cryTs, recordedTimeZone) : (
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
            {placentaTs ? formatTimestamp(placentaTs, recordedTimeZone) : (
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

  const activeMeta = editingField ? FIELD_META[editingField] : null;
  const activeTs = editingField ? getInitialTimestampForField(editingField) : null;
  const hasBodyOut = Array.isArray(bodyOutTimes) && bodyOutTimes.length > 0;
  const isPreBirthBlank =
    !activeTs && hasBodyOut && (editingField === 'rom' || editingField === 'crown');

  const handleSaveField = (nextTs) => {
    if (!editingField) return;
    if (editingField === 'headOut') {
      updateActiveSessionTimes({
        nextDeliveryStartTime: nextTs || deliveryStartTime,
      });
      return;
    }
    if (editingField === 'bodyOut') {
      const rest = Array.isArray(bodyOutTimes) ? bodyOutTimes.slice(1) : [];
      updateActiveSessionTimes({
        nextBodyOutTimes: nextTs ? [alignToHeadOut('bodyOut', nextTs, deliveryStartTime), ...rest] : rest,
      });
      return;
    }
    updateActiveSessionTimes({
      nextMilestones: { [editingField]: nextTs },
    });
  };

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
            {formatTimestamp(deliveryStartTime, recordedTimeZone)}
          </span>
        </button>

        {(hasBodyOut ? bodyOutTimes : [null]).map((ts, idx) => (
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
              {ts ? (
                <>
                  <span className="bg-rose-100 dark:bg-rose-900/40 px-3 rounded-lg text-rose-500">+{formatDuration(ts - deliveryStartTime)}</span>
                  <span className="flex items-center">
                    {formatTimestamp(ts, recordedTimeZone)}
                  </span>
                </>
              ) : (
                <span className="text-slate-400 dark:text-slate-500 font-semibold">—</span>
              )}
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

      <MilestoneEditModal
        isOpen={Boolean(activeMeta)}
        milestone={activeMeta}
        timestamp={activeTs}
        referenceMaxTs={hasBodyOut ? bodyOutTimes[0] : null}
        isNewAfterBodyOut={isPreBirthBlank}
        startInManualMode={isPreBirthBlank}
        allowClear={activeMeta?.allowClear ?? true}
        timeZone={recordedTimeZone}
        validate={(ts) => getBirthOrderError(editingField, ts, deliveryStartTime, bodyOutTimes?.[0])}
        onClose={() => setEditingField(null)}
        onSave={handleSaveField}
      />
    </div>
  );
};