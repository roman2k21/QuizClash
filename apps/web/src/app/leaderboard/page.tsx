'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { getCategories, getLeaderboard } from '@/lib/api';
import type { Category, LeaderboardEntry } from '@/lib/types';
import { LeaderboardTable } from '@/components/LeaderboardTable';
import { LeaderboardScopeChips } from '@/components/LeaderboardScopeChips';
import { Spinner, ErrorState } from '@/components/StatusViews';

export default function LeaderboardPage() {
  const [rows, setRows] = useState<LeaderboardEntry[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  // null = All (overall/global board), the default scope (AC-10).
  const [scope, setScope] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Categories drive the scope chips; a failure here is non-fatal (All still works).
  useEffect(() => {
    const controller = new AbortController();
    getCategories(controller.signal)
      .then(setCategories)
      .catch(() => {
        /* chips just won't render; the global board is unaffected */
      });
    return () => controller.abort();
  }, []);

  const fetchRows = useCallback(async (categoryId: number | null, signal?: AbortSignal) => {
    setLoading(true);
    setError(null);
    try {
      const data = await getLeaderboard(categoryId, signal);
      setRows(data);
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      setError('Could not load the leaderboard.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void fetchRows(scope, controller.signal);
    return () => controller.abort();
  }, [fetchRows, scope]);

  const scopeName = scope === null ? null : categories.find((c) => c.id === scope)?.name;
  const emptyMessage = scopeName
    ? `No scores yet in ${scopeName} — be the first!`
    : 'No scores yet — be the first!';

  const playCta = (
    <Link
      href="/"
      className="inline-block rounded-xl bg-primary px-6 py-3 font-bold text-white transition-all hover:brightness-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
    >
      Play ▶
    </Link>
  );

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-[640px] flex-col gap-6 p-6">
      <h1 className="text-center text-2xl font-bold">🏆 Leaderboard</h1>

      <LeaderboardScopeChips categories={categories} selected={scope} onSelect={setScope} />

      {/* Best-per-name note (AC-11), always visible above the table. */}
      <p className="text-center text-sm text-muted">
        ℹ Each player is listed once — only their highest score is shown.
      </p>

      <div className="rounded-2xl bg-surface p-4 sm:p-6">
        {loading ? (
          <Spinner label="Loading leaderboard…" />
        ) : error ? (
          <ErrorState message={error} onRetry={() => void fetchRows(scope)} />
        ) : (
          <LeaderboardTable
            rows={rows}
            emptySlot={
              <div className="flex flex-col items-center gap-4">
                <p className="text-muted">{emptyMessage}</p>
                {playCta}
              </div>
            }
          />
        )}
      </div>

      {!loading && !error && rows.length > 0 && (
        <div className="text-center">{playCta}</div>
      )}
    </main>
  );
}
