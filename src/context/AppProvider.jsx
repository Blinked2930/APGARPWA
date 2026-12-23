import React, { createContext, useContext, useEffect, useState, useCallback, useMemo } from 'react';
import { useAudio } from '../hooks/useAudio';
import { useWakeLock } from '../hooks/useWakeLock';

const AppContext = createContext();

export const CORE_APGAR_INTERVALS = [1, 5];
export const ADDITIONAL_APGAR_INTERVALS = [10, 15, 20];
export const ALL_APGAR_INTERVALS = [1, 5, 10, 15, 20];

const APGAR_CONFIG = {
  INTERVAL_1: 60000,
  INTERVAL_2: 300000,
  INTERVAL_3: 600000,
  INTERVAL_4: 900000,
  INTERVAL_5: 1200000,
};

export const INTERVAL_TO_CONFIG_KEY = {
  1: 'INTERVAL_1',
  5: 'INTERVAL_2',
  10: 'INTERVAL_3',
  15: 'INTERVAL_4',
  20: 'INTERVAL_5',
};

const EMPTY_MILESTONES = { rom: null, crown: null, firstCry: null, placenta: null };

// Older builds kept a finished birth's milestones on screen for the next birth.
// Drop any that exactly match the last saved birth. Runs once per device.
const loadMilestones = () => {
  const saved = localStorage.getItem('birthMilestones');
  const current = saved ? JSON.parse(saved) : { ...EMPTY_MILESTONES };
  if (localStorage.getItem('carriedMilestonesCleared') === 'true') return current;
  try {
    const lastSaved = JSON.parse(localStorage.getItem('localBirthHistory') || '[]')[0]?.milestones || {};
    return Object.fromEntries(
      Object.entries(current).map(([key, ts]) => [key, ts && ts === lastSaved[key] ? null : ts])
    );
  } catch {
    return current;
  }
};

