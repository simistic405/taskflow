import { useEffect, useRef, useState } from 'react';
import { FiBell, FiClock, FiVolume2 } from 'react-icons/fi';

const SOUND_DURATION = 30 * 1000;
const CHIME_NOTES = [659.25, 830.61, 987.77, 1318.51];

export default function AlarmModal({ alarm, onDismiss, onSnooze }) {
  const [needsUserGesture, setNeedsUserGesture] = useState(false);
  const [soundStopped, setSoundStopped] = useState(false);
  const [audioUnsupported, setAudioUnsupported] = useState(false);
  const stopSoundRef = useRef(null);
  const resumeSoundRef = useRef(null);

  useEffect(() => {
    if (!alarm) return undefined;

    let active = true;
    let intervalId;
    let timeoutId;
    let audioContext;
    const oscillators = new Set();
    let started = false;
    let contextCloseStarted = false;
    setNeedsUserGesture(false);
    setSoundStopped(false);
    setAudioUnsupported(false);

    const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextConstructor) {
      setNeedsUserGesture(true);
      setSoundStopped(true);
      setAudioUnsupported(true);
      return undefined;
    }

    audioContext = new AudioContextConstructor();
    const stopOscillators = () => {
      oscillators.forEach((oscillator) => {
        try {
          oscillator.stop();
        } catch (error) {
          if (error.name !== 'InvalidStateError') console.error('Unable to stop alarm tone:', error);
        }
      });
      oscillators.clear();
    };
    const closeAudioContext = () => {
      if (!contextCloseStarted && audioContext.state !== 'closed') {
        contextCloseStarted = true;
        audioContext.close().catch((error) => console.error('Unable to close alarm audio:', error));
      }
    };

    const playChime = () => {
      const startAt = audioContext.currentTime;
      CHIME_NOTES.forEach((frequency, index) => {
        const noteStart = startAt + index * 0.14;
        const oscillator = audioContext.createOscillator();
        const gain = audioContext.createGain();
        oscillator.type = 'sine';
        oscillator.frequency.setValueAtTime(frequency, noteStart);
        gain.gain.setValueAtTime(0.0001, noteStart);
        gain.gain.exponentialRampToValueAtTime(0.12, noteStart + 0.025);
        gain.gain.exponentialRampToValueAtTime(0.0001, noteStart + 0.42);
        oscillator.connect(gain);
        gain.connect(audioContext.destination);
        oscillator.onended = () => oscillators.delete(oscillator);
        oscillators.add(oscillator);
        oscillator.start(noteStart);
        oscillator.stop(noteStart + 0.43);
      });
    };

    const stopSound = () => {
      clearInterval(intervalId);
      clearTimeout(timeoutId);
      stopOscillators();
      closeAudioContext();
      if (active) setSoundStopped(true);
    };

    const startSound = async () => {
      if (started || !active) return;
      try {
        await audioContext.resume();
        if (!active) return;
        if (audioContext.state !== 'running') {
          setNeedsUserGesture(true);
          return;
        }
        started = true;
        setNeedsUserGesture(false);
        playChime();
        intervalId = setInterval(playChime, 1400);
        timeoutId = setTimeout(stopSound, SOUND_DURATION);
      } catch (error) {
        setNeedsUserGesture(true);
        console.error('Unable to start alarm audio:', error);
      }
    };

    resumeSoundRef.current = startSound;
    stopSoundRef.current = stopSound;
    startSound();

    return () => {
      active = false;
      clearInterval(intervalId);
      clearTimeout(timeoutId);
      stopOscillators();
      closeAudioContext();
      stopSoundRef.current = null;
      resumeSoundRef.current = null;
    };
  }, [alarm?.key]);

  if (!alarm) return null;

  const stopAndDismiss = () => {
    stopSoundRef.current?.();
    onDismiss();
  };
  const stopAndSnooze = () => {
    stopSoundRef.current?.();
    onSnooze();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-950/60 p-4" role="presentation">
      <section
        aria-labelledby="alarm-title"
        aria-modal="true"
        className="theme-glass-surface w-full max-w-md rounded-2xl bg-white p-7 text-center shadow-2xl"
        role="dialog"
      >
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-amber-100 text-amber-600">
          <FiBell className="text-3xl" />
        </div>
        <h2 id="alarm-title" className="text-2xl font-bold text-gray-800">
          {alarm.isTest ? 'Test Alarm' : 'Task Reminder'}
        </h2>
        <p className="mt-2 text-gray-600">{alarm.title}</p>
        {alarm.dueDate && (
          <p className="mt-2 flex items-center justify-center gap-2 text-sm text-gray-500">
            <FiClock />
            Due {new Date(alarm.dueDate).toLocaleString()}
          </p>
        )}
        <p className="mt-4 text-sm text-gray-500">
          {soundStopped ? 'Alarm sound stopped.' : 'The chime will stop automatically after 30 seconds.'}
        </p>
        {needsUserGesture && !soundStopped && (
          <button
            type="button"
            className="mt-3 inline-flex items-center gap-2 text-sm font-medium text-blue-700 hover:text-blue-800"
            onClick={() => resumeSoundRef.current?.()}
          >
            <FiVolume2 /> Enable alarm sound
          </button>
        )}
        {audioUnsupported && (
          <p className="mt-3 text-sm text-amber-700">Audio playback is not supported by this browser.</p>
        )}
        {soundStopped && needsUserGesture && !audioUnsupported && (
          <p className="mt-3 text-sm text-amber-700">Your browser requires a click before it can play audio.</p>
        )}
        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-center">
          <button type="button" className="btn-secondary" onClick={stopAndSnooze}>
            Snooze 10m
          </button>
          <button type="button" className="btn-primary" onClick={stopAndDismiss}>
            Dismiss
          </button>
        </div>
      </section>
    </div>
  );
}
