import React, { useState, useEffect, useRef } from 'react';
import { useAppContext } from '../context/AppProvider';
import { ApgarModal } from './ApgarModal';

export const ApgarOrchestrator = () => {
  const {
    bodyOutTimes,
    apgarParamsByInterval,
    activeAdditionalIntervals,
    manualModal,
    setManualModal,
    closeManualModal,
    APGAR_CONFIG
  } = useAppContext();

  const [currentModal, setCurrentModal] = useState(null);
  const promptedIntervals = useRef(new Set());

  useEffect(() => {
    if (bodyOutTimes.length === 0) {
      promptedIntervals.current.clear();
      setCurrentModal(null);
      return;
    }

    [1, 5, ...activeAdditionalIntervals].forEach((iv) => {
      if (apgarParamsByInterval[iv]) {
        promptedIntervals.current.add(iv);
      }
    });

    const firstBodyOut = bodyOutTimes[0];

    const checkIntervals = () => {
      const elapsed = Date.now() - firstBodyOut;
      const intervalsToCheck = [
        ...activeAdditionalIntervals
          .slice()
          .reverse()
          .map((iv) => ({
            iv,
            ms: iv === 10 ? APGAR_CONFIG.INTERVAL_3 : iv === 15 ? APGAR_CONFIG.INTERVAL_4 : APGAR_CONFIG.INTERVAL_5,
          })),
        { iv: 5, ms: APGAR_CONFIG.INTERVAL_2 },
        { iv: 1, ms: APGAR_CONFIG.INTERVAL_1 },
      ];

      for (const { iv, ms } of intervalsToCheck) {
        if (elapsed >= ms && !apgarParamsByInterval[iv] && !promptedIntervals.current.has(iv)) {
          promptedIntervals.current.add(iv);
          setCurrentModal((prev) => (prev === null || prev < iv ? iv : prev));
          return;
        }
      }
    };

    checkIntervals();
    const interval = setInterval(checkIntervals, 1000);
    return () => clearInterval(interval);
  }, [bodyOutTimes, apgarParamsByInterval, activeAdditionalIntervals, APGAR_CONFIG]);

  const handleAutoClose = () => {
    if (currentModal) promptedIntervals.current.add(currentModal);
    setCurrentModal(null);
  };

  if (Array.isArray(manualModal) && manualModal.length > 0) {
    const [activeInterval, ...restQueue] = manualModal;
    return (
      <ApgarModal
        key={`queue-${activeInterval}-${restQueue.length}`}
        interval={activeInterval}
        queueRemaining={restQueue.length}
        onAdvanceQueue={() => {
          if (restQueue.length > 0) setManualModal(restQueue);
          else closeManualModal();
        }}
        onClose={closeManualModal}
      />
    );
  }

  if (typeof manualModal === 'number') {
    return (
      <ApgarModal
        key={`single-${manualModal}`}
        interval={manualModal}
        onClose={closeManualModal}
      />
    );
  }

  if (!currentModal) return null;

  return (
    <ApgarModal
      key={`auto-${currentModal}`}
      interval={currentModal}
      onClose={handleAutoClose}
    />
  );
};