export const AppProvider = ({ children }) => {
  const [deliveryStartTime, setDeliveryStartTime] = useState(() => {
    const saved = localStorage.getItem('deliveryStartTime');
    return saved ? parseInt(saved, 10) : null;
  });

  const [recordedTimeZone, setRecordedTimeZone] = useState(() => {
    return localStorage.getItem('recordedTimeZone') || null;
  });

  const [bodyOutTimes, setBodyOutTimes] = useState(() => {
    const saved = localStorage.getItem('bodyOutTimes');
    return saved ? JSON.parse(saved) : [];
  });

  const [apgar1MinParams, setApgar1MinParams] = useState(() => {
    const saved = localStorage.getItem('apgar1MinParams');
    return saved ? JSON.parse(saved) : null;
  });

  const [apgar5MinParams, setApgar5MinParams] = useState(() => {
    const saved = localStorage.getItem('apgar5MinParams');
    return saved ? JSON.parse(saved) : null;
  });

  const [apgar10MinParams, setApgar10MinParams] = useState(() => {
    const saved = localStorage.getItem('apgar10MinParams');
    return saved ? JSON.parse(saved) : null;
  });

  const [apgar15MinParams, setApgar15MinParams] = useState(() => {
    const saved = localStorage.getItem('apgar15MinParams');
    return saved ? JSON.parse(saved) : null;
  });

  const [apgar20MinParams, setApgar20MinParams] = useState(() => {
    const saved = localStorage.getItem('apgar20MinParams');
    return saved ? JSON.parse(saved) : null;
  });

  // 'THRESHOLD' or 'MANUAL'
  const [additionalApgarMode, setAdditionalApgarMode] = useState(() => {
    const saved = localStorage.getItem('additionalApgarMode');
    return saved === 'MANUAL' ? 'MANUAL' : 'THRESHOLD';
  });

  // Intervals (10, 15, 20) selected to always be on when mode is 'MANUAL'
  const [manualAlwaysOnIntervals, setManualAlwaysOnIntervals] = useState(() => {
    try {
      const saved = localStorage.getItem('manualAlwaysOnIntervals');
      if (!saved) return [];
      const parsed = JSON.parse(saved);
      return Array.isArray(parsed)
        ? ADDITIONAL_APGAR_INTERVALS.filter((iv) => parsed.includes(iv))
        : [];
    } catch {
      return [];
    }
  });

  // Low APGAR score threshold used when mode is 'THRESHOLD' (score < threshold starts next interval)
  const [lowApgarThreshold, setLowApgarThreshold] = useState(() => {
    const saved = localStorage.getItem('lowApgarThreshold');
    if (saved === null || saved === '' || saved === 'null') return 7;
    const num = Number(saved);
    return Number.isNaN(num) ? 7 : Math.max(0, Math.min(10, Math.floor(num)));
  });

  // Additional intervals (10, 15, 20) triggered by threshold or added in-session on the timer page
  const [runtimeAdditionalIntervals, setRuntimeAdditionalIntervals] = useState(() => {
    try {
      const saved = localStorage.getItem('runtimeAdditionalIntervals');
      if (!saved) return [];
      const parsed = JSON.parse(saved);
      return Array.isArray(parsed)
        ? ADDITIONAL_APGAR_INTERVALS.filter((iv) => parsed.includes(iv))
        : [];
    } catch {
      return [];
    }
  });

  const [milestones, setMilestones] = useState(loadMilestones);

  const [audioMode, setAudioMode] = useState(() => {
    return localStorage.getItem('audioMode') || 'VOICE';
  });

  const [visualFlash, setVisualFlash] = useState(() => {
    const saved = localStorage.getItem('visualFlash');
    return saved !== null ? JSON.parse(saved) : true;
  });

  const [vibrateEnabled, setVibrateEnabled] = useState(() => {
    const saved = localStorage.getItem('vibrateEnabled');
    return saved !== null ? JSON.parse(saved) : true;
  });

  const [showMilestones, setShowMilestones] = useState(() => {
    const saved = localStorage.getItem('showMilestones');
    return saved !== null ? JSON.parse(saved) : true;
  });

  const [robotDingEnabled, setRobotDingEnabled] = useState(() => {
    const saved = localStorage.getItem('robotDingEnabled');
    return saved !== null ? JSON.parse(saved) : true;
  });

  const [customApgarLabels, setCustomApgarLabels] = useState(() => {
    try {
      const saved = localStorage.getItem('customApgarLabels');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  const [manualModal, setManualModal] = useState(null);

  const { initAudio, playChime, speakTime } = useAudio();
  const { requestWakeLock, releaseWakeLock } = useWakeLock();

  useEffect(() => { localStorage.setItem('audioMode', audioMode); }, [audioMode]);
  useEffect(() => { localStorage.setItem('visualFlash', JSON.stringify(visualFlash)); }, [visualFlash]);
  useEffect(() => { localStorage.setItem('vibrateEnabled', JSON.stringify(vibrateEnabled)); }, [vibrateEnabled]);
  useEffect(() => { localStorage.setItem('showMilestones', JSON.stringify(showMilestones)); }, [showMilestones]);
  useEffect(() => { localStorage.setItem('robotDingEnabled', JSON.stringify(robotDingEnabled)); }, [robotDingEnabled]);
  useEffect(() => { localStorage.setItem('customApgarLabels', JSON.stringify(customApgarLabels)); }, [customApgarLabels]);
  useEffect(() => {
    localStorage.setItem('additionalApgarMode', additionalApgarMode);
  }, [additionalApgarMode]);
  useEffect(() => {
    localStorage.setItem('manualAlwaysOnIntervals', JSON.stringify(manualAlwaysOnIntervals));
  }, [manualAlwaysOnIntervals]);
  useEffect(() => {
    localStorage.setItem('lowApgarThreshold', String(lowApgarThreshold));
  }, [lowApgarThreshold]);
  useEffect(() => {
    localStorage.setItem('runtimeAdditionalIntervals', JSON.stringify(runtimeAdditionalIntervals));
  }, [runtimeAdditionalIntervals]);

  useEffect(() => {
    localStorage.setItem('birthMilestones', JSON.stringify(milestones));
    localStorage.setItem('carriedMilestonesCleared', 'true');
  }, [milestones]);

  useEffect(() => {
    if (deliveryStartTime) {
      localStorage.setItem('deliveryStartTime', deliveryStartTime.toString());
      if (recordedTimeZone) localStorage.setItem('recordedTimeZone', recordedTimeZone);
      requestWakeLock();
    } else {
      localStorage.removeItem('deliveryStartTime');
      localStorage.removeItem('recordedTimeZone');
      releaseWakeLock();
    }
  }, [deliveryStartTime, recordedTimeZone, requestWakeLock, releaseWakeLock]);

  useEffect(() => {
    if (bodyOutTimes.length > 0) localStorage.setItem('bodyOutTimes', JSON.stringify(bodyOutTimes));
    else localStorage.removeItem('bodyOutTimes');
  }, [bodyOutTimes]);

  useEffect(() => {
    if (apgar1MinParams) localStorage.setItem('apgar1MinParams', JSON.stringify(apgar1MinParams));
    else localStorage.removeItem('apgar1MinParams');
  }, [apgar1MinParams]);

  useEffect(() => {
    if (apgar5MinParams) localStorage.setItem('apgar5MinParams', JSON.stringify(apgar5MinParams));
    else localStorage.removeItem('apgar5MinParams');
  }, [apgar5MinParams]);

  useEffect(() => {
    if (apgar10MinParams) localStorage.setItem('apgar10MinParams', JSON.stringify(apgar10MinParams));
    else localStorage.removeItem('apgar10MinParams');
  }, [apgar10MinParams]);

  useEffect(() => {
    if (apgar15MinParams) localStorage.setItem('apgar15MinParams', JSON.stringify(apgar15MinParams));
    else localStorage.removeItem('apgar15MinParams');
  }, [apgar15MinParams]);

  useEffect(() => {
    if (apgar20MinParams) localStorage.setItem('apgar20MinParams', JSON.stringify(apgar20MinParams));
    else localStorage.removeItem('apgar20MinParams');
  }, [apgar20MinParams]);

  const apgarParamsByInterval = useMemo(() => ({
    1: apgar1MinParams,
    5: apgar5MinParams,
    10: apgar10MinParams,
    15: apgar15MinParams,
    20: apgar20MinParams,
  }), [apgar1MinParams, apgar5MinParams, apgar10MinParams, apgar15MinParams, apgar20MinParams]);

  const activeAdditionalIntervals = useMemo(() => {
    const safeRuntime = Array.isArray(runtimeAdditionalIntervals) ? runtimeAdditionalIntervals : [];
    const safeManual = Array.isArray(manualAlwaysOnIntervals) ? manualAlwaysOnIntervals : [];
    const set = new Set(safeRuntime);

    if (additionalApgarMode === 'MANUAL') {
      safeManual.forEach((iv) => set.add(iv));
    }

    ADDITIONAL_APGAR_INTERVALS.forEach((iv) => {
      if (apgarParamsByInterval[iv]) set.add(iv);
    });

    return ADDITIONAL_APGAR_INTERVALS.filter((iv) => set.has(iv));
  }, [additionalApgarMode, manualAlwaysOnIntervals, runtimeAdditionalIntervals, apgarParamsByInterval]);

  const toggleManualAlwaysOnInterval = useCallback((interval) => {
    if (!ADDITIONAL_APGAR_INTERVALS.includes(interval)) return;
    setManualAlwaysOnIntervals((prev) => {
      const base = Array.isArray(prev) ? prev : [];
      return base.includes(interval)
        ? base.filter((iv) => iv !== interval)
        : ADDITIONAL_APGAR_INTERVALS.filter((iv) => base.includes(iv) || iv === interval);
    });
  }, []);

  const setAllManualAlwaysOnIntervals = useCallback((enabled) => {
    setManualAlwaysOnIntervals(enabled ? [...ADDITIONAL_APGAR_INTERVALS] : []);
  }, []);

  const toggleAudioMode = () => {
    initAudio();
    setAudioMode(prev => prev === 'MUTE' ? 'VOICE' : prev === 'VOICE' ? 'CHIME' : 'MUTE');
  };

  const toggleVisualFlash = () => setVisualFlash(prev => !prev);
  const toggleVibrate = () => setVibrateEnabled(prev => !prev);
  const toggleShowMilestones = () => setShowMilestones(prev => !prev);
  const toggleRobotDing = () => setRobotDingEnabled(prev => !prev);

  const saveCustomApgarLabels = (nextLabels = {}) => {
    const cleaned = {};
    Object.entries(nextLabels).forEach(([key, val]) => {
      if (typeof val === 'string' && val.trim().length > 0) {
        cleaned[key] = val.trim();
      }
    });
    setCustomApgarLabels(cleaned);
    localStorage.setItem('customApgarLabels', JSON.stringify(cleaned));
  };

  const resetApgarLabels = () => {
    setCustomApgarLabels({});
    localStorage.removeItem('customApgarLabels');
  };

  const vibrateAlert = useCallback((pattern = [180, 80, 180]) => {
    if (!vibrateEnabled) return false;
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        return navigator.vibrate(pattern);
      }
    } catch (e) {
      console.error('Vibration failed', e);
    }
    return false;
  }, [vibrateEnabled]);

  const setMilestoneTime = (key, timestamp) => {
    setMilestones(prev => ({
      ...prev,
      [key]: timestamp
    }));
  };

  const toggleMilestone = (key) => {
    setMilestones(prev => ({
      ...prev,
      [key]: prev[key] ? null : Date.now()
    }));
  };

  const startDelivery = () => {
    initAudio();
    if (!deliveryStartTime) {
      setDeliveryStartTime(Date.now());
      setRecordedTimeZone(Intl.DateTimeFormat().resolvedOptions().timeZone);
    }
  };

  const stopDelivery = (saveToHistory = false) => {
    if (saveToHistory && deliveryStartTime) {
      const newSession = {
        id: Date.now().toString(),
        recordedTimeZone,
        deliveryStartTime,
        bodyOutTimes,
        apgar1MinParams,
        apgar5MinParams,
        apgar10MinParams,
        apgar15MinParams,
        apgar20MinParams,
        milestones
      };
      const existingHistory = JSON.parse(localStorage.getItem('localBirthHistory') || '[]');
      existingHistory.unshift(newSession);
      localStorage.setItem('localBirthHistory', JSON.stringify(existingHistory));
      // This birth is saved, so the next one starts with no milestones
      setMilestones({ ...EMPTY_MILESTONES });
    }

    setDeliveryStartTime(null);
    setRecordedTimeZone(null);
    setBodyOutTimes([]);
    setApgar1MinParams(null);
    setApgar5MinParams(null);
    setApgar10MinParams(null);
    setApgar15MinParams(null);
    setApgar20MinParams(null);
    setRuntimeAdditionalIntervals([]);

    localStorage.removeItem('deliveryStartTime');
    localStorage.removeItem('recordedTimeZone');
    localStorage.removeItem('bodyOutTimes');
    localStorage.removeItem('apgar1MinParams');
    localStorage.removeItem('apgar5MinParams');
    localStorage.removeItem('apgar10MinParams');
    localStorage.removeItem('apgar15MinParams');
    localStorage.removeItem('apgar20MinParams');
    localStorage.removeItem('runtimeAdditionalIntervals');
  };

  const markBodyOut = () => {
    if (!deliveryStartTime) {
      setDeliveryStartTime(Date.now());
      setRecordedTimeZone(Intl.DateTimeFormat().resolvedOptions().timeZone);
    }
    setBodyOutTimes(prev => prev.length === 0 ? [Date.now()] : prev);
  };

  const addAdditionalApgarInterval = useCallback((interval) => {
    if (!ADDITIONAL_APGAR_INTERVALS.includes(interval)) return;
    setRuntimeAdditionalIntervals((prev) => {
      const base = Array.isArray(prev) ? prev : [];
      return ADDITIONAL_APGAR_INTERVALS.filter((iv) => base.includes(iv) || iv === interval);
    });
  }, []);

  const addNextAdditionalApgarInterval = useCallback(() => {
    const nextIv = ADDITIONAL_APGAR_INTERVALS.find((iv) => !activeAdditionalIntervals.includes(iv));
    if (nextIv) {
      setRuntimeAdditionalIntervals((prev) => {
        const base = Array.isArray(prev) ? prev : [];
        return ADDITIONAL_APGAR_INTERVALS.filter((iv) => base.includes(iv) || iv === nextIv);
      });
      return nextIv;
    }
    return null;
  }, [activeAdditionalIntervals]);

  const saveApgarScore = (interval, scoreData) => {
    if (interval === 1) setApgar1MinParams(scoreData);
    else if (interval === 5) setApgar5MinParams(scoreData);
    else if (interval === 10) setApgar10MinParams(scoreData);
    else if (interval === 15) setApgar15MinParams(scoreData);
    else if (interval === 20) setApgar20MinParams(scoreData);

    const isCompletedScore =
      scoreData &&
      !scoreData.skipped &&
      !scoreData.inProgress &&
      typeof scoreData.total === 'number';

    if (
      isCompletedScore &&
      additionalApgarMode === 'THRESHOLD' &&
      lowApgarThreshold !== null &&
      scoreData.total < lowApgarThreshold
    ) {
      const nextTriggered = ADDITIONAL_APGAR_INTERVALS.find(
        (iv) => iv > interval && !activeAdditionalIntervals.includes(iv)
      ) || ADDITIONAL_APGAR_INTERVALS.find(
        (iv) => !activeAdditionalIntervals.includes(iv)
      );

      if (nextTriggered) {
        setRuntimeAdditionalIntervals((prev) => {
          const base = Array.isArray(prev) ? prev : [];
          return ADDITIONAL_APGAR_INTERVALS.filter((iv) => base.includes(iv) || iv === nextTriggered);
        });
      }
    }
  };

  const openApgarModal = (interval) => {
    if (ADDITIONAL_APGAR_INTERVALS.includes(interval)) {
      addAdditionalApgarInterval(interval);
    }
    setManualModal(interval);
  };

  const closeManualModal = () => setManualModal(null);

  const playChimeWrapper = useCallback(() => {
    playChime(robotDingEnabled);
  }, [playChime, robotDingEnabled]);

  return (
    <AppContext.Provider value={{
      APGAR_CONFIG,
      CORE_APGAR_INTERVALS,
      ADDITIONAL_APGAR_INTERVALS,
      ALL_APGAR_INTERVALS,
      INTERVAL_TO_CONFIG_KEY,
      recordedTimeZone,
      deliveryStartTime,
      bodyOutTimes,
      apgar1MinParams,
      apgar5MinParams,
      apgar10MinParams,
      apgar15MinParams,
      apgar20MinParams,
      apgarParamsByInterval,
      additionalApgarMode,
      setAdditionalApgarMode,
      manualAlwaysOnIntervals,
      toggleManualAlwaysOnInterval,
      setAllManualAlwaysOnIntervals,
      lowApgarThreshold,
      setLowApgarThreshold,
      activeAdditionalIntervals,
      addAdditionalApgarInterval,
      addNextAdditionalApgarInterval,
      audioMode,
      milestones,
      visualFlash,
      vibrateEnabled,
      showMilestones,
      robotDingEnabled,
      customApgarLabels,
      startDelivery,
      stopDelivery,
      markBodyOut,
      saveApgarScore,
      toggleAudioMode,
      toggleVisualFlash,
      toggleVibrate,
      vibrateAlert,
      toggleShowMilestones,
      toggleRobotDing,
      saveCustomApgarLabels,
      resetApgarLabels,
      setMilestoneTime,
      toggleMilestone,
      playChime: playChimeWrapper,
      speakTime,
      manualModal,
      setManualModal,
      openApgarModal,
      closeManualModal
    }}>
      {children}
    </AppContext.Provider>
  );
};

export const useAppContext = () => useContext(AppContext);