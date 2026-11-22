import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { getPendingAlarms } from '../services/task.service';
import AlarmModal from './AlarmModal';

const AlarmContext = createContext(null);
const SNOOZE_DURATION = 10 * 60 * 1000;
const POLL_INTERVAL = 30 * 1000;

const getAlarmKey = (alarm) => `${alarm.id}:${alarm.dueDate || ''}`;

const readDismissedAlarms = (userId) => {
  try {
    const stored = localStorage.getItem(`taskflow_dismissed_alarms_${userId}`);
    return new Set(stored ? JSON.parse(stored) : []);
  } catch (error) {
    console.error('Unable to read dismissed alarms:', error);
    return new Set();
  }
};

export function AlarmProvider({ children }) {
  const { user } = useAuth();
  const [alarm, setAlarm] = useState(null);
  const alarmRef = useRef(null);
  const dismissedAlarms = useRef(new Set());
  const snoozedAlarms = useRef(new Map());
  const snoozeTimeouts = useRef(new Map());

  useEffect(() => {
    alarmRef.current = alarm;
  }, [alarm]);

  useEffect(() => {
    if (!user?.id) {
      setAlarm(null);
      return undefined;
    }

    let active = true;
    dismissedAlarms.current = readDismissedAlarms(user.id);
    const loadAlarms = async () => {
      try {
        const { data } = await getPendingAlarms();
        if (!active) return;

        const pendingAlarms = data.alarms;
        const pendingKeys = new Set(pendingAlarms.map(getAlarmKey));
        const staleDismissals = [...dismissedAlarms.current].filter((key) => !pendingKeys.has(key));
        if (staleDismissals.length > 0) {
          staleDismissals.forEach((key) => dismissedAlarms.current.delete(key));
          try {
            localStorage.setItem(
              `taskflow_dismissed_alarms_${user.id}`,
              JSON.stringify([...dismissedAlarms.current])
            );
          } catch (error) {
            console.error('Unable to update dismissed alarms:', error);
          }
        }

        const currentAlarm = alarmRef.current;
        if (currentAlarm && !currentAlarm.isTest &&
          !pendingAlarms.some((pending) => pending.id === currentAlarm.id)) {
          setAlarm(null);
        }
        if (currentAlarm?.isTest) return;

        const nextAlarm = pendingAlarms.find((pending) => {
          const key = getAlarmKey(pending);
          const snoozeUntil = snoozedAlarms.current.get(key);
          if (snoozeUntil && snoozeUntil <= Date.now()) {
            snoozedAlarms.current.delete(key);
          }
          return !dismissedAlarms.current.has(key) && (!snoozeUntil || snoozeUntil <= Date.now());
        });

        if (nextAlarm && getAlarmKey(currentAlarm || {}) !== getAlarmKey(nextAlarm)) {
          setAlarm({ ...nextAlarm, key: getAlarmKey(nextAlarm) });
        }
      } catch (error) {
        if (active) console.error('Unable to load pending task alarms:', error);
      }
    };

    loadAlarms();
    const intervalId = setInterval(loadAlarms, POLL_INTERVAL);
    return () => {
      active = false;
      clearInterval(intervalId);
    };
  }, [user?.id]);

  useEffect(() => () => {
    snoozeTimeouts.current.forEach((timeoutId) => clearTimeout(timeoutId));
    snoozeTimeouts.current.clear();
    snoozedAlarms.current.clear();
  }, [user?.id]);

  const triggerTestAlarm = useCallback(() => {
    const testAlarm = {
      id: `test-${Date.now()}`,
      title: 'This is a test alarm',
      dueDate: new Date().toISOString(),
      isTest: true,
    };
    setAlarm({ ...testAlarm, key: testAlarm.id });
  }, []);

  const dismissAlarm = useCallback(() => {
    const currentAlarm = alarmRef.current;
    if (!currentAlarm) return;

    if (!currentAlarm.isTest && user?.id) {
      dismissedAlarms.current.add(currentAlarm.key);
      try {
        localStorage.setItem(
          `taskflow_dismissed_alarms_${user.id}`,
          JSON.stringify([...dismissedAlarms.current])
        );
      } catch (error) {
        console.error('Unable to save dismissed alarm:', error);
      }
    }
    setAlarm(null);
  }, [user?.id]);

  const snoozeAlarm = useCallback(() => {
    const currentAlarm = alarmRef.current;
    if (!currentAlarm) return;

    setAlarm(null);
    const timeoutId = setTimeout(async () => {
      snoozeTimeouts.current.delete(currentAlarm.key);
      snoozedAlarms.current.delete(currentAlarm.key);

      if (currentAlarm.isTest) {
        setAlarm(currentAlarm);
        return;
      }

      try {
        const { data } = await getPendingAlarms();
        const stillPending = data.alarms.find((pending) => getAlarmKey(pending) === currentAlarm.key);
        if (stillPending && user?.id && !dismissedAlarms.current.has(currentAlarm.key)) {
          setAlarm({ ...stillPending, key: currentAlarm.key });
        }
      } catch (error) {
        console.error('Unable to resume snoozed task alarm:', error);
      }
    }, SNOOZE_DURATION);

    snoozedAlarms.current.set(currentAlarm.key, Date.now() + SNOOZE_DURATION);
    snoozeTimeouts.current.set(currentAlarm.key, timeoutId);
  }, [user?.id]);

  return (
    <AlarmContext.Provider value={{ triggerTestAlarm }}>
      {children}
      <AlarmModal alarm={alarm} onDismiss={dismissAlarm} onSnooze={snoozeAlarm} />
    </AlarmContext.Provider>
  );
}

export const useAlarm = () => {
  const context = useContext(AlarmContext);
  if (!context) throw new Error('useAlarm must be used within AlarmProvider');
  return context;
};
