'use client';

/**
 * Countdown timer for a single question.
 * Ticks once per second; fires `onExpire` exactly once at zero; can be stopped
 * (e.g. when the player locks an answer) and reset for the next question.
 */
import { useCallback, useEffect, useRef, useState } from 'react';

const WARN_THRESHOLD = 5; // seconds — below this, the UI shows danger state

interface UseTimerResult {
  secondsLeft: number;
  isWarning: boolean;
  isRunning: boolean;
  stop: () => void;
  reset: (seconds: number) => void;
}

export function useTimer(initialSeconds: number, onExpire: () => void): UseTimerResult {
  const [secondsLeft, setSecondsLeft] = useState(initialSeconds);
  const [isRunning, setIsRunning] = useState(true);

  // Keep the latest onExpire without re-subscribing the interval each render.
  const onExpireRef = useRef(onExpire);
  useEffect(() => {
    onExpireRef.current = onExpire;
  }, [onExpire]);

  const stop = useCallback(() => setIsRunning(false), []);

  const reset = useCallback((seconds: number) => {
    setSecondsLeft(seconds);
    setIsRunning(true);
  }, []);

  useEffect(() => {
    if (!isRunning) return;

    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          setIsRunning(false);
          onExpireRef.current();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(id);
  }, [isRunning]);

  return {
    secondsLeft,
    isWarning: isRunning && secondsLeft <= WARN_THRESHOLD,
    isRunning,
    stop,
    reset,
  };
}
