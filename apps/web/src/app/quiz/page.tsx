'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { QUESTION_TIME_LIMIT, REVEAL_DELAY_MS } from '@/lib/constants';
import { submitResult } from '@/lib/api';
import {
  loadGameSetup,
  saveFinishedGame,
  type GameSetup,
} from '@/lib/session';
import { quoteForOutcome } from '@/lib/feedback-quotes';
import { useQuiz } from '@/hooks/useQuiz';
import { useTimer } from '@/hooks/useTimer';
import { QuestionCard } from '@/components/QuestionCard';
import { TimerBar } from '@/components/TimerBar';
import { Spinner } from '@/components/StatusViews';

const DIFFICULTY_LABEL: Record<string, string> = {
  EASY: 'Easy',
  MEDIUM: 'Medium',
  HARD: 'Hard',
};

export default function QuizPage() {
  const router = useRouter();
  const [setup, setSetup] = useState<GameSetup | null>(null);
  const [hydrated, setHydrated] = useState(false);

  // Load the game setup once on mount; a hard refresh (no setup) → back to Start.
  useEffect(() => {
    const loaded = loadGameSetup();
    if (!loaded) {
      router.replace('/');
      return;
    }
    setSetup(loaded);
    setHydrated(true);
  }, [router]);

  if (!hydrated || !setup) {
    return (
      <main className="flex min-h-screen items-center justify-center p-6">
        <Spinner label="Loading quiz…" />
      </main>
    );
  }

  return <QuizRunner setup={setup} />;
}

/** Inner component so the quiz/timer hooks mount only once setup is ready. */
function QuizRunner({ setup }: { setup: GameSetup }) {
  const router = useRouter();
  const quiz = useQuiz(setup.questions);
  const [submitting, setSubmitting] = useState(false);
  // Sad/slow quote shown only on a timeout — the screen can't know correctness.
  const [timeoutQuote, setTimeoutQuote] = useState<string | null>(null);

  // Holds the pending advance timeout so we can clear it on unmount.
  const advanceTimer = useRef<number | null>(null);

  const handleExpire = useCallback(() => {
    // Timer reached 0 with no pick → record null (0 pts). Race with a tap is
    // resolved inside useQuiz (lockGuard ref); first event wins.
    quiz.answer(null, 0);
  }, [quiz]);

  const timer = useTimer(QUESTION_TIME_LIMIT, handleExpire);

  const handleSelect = useCallback(
    (choiceIndex: number) => {
      if (quiz.isLocked) return;
      const accepted = quiz.answer(choiceIndex, timer.secondsLeft);
      if (accepted) timer.stop();
    },
    [quiz, timer],
  );

  // A timeout = locked with no pick; show a sad/slow quote during the reveal.
  useEffect(() => {
    if (quiz.isLocked && quiz.lockedChoice === null) {
      setTimeoutQuote(quoteForOutcome('timeout'));
    } else if (!quiz.isLocked) {
      setTimeoutQuote(null);
    }
  }, [quiz.isLocked, quiz.lockedChoice]);

  // After an answer locks, reveal briefly then advance (or finish).
  useEffect(() => {
    if (!quiz.isLocked) return;
    timer.stop();

    advanceTimer.current = window.setTimeout(() => {
      const isLast = quiz.index >= quiz.total - 1;
      if (isLast) {
        void finishGame();
      } else {
        quiz.advance();
        timer.reset(QUESTION_TIME_LIMIT);
      }
    }, REVEAL_DELAY_MS);

    return () => {
      if (advanceTimer.current) window.clearTimeout(advanceTimer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [quiz.isLocked]);

  const finishGame = useCallback(async () => {
    if (submitting) return;
    setSubmitting(true);

    const payload = {
      playerName: setup.playerName,
      categoryId: setup.categoryId,
      answers: quiz.answers,
    };

    // Network resilience: retry once, then fall back to a local result.
    try {
      const result = await trySubmit(payload);
      saveFinishedGame({ result, categoryName: setup.categoryName, saved: true });
    } catch {
      const local = buildLocalResult(setup.playerName, quiz.answers.length);
      saveFinishedGame({ result: local, categoryName: setup.categoryName, saved: false });
    } finally {
      router.replace('/results');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [submitting, setup, quiz.answers, router]);

  const difficultyLabel = DIFFICULTY_LABEL[setup.difficulty] ?? setup.difficulty;

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-[640px] flex-col gap-6 p-6">
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between text-sm">
          <span aria-live="polite" className="font-semibold tabular-nums">
            Q {quiz.index + 1} / {quiz.total}
          </span>
          <span className="text-muted">
            {setup.categoryName} · {difficultyLabel}
          </span>
        </div>
        <TimerBar
          secondsLeft={timer.secondsLeft}
          total={QUESTION_TIME_LIMIT}
          isWarning={timer.isWarning}
        />
      </div>

      {quiz.current && (
        <div className="rounded-2xl bg-surface p-6">
          <QuestionCard
            text={quiz.current.text}
            choices={quiz.current.choices}
            locked={quiz.isLocked}
            lockedChoice={quiz.lockedChoice}
            onAnswer={handleSelect}
          />
        </div>
      )}

      {timeoutQuote && (
        <p aria-live="polite" className="text-center text-sm italic text-wrong">
          {timeoutQuote}
        </p>
      )}

      {submitting && <p className="text-center text-sm text-muted">Scoring your game…</p>}
    </main>
  );
}

/** POST /results with a single retry on failure. */
async function trySubmit(payload: Parameters<typeof submitResult>[0]) {
  try {
    return await submitResult(payload);
  } catch {
    return await submitResult(payload);
  }
}

/** Local stand-in when the score can't be saved (offline). Score unknown server-side. */
function buildLocalResult(playerName: string, total: number) {
  return {
    id: -1,
    playerName,
    score: 0,
    correct: 0,
    total,
    createdAt: new Date().toISOString(),
  };
}
