// src/App.jsx
import React, { useState, useEffect } from 'react';
import { AppProvider, useAppContext } from './context/AppProvider';
import { Stopwatch } from './components/Stopwatch';
import { MilestoneStrip } from './components/MilestoneStrip';
import { AudioToggle } from './components/AudioToggle';
import { BodyOutButton } from './components/BodyOutButton';
import { SummaryScreen } from './components/SummaryScreen';
import { ApgarOrchestrator } from './components/ApgarOrchestrator';
import { ApgarTimer } from './components/ApgarTimer';
import { HistoryTab } from './components/HistoryTab';
import { SettingsTab } from './components/SettingsTab';
import { InstallScreen } from './components/InstallScreen';
import { TutorialScreen } from './components/TutorialScreen';
import { UiTour } from './components/UiTour';
import { Clock, BookCopy, Settings as SettingsIcon, ChevronRight } from 'lucide-react';

const isIntervalFinished = (params) => {
  if (!params) return false;
  if (params.skipped) return true;
  return !params.inProgress;
};

const MainTimerView = () => {
  const {
    bodyOutTimes,
    apgar1MinParams,
    apgar5MinParams,
    apgar10MinParams,
    apgar15MinParams,
    apgar20MinParams,
    apgarParamsByInterval,
    activeAdditionalIntervals = [],
    showMilestones,
    isRunning,
    elapsed,
    startTime
  } = useAppContext();

  const hasStarted = Boolean(isRunning || startTime || (elapsed && elapsed > 0) || bodyOutTimes.length > 0);

  const paramsByInterval = {
    1: apgar1MinParams ?? apgarParamsByInterval?.[1] ?? null,
    5: apgar5MinParams ?? apgarParamsByInterval?.[5] ?? null,
    10: apgar10MinParams ?? apgarParamsByInterval?.[10] ?? null,
    15: apgar15MinParams ?? apgarParamsByInterval?.[15] ?? null,
    20: apgar20MinParams ?? apgarParamsByInterval?.[20] ?? null,
  };

  const activeExtendedIntervals = [10, 15, 20].filter(
    (iv) => activeAdditionalIntervals.includes(iv) || Boolean(paramsByInterval[iv])
  );

  const finalInterval = activeExtendedIntervals.length > 0
    ? Math.max(...activeExtendedIntervals)
    : 5;

  const isSummaryReady =
    isIntervalFinished(paramsByInterval[1]) &&
    isIntervalFinished(paramsByInterval[5]) &&
    activeExtendedIntervals.every((iv) => isIntervalFinished(paramsByInterval[iv])) &&
    isIntervalFinished(paramsByInterval[finalInterval]);

  return (
    <div
      className={`flex-1 w-full max-w-2xl flex flex-col items-center px-3 sm:px-4 mx-auto relative z-20 ${
        hasStarted ? 'justify-start gap-3 sm:gap-4' : 'justify-center gap-3 sm:gap-4'
      }`}
    >
      {showMilestones && !isSummaryReady && (
        <div className="w-full">
          <MilestoneStrip />
        </div>
      )}

      <div>
        <Stopwatch canReset={!isSummaryReady} />
      </div>

      {!isSummaryReady && (
        <div className="w-full flex flex-col gap-2.5 sm:gap-3">
          <div className="w-full grid grid-cols-4 sm:grid-cols-5 gap-2.5 sm:gap-3">
            <div className="col-span-1 h-[5rem] sm:h-[6rem]"><AudioToggle /></div>
            <div className="col-span-3 sm:col-span-4 h-[5rem] sm:h-[6rem]"><BodyOutButton /></div>
          </div>
          {bodyOutTimes.length > 0 && <ApgarTimer />}
        </div>
      )}

      {isSummaryReady && (
        <div className="w-full flex flex-col gap-3">
          <SummaryScreen />
        </div>
      )}

      <ApgarOrchestrator />
    </div>
  );
};

