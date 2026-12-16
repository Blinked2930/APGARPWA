import React, { useState, useEffect, useRef } from 'react';
import { useAppContext } from '../context/AppProvider';
import { ApgarModal } from './ApgarModal';

export const ApgarOrchestrator = () => {
  const { bodyOutTimes, apgar1MinParams, apgar5MinParams, manualModal, closeManualModal, APGAR_CONFIG } = useAppContext();
  const [currentModal, setCurrentModal] = useState(null); // 1 or 5
  const promptedIntervals = useRef(new Set());

  useEffect(() => {
    if (bodyOutTimes.length === 0) {
      promptedIntervals.current.clear();
      setCurrentModal(null);
      return;
    }

    if (apgar1MinParams) {
      promptedIntervals.current.add(1);
    }
    if (apgar5MinParams) {
      promptedIntervals.current.add(5);
    }

    const firstBodyOut = bodyOutTimes[0];

    const checkIntervals = () => {
      const elapsed = Date.now() - firstBodyOut;

      if (
        elapsed >= APGAR_CONFIG.INTERVAL_2 &&
        !apgar5MinParams &&
        !promptedIntervals.current.has(5)
      ) {
        promptedIntervals.current.add(5);
        setCurrentModal(prev => (prev === null || prev === 1 ? 5 : prev));
        return;
      }

      if (
        elapsed >= APGAR_CONFIG.INTERVAL_1 &&
        !apgar1MinParams &&
        !promptedIntervals.current.has(1)
      ) {
        promptedIntervals.current.add(1);
        setCurrentModal(prev => (prev === null ? 1 : prev));
      }
    };

    checkIntervals();
    const interval = setInterval(checkIntervals, 1000);
    return () => clearInterval(interval);
  }, [bodyOutTimes, apgar1MinParams, apgar5MinParams, APGAR_CONFIG]);

  const handleAutoClose = () => {
    if (currentModal === 1) promptedIntervals.current.add(1);
    if (currentModal === 5) promptedIntervals.current.add(5);
    setCurrentModal(null);
  };

  if (manualModal) {
    return <ApgarModal interval={manualModal} onClose={closeManualModal} />;
  }

  if (!currentModal) return null;

  return <ApgarModal interval={currentModal} onClose={handleAutoClose} />;
};