import React, { createContext, useContext, useEffect, useState, useCallback, useMemo } from 'react';
import { useAudio } from '../hooks/useAudio';
import { useWakeLock } from '../hooks/useWakeLock';

const AppContext = createContext();

export const APGAR_INTERVALS = [1, 5, 10, 15, 20];
export const EXTENDED_APGAR_INTERVALS = [10, 15, 20];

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

  const [unlockedExtendedIntervals, setUnlockedExtendedIntervals] = useState(() => {
    try {
      const saved = localStorage.getItem('unlockedExtendedIntervals');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [minApgarThreshold, setMinApgarThreshold] = useState(() => {
    const saved = localStorage.getItem('minApgarThreshold');
    if (saved === null || saved === '' || saved === 'null') return null;
    const parsed = Number(saved);
    return Number.isNaN(parsed) ? null : parsed;
  });

  const [milestones, setMilestones] = useState(() => {
    const saved = localStorage.getItem('birthMilestones');
    return saved ? JSON.parse(saved) : { rom: null, crown: null, firstCry: null, placenta: null };
  });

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
    localStorage.setItem('minApgarThreshold', minApgarThreshold === null ? 'null' : String(minApgarThreshold));
  }, [minApgarThreshold]);
  useEffect(() => {
    localStorage.setItem('unlockedExtendedIntervals', JSON.stringify(unlockedExtendedIntervals));
  }, [unlockedExtendedIntervals]);

  useEffect(() => {
    localStorage.setItem('birthMilestones', JSON.stringify(milestones));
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

  const thresholdTriggeredExtended = useMemo(() => {
    if (minApgarThreshold === null || minApgarThreshold === undefined) return false;
    const allRecorded = [apgar1MinParams, apgar5MinParams, apgar10MinParams, apgar15MinParams, apgar20MinParams];
    return allRecorded.some(
      (p) => p && !p.skipped && !p.inProgress && typeof p.total === 'number' && p.total <= minApgarThreshold
    );
  }, [minApgarThreshold, apgar1MinParams, apgar5MinParams, apgar10MinParams, apgar15MinParams, apgar20MinParams]);

  const activeExtendedIntervals = useMemo(() => {
    const set = new Set(unlockedExtendedIntervals);
    if (thresholdTriggeredExtended) {
      EXTENDED_APGAR_INTERVALS.forEach((iv) => set.add(iv));
    }
    [10, 15, 20].forEach((iv) => {
      if (apgarParamsByInterval[iv]) set.add(iv);
    });
    return EXTENDED_APGAR_INTERVALS.filter((iv) => set.has(iv));
  }, [unlockedExtendedIntervals, thresholdTriggeredExtended, apgarParamsByInterval]);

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
    }

    setDeliveryStartTime(null);
    setRecordedTimeZone(null);
    setBodyOutTimes([]);
    setApgar1MinParams(null);
    setApgar5MinParams(null);
    setApgar10MinParams(null);
    setApgar15MinParams(null);
    setApgar20MinParams(null);
    setUnlockedExtendedIntervals([]);

    localStorage.removeItem('deliveryStartTime');
    localStorage.removeItem('recordedTimeZone');
    localStorage.removeItem('bodyOutTimes');
    localStorage.removeItem('apgar1MinParams');
    localStorage.removeItem('apgar5MinParams');
    localStorage.removeItem('apgar10MinParams');
    localStorage.removeItem('apgar15MinParams');
    localStorage.removeItem('apgar20MinParams');
    localStorage.removeItem('unlockedExtendedIntervals');
  };

  const markBodyOut = () => {
    if (!deliveryStartTime) {
      setDeliveryStartTime(Date.now());
      setRecordedTimeZone(Intl.DateTimeFormat().resolvedOptions().timeZone);
    }
    setBodyOutTimes(prev => prev.length === 0 ? [Date.now()] : prev);
  };

  const saveApgarScore = (interval, scoreData) => {
    if (interval === 1) setApgar1MinParams(scoreData);
    else if (interval === 5) setApgar5MinParams(scoreData);
    else if (interval === 10) setApgar10MinParams(scoreData);
    else if (interval === 15) setApgar15MinParams(scoreData);
    else if (interval === 20) setApgar20MinParams(scoreData);

    if (
      minApgarThreshold !== null &&
      scoreData &&
      !scoreData.skipped &&
      !scoreData.inProgress &&
      typeof scoreData.total === 'number' &&
      scoreData.total <= minApgarThreshold
    ) {
      setUnlockedExtendedIntervals((prev) => Array.from(new Set([...prev, ...EXTENDED_APGAR_INTERVALS])));
    }
  };

  const unlockAndOpenNextAdditionalApgar = () => {
    const nextInterval = EXTENDED_APGAR_INTERVALS.find((iv) => !activeExtendedIntervals.includes(iv));
    if (nextInterval) {
      setUnlockedExtendedIntervals((prev) => Array.from(new Set([...prev, nextInterval])));
      setManualModal(nextInterval);
      return nextInterval;
    }
    const firstUncompleted = EXTENDED_APGAR_INTERVALS.find((iv) => !apgarParamsByInterval[iv] || apgarParamsByInterval[iv]?.inProgress || apgarParamsByInterval[iv]?.skipped);
    const target = firstUncompleted || 10;
    setManualModal(target);
    return target;
  };

  const openApgarModal = (interval) => {
    if (EXTENDED_APGAR_INTERVALS.includes(interval)) {
      setUnlockedExtendedIntervals((prev) => Array.from(new Set([...prev, interval])));
    }
    setManualModal(interval);
  };

  const openAllApgarsModal = () => {
    const intervalsToOpen = [1, 5, ...activeExtendedIntervals];
    setManualModal(intervalsToOpen);
  };

  const closeManualModal = () => setManualModal(null);

  const playChimeWrapper = useCallback(() => {
    playChime(robotDingEnabled);
  }, [playChime, robotDingEnabled]);

  return (
    <AppContext.Provider value={{
      APGAR_CONFIG,
      APGAR_INTERVALS,
      EXTENDED_APGAR_INTERVALS,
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
      activeExtendedIntervals,
      minApgarThreshold,
      setMinApgarThreshold,
      unlockAndOpenNextAdditionalApgar,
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
      openAllApgarsModal,
      closeManualModal
    }}>
      {children}
    </AppContext.Provider>
  );
};

export const useAppContext = () => useContext(AppContext);