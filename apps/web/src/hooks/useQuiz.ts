'use client';

/**
 * Owns in-progress quiz state: current question index, the per-question
 * answers array, and the single "answer-locked" flag that prevents a
 * timeout and a tap from both recording an answer (first event wins).
 *
 * The hook NEVER computes the score — it only captures
 * {questionId, choiceIndex, timeRemainingSeconds} per question. Scoring is
 * server-side on submit (docs/02 §4).
 */
import { useCallback, useMemo, useRef, useState } from 'react';
import type { Question, SubmittedAnswer } from '@/lib/types';

interface UseQuizResult {
  current: Question | undefined;
  index: number;
  total: number;
  isLocked: boolean;
  /** The choice the player committed for the current question, or null. */
  lockedChoice: number | null;
  isFinished: boolean;
  answers: SubmittedAnswer[];
  /** Record an answer and lock the question. Returns false if already locked. */
  answer: (choiceIndex: number | null, timeRemainingSeconds: number) => boolean;
  /** Move to the next question, clearing the lock. */
  advance: () => void;
}

export function useQuiz(questions: Question[]): UseQuizResult {
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<SubmittedAnswer[]>([]);
  const [lockedChoice, setLockedChoice] = useState<number | null>(null);
  const [isLocked, setIsLocked] = useState(false);

  // Guards against the timeout+tap race within a single question. A ref
  // (not state) so concurrent calls in the same tick see the latest value.
  const lockGuard = useRef(false);

  const total = questions.length;
  const current = questions[index];

  const answer = useCallback(
    (choiceIndex: number | null, timeRemainingSeconds: number): boolean => {
      if (lockGuard.current || !current) return false;
      lockGuard.current = true;

      const entry: SubmittedAnswer = {
        questionId: current.id,
        choiceIndex,
        timeRemainingSeconds,
      };
      setAnswers((prev) => [...prev, entry]);
      setLockedChoice(choiceIndex);
      setIsLocked(true);
      return true;
    },
    [current],
  );

  const advance = useCallback(() => {
    lockGuard.current = false;
    setLockedChoice(null);
    setIsLocked(false);
    setIndex((prev) => prev + 1);
  }, []);

  const isFinished = useMemo(() => index >= total, [index, total]);

  return {
    current,
    index,
    total,
    isLocked,
    lockedChoice,
    isFinished,
    answers,
    answer,
    advance,
  };
}