const AppContent = () => {
  const [activeTab, setActiveTab] = useState('timer');
  const [flow, setFlow] = useState({ isStandalone: true, tutorialDone: true, settingsDone: true, uiTourStep: 0 });
  const [showBridge, setShowBridge] = useState(false);

  useEffect(() => {
    const standalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone || document.referrer.includes('android-app://');
    const tutorialDone = localStorage.getItem('tutorialCompleted') === 'true';
    const settingsDone = localStorage.getItem('settingsTutorialCompleted') === 'true';
    const uiTourDone = localStorage.getItem('uiTourCompleted') === 'true';

    setFlow({
      isStandalone: standalone,
      tutorialDone,
      settingsDone,
      uiTourStep: (standalone && tutorialDone && settingsDone && !uiTourDone) ? 1 : 0
    });
  }, []);

  const finishUiTour = () => {
    localStorage.setItem('uiTourCompleted', 'true');
    setFlow(prev => ({ ...prev, uiTourStep: 0 }));
    setActiveTab('timer');
  };

  const skipAllSetup = () => {
    localStorage.setItem('tutorialCompleted', 'true');
    localStorage.setItem('settingsTutorialCompleted', 'true');
    localStorage.setItem('uiTourCompleted', 'true');
    setShowBridge(false);
    setFlow(prev => ({
      ...prev,
      tutorialDone: true,
      settingsDone: true,
      uiTourStep: 0,
    }));
    setActiveTab('timer');
  };

  if (!flow.isStandalone) return <InstallScreen onBypass={() => setFlow({ ...flow, isStandalone: true })} />;

  if (!flow.tutorialDone) return (
    <TutorialScreen
      onComplete={() => {
        localStorage.setItem('tutorialCompleted', 'true');
        setFlow({ ...flow, tutorialDone: true });
        setShowBridge(true);
      }}
      onSkip={skipAllSetup}
    />
  );

  if (showBridge) return (
    <div className="min-h-[100dvh] bg-slate-50 dark:bg-slate-950 flex flex-col items-center justify-center p-8 text-center transition-colors">
      <div className="w-20 h-20 bg-indigo-100 dark:bg-indigo-500/20 text-indigo-500 dark:text-indigo-400 rounded-3xl flex items-center justify-center mb-8 animate-bounce shadow-inner">
        <SettingsIcon size={40} />
      </div>
      <h1 className="text-4xl font-black text-slate-900 dark:text-white mb-4 tracking-tight">Almost Ready</h1>
      <p className="text-slate-500 dark:text-slate-400 font-medium text-lg mb-10 max-w-xs leading-relaxed">
        Now let's quickly customize your BirthTimer settings to fit your workflow.
      </p>
      <div className="flex flex-col gap-3 w-full max-w-xs">
        <button
          type="button"
          onClick={() => setShowBridge(false)}
          className="w-full py-5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xl flex items-center justify-center gap-2 transition-all active:scale-95 shadow-lg shadow-indigo-500/20 cursor-pointer"
        >
          Setup Settings <ChevronRight strokeWidth={3} />
        </button>
        <button
          type="button"
          onClick={skipAllSetup}
          className="w-full py-3.5 rounded-2xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 font-bold text-base transition-all cursor-pointer"
        >
          Skip Setup
        </button>
      </div>
    </div>
  );

  const isSettingsTour = !flow.settingsDone;
  const isUiTour = flow.uiTourStep > 0;
  const uiTourTab = flow.uiTourStep === 2 ? 'history' : (flow.uiTourStep === 3 ? 'settings' : 'timer');
  const currentTab = isSettingsTour ? 'settings' : (isUiTour ? uiTourTab : activeTab);

  return (
    <div className="min-h-[100dvh] w-full text-slate-900 dark:text-slate-100 font-sans flex flex-col transition-colors bg-slate-50 dark:bg-slate-950 relative">
      <div className="flex-1 w-full overflow-y-auto overflow-x-hidden z-10 relative flex flex-col pb-[calc(96px+env(safe-area-inset-bottom))] pt-[calc(max(env(safe-area-inset-top),1.25rem)+1.5rem)]">
        {currentTab === 'timer' && (
          <div className="flex-1 flex flex-col w-full">
            <MainTimerView />
          </div>
        )}

        {currentTab === 'history' && (
          <div className="flex-1 w-full">
            <HistoryTab />
          </div>
        )}

        {currentTab === 'settings' && (
          <div className="flex-1 w-full">
            <SettingsTab
              isWalkthrough={isSettingsTour}
              onCompleteWalkthrough={() => {
                localStorage.setItem('settingsTutorialCompleted', 'true');
                setFlow({ ...flow, settingsDone: true, uiTourStep: 1 });
                setActiveTab('timer');
              }}
              onSkipWalkthrough={skipAllSetup}
            />
          </div>
        )}
      </div>

      <UiTour
        step={flow.uiTourStep}
        onNext={() => setFlow({ ...flow, uiTourStep: flow.uiTourStep + 1 })}
        onFinish={finishUiTour}
      />

      <div className={`fixed bottom-0 inset-x-0 bg-white/90 dark:bg-slate-950/90 backdrop-blur-2xl border-t border-slate-200/50 dark:border-white/5 p-2 pb-[max(env(safe-area-inset-bottom),0.5rem)] flex justify-center gap-2 sm:gap-4 z-40 ${(isSettingsTour || isUiTour) ? 'pointer-events-none' : ''}`}>
        <button
          data-tour-tab="timer"
          onClick={() => setActiveTab('timer')}
          className={`flex-1 max-w-[150px] h-[64px] flex flex-col items-center justify-center rounded-2xl font-bold gap-1 transition-all active:scale-95 touch-manipulation ${currentTab === 'timer' ? 'text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-500/10 shadow-sm border border-indigo-100 dark:border-indigo-500/20' : 'text-slate-400 dark:text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-900 border border-transparent'}`}
        >
          <Clock className="w-[22px] h-[22px] shrink-0" strokeWidth={2.5} />
          <span className="text-[10px] sm:text-[11px] uppercase tracking-wider">Active</span>
        </button>

        <button
          data-tour-tab="history"
          onClick={() => setActiveTab('history')}
          className={`flex-1 max-w-[150px] h-[64px] flex flex-col items-center justify-center rounded-2xl font-bold gap-1 transition-all active:scale-95 touch-manipulation ${currentTab === 'history' ? 'text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-500/10 shadow-sm border border-indigo-100 dark:border-indigo-500/20' : 'text-slate-400 dark:text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-900 border border-transparent'}`}
        >
          <BookCopy className="w-[22px] h-[22px] shrink-0" strokeWidth={2.5} />
          <span className="text-[10px] sm:text-[11px] uppercase tracking-wider">History</span>
        </button>

        <button
          data-tour-tab="settings"
          onClick={() => setActiveTab('settings')}
          className={`flex-1 max-w-[150px] h-[64px] flex flex-col items-center justify-center rounded-2xl font-bold gap-1 transition-all active:scale-95 touch-manipulation ${currentTab === 'settings' ? 'text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-500/10 shadow-sm border border-indigo-100 dark:border-indigo-500/20' : 'text-slate-400 dark:text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-900 border border-transparent'}`}
        >
          <SettingsIcon className="w-[22px] h-[22px] shrink-0" strokeWidth={2.5} />
          <span className="text-[10px] sm:text-[11px] uppercase tracking-wider">Settings</span>
        </button>
      </div>
    </div>
  );
};

export default function App() { return (<AppProvider><AppContent /></AppProvider>); }