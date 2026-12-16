import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { useAudio } from '../hooks/useAudio';
import { useWakeLock } from '../hooks/useWakeLock';

const AppContext = createContext();

const APGAR_CONFIG = {
  INTERVAL_1: 60000,
  INTERVAL_2: 300000,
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

    localStorage.removeItem('deliveryStartTime');
    localStorage.removeItem('recordedTimeZone');
    localStorage.removeItem('bodyOutTimes');
    localStorage.removeItem('apgar1MinParams');
    localStorage.removeItem('apgar5MinParams');
  };

  const markBodyOut = () => {
    if (!deliveryStartTime) {
      setDeliveryStartTime(Date.now());
      setRecordedTimeZone(Intl.DateTimeFormat().resolvedOptions().timeZone);
    }
    setBodyOutTimes(prev => prev.length === 0 ? [Date.now()] : prev);
  };

  const saveApgarScore = (interval, scoreData) => {
    if (interval === 1) {
      setApgar1MinParams(scoreData);
    } else if (interval === 5) {
      setApgar5MinParams(scoreData);
    }
  };

  const openApgarModal = (interval) => setManualModal(interval);
  const closeManualModal = () => setManualModal(null);

  const playChimeWrapper = useCallback(() => {
    playChime(robotDingEnabled);
  }, [playChime, robotDingEnabled]);

  return (
    <AppContext.Provider value={{
      APGAR_CONFIG, recordedTimeZone, deliveryStartTime, bodyOutTimes, apgar1MinParams,
      apgar5MinParams, audioMode, milestones, visualFlash, vibrateEnabled, showMilestones,
      robotDingEnabled, customApgarLabels, startDelivery, stopDelivery, markBodyOut,
      saveApgarScore, toggleAudioMode, toggleVisualFlash, toggleVibrate, vibrateAlert,
      toggleShowMilestones, toggleRobotDing, saveCustomApgarLabels, resetApgarLabels,
      setMilestoneTime, toggleMilestone, playChime: playChimeWrapper, speakTime,
      manualModal, openApgarModal, closeManualModal
    }}>
      {children}
    </AppContext.Provider>
  );
};

export const useAppContext = () => useContext(AppContext);