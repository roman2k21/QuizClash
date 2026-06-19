'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { loadFinishedGame, type FinishedGame } from '@/lib/session';
import { ScoreBadge } from '@/components/ScoreBadge';
import { AnswerReview } from '@/components/AnswerReview';
import { Spinner } from '@/components/StatusViews';

/** Tiered one-line message by correctness ratio (docs/02 §2.3). */
function tieredMessage(correct: number, total: number): string {
  if (total === 0) return 'Game over.';
  const ratio = correct / total;
  if (ratio === 1) return '🏆 Flawless!';
  if (ratio >= 0.8) return '🔥 On fire!';
  if (ratio >= 0.5) return '👍 Nice run.';
  if (ratio > 0) return '🙂 Keep practicing.';
  return '💪 Better luck next time.';
}

export default function ResultsPage() {
  const router = useRouter();
  const [game, setGame] = useState<FinishedGame | null>(null);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const loaded = loadFinishedGame();
    if (!loaded) {
      router.replace('/');
      return;
    }
    setGame(loaded);
    setHydrated(true);
  }, [router]);

  if (!hydrated || !game) {
    return (
      <main className="flex min-h-screen items-center justify-center p-6">
        <Spinner label="Loading results…" />
      </main>
    );
  }

  const { result, categoryName, saved } = game;

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-[640px] flex-col justify-center gap-8 p-6">
      <h1 className="text-center text-2xl font-bold">Results</h1>

      <div className="flex flex-col items-center gap-6 rounded-2xl bg-surface p-8">
        {saved ? (
          <ScoreBadge score={result.score} />
        ) : (
          <p className="text-center text-sm text-wrong" role="alert">
            Couldn&apos;t save your score — showing your local result.
          </p>
        )}

        <p className="text-lg font-semibold">
          {result.correct} / {result.total} correct ·{' '}
          <span className="text-muted">{categoryName}</span>
        </p>

        <p className="text-xl">{tieredMessage(result.correct, result.total)}</p>

        <div className="mt-2 flex w-full flex-col gap-3 sm:flex-row">
          <Link
            href="/"
            className="flex-1 rounded-xl border-2 border-slate-600 px-6 py-3 text-center font-semibold text-text transition-colors hover:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            Replay ↻
          </Link>
          <Link
            href="/leaderboard"
            className="flex-1 rounded-xl bg-primary px-6 py-3 text-center font-bold text-white transition-all hover:brightness-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            Leaderboard 🏆
          </Link>
        </div>
      </div>

      {result.breakdown && result.breakdown.length > 0 && (
        <AnswerReview breakdown={result.breakdown} />
      )}
    </main>
  );
}
