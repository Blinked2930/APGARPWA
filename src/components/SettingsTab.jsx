// src/components/SettingsTab.jsx
import React, { useState, useEffect, useRef } from 'react';
import { useAppContext } from '../context/AppProvider';
import { Zap, Smartphone, Settings as SettingsIcon, CheckSquare, Bot, AlertTriangle, Type, RotateCcw, Save, Check, Layers, ChevronDown, FastForward } from 'lucide-react';
import { APGAR_CATEGORY_META } from '../utils/apgarLabels';

export const SettingsTab = ({ isWalkthrough, onCompleteWalkthrough, onSkipWalkthrough }) => {
  const {
    visualFlash,
    toggleVisualFlash,
    vibrateEnabled,
    toggleVibrate,
    showMilestones,
    toggleShowMilestones,
    robotDingEnabled,
    toggleRobotDing,
    customApgarLabels,
    saveCustomApgarLabels,
    resetApgarLabels,
    ADDITIONAL_APGAR_INTERVALS,
    additionalApgarMode,
    setAdditionalApgarMode,
    manualAlwaysOnIntervals,
    toggleManualAlwaysOnInterval,
    setAllManualAlwaysOnIntervals,
    lowApgarThreshold,
    setLowApgarThreshold,
  } = useAppContext();

  const [tourStep, setTourStep] = useState(isWalkthrough ? 1 : 0);
  const [draftLabels, setDraftLabels] = useState(() => ({ ...(customApgarLabels || {}) }));
  const [justSaved, setJustSaved] = useState(false);

  useEffect(() => {
    setDraftLabels({ ...(customApgarLabels || {}) });
  }, [customApgarLabels]);

  const hasUnsavedChanges = APGAR_CATEGORY_META.some((cat) => {
    const draftVal = (draftLabels?.[cat.id] ?? '').trim();
    const savedVal = (customApgarLabels?.[cat.id] ?? '').trim();
    return draftVal !== savedVal;
  });

  const handleDraftChange = (categoryId, value) => {
    setJustSaved(false);
    setDraftLabels(prev => ({
      ...prev,
      [categoryId]: value,
    }));
  };

  const handleSaveLabels = () => {
    saveCustomApgarLabels(draftLabels);
    setJustSaved(true);
  };

  const handleResetLabels = () => {
    resetApgarLabels();
    setDraftLabels({});
    setJustSaved(true);
  };

  const safeManualIntervals = Array.isArray(manualAlwaysOnIntervals) ? manualAlwaysOnIntervals : [];
  const allManualSelected = ADDITIONAL_APGAR_INTERVALS.every((iv) =>
    safeManualIntervals.includes(iv)
  );

  const isThresholdSelected = additionalApgarMode === 'THRESHOLD';
  const isManualSelected = additionalApgarMode === 'MANUAL';

  const handleSelectMode = (mode) => {
    if (typeof setAdditionalApgarMode === 'function') {
      setAdditionalApgarMode(mode);
    }
  };

  const handleThresholdChange = (raw) => {
    if (typeof setLowApgarThreshold !== 'function') return;
    if (raw === '') {
      setLowApgarThreshold(0);
      return;
    }
    const parsed = Number(raw);
    if (Number.isNaN(parsed)) return;
    setLowApgarThreshold(Math.max(0, Math.min(10, Math.floor(parsed))));
  };

  const step1Ref = useRef(null);
  const step2Ref = useRef(null);
  const step3Ref = useRef(null);

  const supportsVibration = typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';
  const effectiveVibrateActive = supportsVibration && vibrateEnabled;

  useEffect(() => {
    const refs = [null, step1Ref, step2Ref, step3Ref];
    if (tourStep > 0 && refs[tourStep]?.current) {
      refs[tourStep].current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [tourStep]);

  const nextStep = () => {
    if (tourStep === 3) {
      setTourStep(0);
      if (onCompleteWalkthrough) onCompleteWalkthrough();
    } else {
      setTourStep(tourStep + 1);
    }
  };

  const skipWalkthrough = () => {
    setTourStep(0);
    if (onSkipWalkthrough) {
      onSkipWalkthrough();
    } else if (onCompleteWalkthrough) {
      onCompleteWalkthrough();
    }
  };

  const SettingRow = ({
    id,
    icon: Icon,
    title,
    desc,
    active,
    onToggle,
    warning,
    tourActive,
    stepRef,
    unsupported = false
  }) => {
    const cardTone = unsupported
      ? 'bg-amber-50/90 dark:bg-rose-950/35 border-2 border-amber-300 dark:border-rose-800/80 opacity-75'
      : (tourActive
        ? 'z-50 bg-white dark:bg-slate-900 shadow-2xl ring-4 ring-indigo-500'
        : (tourStep > 0
          ? 'opacity-20 blur-sm'
          : 'bg-white dark:bg-slate-800/90 border border-slate-200/80 dark:border-slate-700/80 shadow-sm'));

    const iconBoxTone = unsupported
      ? 'bg-rose-100 dark:bg-rose-900/40 text-rose-600 dark:text-rose-400'
      : (active
        ? 'bg-indigo-50 dark:bg-indigo-950/70 text-indigo-600 dark:text-indigo-400'
        : 'bg-slate-100 dark:bg-slate-900 text-slate-400');

    const switchTrackTone = unsupported
      ? 'bg-slate-300 dark:bg-slate-700 cursor-not-allowed opacity-60'
      : (active ? 'bg-indigo-600 dark:bg-indigo-500 cursor-pointer' : 'bg-slate-200 dark:bg-slate-700 cursor-pointer');

    return (
      <div ref={stepRef} className={`relative transition-all duration-500 rounded-[1.75rem] p-5 sm:p-6 ${cardTone}`}>
        <div className="flex items-start justify-between gap-4 mb-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className={`p-3 rounded-2xl shrink-0 ${iconBoxTone}`}>
              <Icon size={24} strokeWidth={2.5} />
            </div>
            <h3 className={`text-lg sm:text-xl font-black tracking-tight leading-snug ${unsupported ? 'text-rose-900 dark:text-rose-200' : 'text-slate-900 dark:text-white'}`}>
              {title}
            </h3>
          </div>

          <button
            type="button"
            disabled={unsupported}
            aria-disabled={unsupported}
            onClick={unsupported ? undefined : onToggle}
            className={`relative inline-flex h-8 w-14 shrink-0 rounded-full border-4 border-transparent transition-colors mt-0.5 ${switchTrackTone}`}
          >
            <span className={`inline-block h-6 w-6 transform rounded-full bg-white shadow transition ${effectiveVibrateActive && unsupported ? 'translate-x-0' : (active ? 'translate-x-6' : 'translate-x-0')}`} />
          </button>
        </div>

        <p className={`text-sm sm:text-[15px] font-medium leading-relaxed ${warning ? 'mb-4' : ''} ${unsupported ? 'text-amber-900/80 dark:text-rose-200/75' : 'text-slate-500 dark:text-slate-400'}`}>
          {desc}
        </p>

        {warning && (
          <div className={`border px-4 py-3 rounded-2xl flex items-start gap-3 ${
            unsupported
              ? 'bg-rose-100/80 dark:bg-rose-950/70 border-rose-300 dark:border-rose-700'
              : 'bg-amber-50 dark:bg-amber-900/20 border-amber-200 dark:border-amber-800/50'
          }`}>
            <AlertTriangle className={`${unsupported ? 'text-rose-600 dark:text-rose-400' : 'text-amber-500'} shrink-0 mt-0.5`} size={18} />
            <p className={`text-xs font-bold leading-relaxed ${unsupported ? 'text-rose-800 dark:text-rose-200' : 'text-amber-700 dark:text-amber-400'}`}>
              {warning}
            </p>
          </div>
        )}

        {tourActive && (
          <div className="mt-6 flex flex-col sm:flex-row gap-2.5">
            <button
              type="button"
              onClick={nextStep}
              className="flex-1 py-3.5 rounded-xl bg-indigo-600 text-white font-black text-base shadow-lg shadow-indigo-500/20 active:scale-95 transition-all cursor-pointer"
            >
              {tourStep === 3 ? "Finish Setup" : "Next Setting"}
            </button>
            <button
              type="button"
              onClick={skipWalkthrough}
              className="px-5 py-3.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold text-sm transition-all cursor-pointer"
            >
              Skip Setup
            </button>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="w-full max-w-2xl mx-auto px-4 sm:px-6 py-2 sm:py-4 relative">

      {tourStep > 0 && <div className="fixed inset-0 z-40 bg-slate-900/60 backdrop-blur-sm transition-opacity duration-300" />}

      <div className={`mb-6 sm:mb-8 flex items-center justify-between gap-3 px-1 transition-all duration-500 ${tourStep > 0 ? 'relative z-50' : ''}`}>
        <div className="flex items-center gap-3.5">
          <div className="p-2.5 rounded-2xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200/70 dark:border-slate-700/70">
            <SettingsIcon className="text-slate-500 dark:text-slate-400" size={24} />
          </div>
          <h2 className="text-3xl sm:text-4xl font-black tracking-tight text-slate-900 dark:text-white">Settings</h2>
        </div>

        {tourStep > 0 && (
          <button
            type="button"
            onClick={skipWalkthrough}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold uppercase tracking-wider bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 shadow-sm cursor-pointer"
          >
            <FastForward size={14} />
            <span>Skip Setup</span>
          </button>
        )}
      </div>

      <div className="flex flex-col gap-4 sm:gap-5">
        <SettingRow
          stepRef={step1Ref}
          icon={Zap} title="Visual Screen Flash" active={visualFlash} onToggle={toggleVisualFlash}
          desc="Briefly flashes the entire screen indigo every 30 seconds during the APGAR tracking phase. This creates a visual heartbeat so you can track the passage of time in your peripheral vision while your hands are busy with the baby."
          tourActive={tourStep === 1}
        />
        <SettingRow
          icon={Smartphone}
          title="Vibration Alerts"
          active={effectiveVibrateActive}
          onToggle={toggleVibrate}
          unsupported={!supportsVibration}
          desc="Triggers a tactile vibration pulse alongside 30-second timer cues on supported devices when enabled."
          warning={
            !supportsVibration
              ? "Unavailable on this device/browser (such as iOS / WebKit Safari & PWAs). Toggle is locked off—use Visual Screen Flash for silent cues."
              : "Supported on this browser. Vibration may still depend on device power or do-not-disturb settings."
          }
        />
        <SettingRow
          stepRef={step2Ref}
          icon={Bot} title="Audio Fail-Safe" active={robotDingEnabled} onToggle={toggleRobotDing}
          desc="Plays a synthetic voice saying 'ding' alongside the chime. This is the only way to hear prompts if your physical ringer switch is set to silent."
          warning="HIGHLY RECOMMENDED: If you use the vibrate/silent switch, the normal musical chime will be blocked by your iPhone."
          tourActive={tourStep === 2}
        />
        <SettingRow
          stepRef={step3Ref}
          icon={CheckSquare} title="Milestone Trackers" active={showMilestones} onToggle={toggleShowMilestones}
          desc="Enables the quick-tap buttons for logging ROM, Crowning, First Cry, and Placenta delivery times."
          tourActive={tourStep === 3}
        />

        {/* Additional APGARs: Mutually Exclusive Either/Or Selector */}
        <div className={`relative transition-all duration-500 rounded-[1.75rem] p-5 sm:p-6 bg-white dark:bg-slate-800/90 border border-slate-200/80 dark:border-slate-700/80 shadow-sm ${tourStep > 0 ? 'opacity-20 blur-sm' : ''}`}>
          <div className="flex items-start justify-between gap-3 mb-4">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="p-3 rounded-2xl shrink-0 bg-indigo-50 dark:bg-indigo-950/70 text-indigo-600 dark:text-indigo-400">
                <Layers size={24} strokeWidth={2.5} />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-lg sm:text-xl font-black tracking-tight leading-snug text-slate-900 dark:text-white">
                    Additional APGARs
                  </h3>
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-indigo-50 dark:bg-indigo-950/80 text-indigo-700 dark:text-indigo-300 border border-indigo-200/80 dark:border-indigo-800/70">
                    {isManualSelected ? 'Active: Manual' : 'Active: By Threshold'}
                  </span>
                </div>
                <p className="text-xs sm:text-sm font-medium text-slate-500 dark:text-slate-400 mt-0.5">
                  Select one mode only—choosing one turns the other off.
                </p>
              </div>
            </div>
          </div>

          <div
            role="radiogroup"
            aria-label="Additional APGAR trigger mode"
            className="grid grid-cols-2 gap-3 p-1.5 rounded-2xl bg-slate-100/90 dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-700/80"
          >
            <button
              type="button"
              role="radio"
              aria-checked={isThresholdSelected}
              onClick={() => handleSelectMode('THRESHOLD')}
              className={`py-3 px-3.5 rounded-xl flex items-center justify-between gap-2 transition-all cursor-pointer border-2 ${
                isThresholdSelected
                  ? 'bg-indigo-600 text-white border-indigo-600 shadow-md shadow-indigo-500/20 ring-2 ring-indigo-400/40'
                  : 'bg-white/60 dark:bg-slate-800/40 text-slate-500 dark:text-slate-400 border-transparent opacity-70 hover:opacity-100'
              }`}
            >
              <span className="text-xs sm:text-sm font-black">By Threshold</span>
              <span className={`inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                isThresholdSelected
                  ? 'border-white bg-white text-indigo-600'
                  : 'border-slate-400 dark:border-slate-500 bg-transparent'
              }`}>
                {isThresholdSelected && <Check size={11} strokeWidth={3.5} />}
              </span>
            </button>

            <button
              type="button"
              role="radio"
              aria-checked={isManualSelected}
              onClick={() => handleSelectMode('MANUAL')}
              className={`py-3 px-3.5 rounded-xl flex items-center justify-between gap-2 transition-all cursor-pointer border-2 ${
                isManualSelected
                  ? 'bg-indigo-600 text-white border-indigo-600 shadow-md shadow-indigo-500/20 ring-2 ring-indigo-400/40'
                  : 'bg-white/60 dark:bg-slate-800/40 text-slate-500 dark:text-slate-400 border-transparent opacity-70 hover:opacity-100'
              }`}
            >
              <span className="text-xs sm:text-sm font-black inline-flex items-center gap-1">
                <span>Manual</span>
                <ChevronDown
                  size={14}
                  className={`transition-transform duration-200 ${isManualSelected ? 'rotate-180' : ''}`}
                />
              </span>
              <span className={`inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                isManualSelected
                  ? 'border-white bg-white text-indigo-600'
                  : 'border-slate-400 dark:border-slate-500 bg-transparent'
              }`}>
                {isManualSelected && <Check size={11} strokeWidth={3.5} />}
              </span>
            </button>
          </div>

          {isThresholdSelected && (
            <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-700/70">
              <div className="flex items-center justify-between gap-3 bg-slate-50 dark:bg-slate-900/70 p-3.5 rounded-2xl border border-slate-200/80 dark:border-slate-700/80">
                <div className="text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-200">
                  Start next APGAR timer when score is below:
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <input
                    type="number"
                    min={0}
                    max={10}
                    step={1}
                    value={lowApgarThreshold ?? 7}
                    onChange={(e) => handleThresholdChange(e.target.value)}
                    className="w-16 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-xl px-2.5 py-1.5 text-sm font-black text-center text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                  <span className="text-xs font-bold text-slate-400">/ 10</span>
                </div>
              </div>
            </div>
          )}

          {isManualSelected && (
            <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-700/70 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Always Turn On
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setAllManualAlwaysOnIntervals?.(true)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-black transition-colors cursor-pointer ${
                      allManualSelected
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-100 hover:bg-slate-200 dark:bg-slate-900 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    All On
                  </button>
                  <button
                    type="button"
                    onClick={() => setAllManualAlwaysOnIntervals?.(false)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-black transition-colors cursor-pointer ${
                      safeManualIntervals.length === 0
                        ? 'bg-slate-700 text-white dark:bg-slate-600'
                        : 'bg-slate-100 hover:bg-slate-200 dark:bg-slate-900 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    All Off
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                {ADDITIONAL_APGAR_INTERVALS.map((iv) => {
                  const isAlwaysOn = safeManualIntervals.includes(iv);
                  return (
                    <button
                      key={iv}
                      type="button"
                      onClick={() => toggleManualAlwaysOnInterval?.(iv)}
                      className={`py-3 px-3 rounded-2xl text-xs sm:text-sm font-black transition-all cursor-pointer border active:scale-95 ${
                        isAlwaysOn
                          ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                          : 'bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      <div>{iv}-Min</div>
                      <div className={`text-[10px] uppercase tracking-wider mt-0.5 ${
                        isAlwaysOn ? 'text-indigo-100' : 'text-slate-400'
                      }`}>
                        {isAlwaysOn ? 'Always On' : 'Off'}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Custom APGAR Wording */}
        <div className={`relative transition-all duration-500 rounded-[1.75rem] p-5 sm:p-6 bg-white dark:bg-slate-800/90 border border-slate-200/80 dark:border-slate-700/80 shadow-sm ${tourStep > 0 ? 'opacity-20 blur-sm' : ''}`}>
          <div className="flex items-start justify-between gap-4 mb-3">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="p-3 rounded-2xl shrink-0 bg-indigo-50 dark:bg-indigo-950/70 text-indigo-600 dark:text-indigo-400">
                <Type size={24} strokeWidth={2.5} />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-lg sm:text-xl font-black tracking-tight leading-snug text-slate-900 dark:text-white">
                    Custom APGAR Wording
                  </h3>
                  {hasUnsavedChanges ? (
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-amber-100 dark:bg-amber-950/70 text-amber-700 dark:text-amber-300 border border-amber-300/80 dark:border-amber-700/70">
                      Unsaved changes
                    </span>
                  ) : justSaved ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 border border-emerald-300/80 dark:border-emerald-700/70">
                      <Check size={12} strokeWidth={3} />
                      Saved
                    </span>
                  ) : null}
                </div>
                <p className="text-xs sm:text-sm font-medium text-slate-500 dark:text-slate-400 mt-0.5">
                  Leave a field blank to use its default.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleResetLabels}
              className="shrink-0 inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-extrabold bg-slate-100 hover:bg-slate-200 dark:bg-slate-900 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 transition-colors cursor-pointer"
              title="Reset APGAR labels to defaults"
            >
              <RotateCcw size={14} />
              <span>Reset</span>
            </button>
          </div>

          <div className="space-y-3 mt-4">
            {APGAR_CATEGORY_META.map((cat) => {
              const currentVal = draftLabels?.[cat.id] ?? '';
              return (
                <div key={cat.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 sm:gap-4">
                  <label
                    htmlFor={`apgar-label-${cat.id}`}
                    className="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400 sm:w-40 shrink-0"
                  >
                    {cat.defaultLabel}
                  </label>
                  <input
                    id={`apgar-label-${cat.id}`}
                    type="text"
                    value={currentVal}
                    placeholder={cat.defaultLabel}
                    onChange={(e) => handleDraftChange(cat.id, e.target.value)}
                    className="flex-1 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2 text-sm font-bold text-slate-800 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              );
            })}
          </div>

          <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-700/70 flex items-center justify-between gap-3">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              {hasUnsavedChanges
                ? 'Tap Save Labels to apply changes across APGAR views.'
                : 'All custom APGAR labels are up to date.'}
            </span>
            <button
              type="button"
              onClick={handleSaveLabels}
              disabled={!hasUnsavedChanges}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-black transition-all ${
                hasUnsavedChanges
                  ? 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-md shadow-indigo-500/20 cursor-pointer active:scale-95'
                  : 'bg-slate-100 dark:bg-slate-900 text-slate-400 dark:text-slate-500 cursor-not-allowed'
              }`}
            >
              <Save size={14} />
              <span>{justSaved && !hasUnsavedChanges ? 'Saved' : 'Save Labels'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};