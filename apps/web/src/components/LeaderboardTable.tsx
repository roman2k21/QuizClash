'use client';

import type { ReactElement, ReactNode } from 'react';
import type { LeaderboardEntry } from '@/lib/types';

interface LeaderboardTableProps {
  rows: LeaderboardEntry[];
  /** Rendered when there are no rows (empty-state CTA lives here). */
  emptySlot: ReactNode;
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString(undefined, { month: '2-digit', day: '2-digit' });
}

const MEDALS: Record<number, string> = { 1: '🥇', 2: '🥈', 3: '🥉' };

export function LeaderboardTable({ rows, emptySlot }: LeaderboardTableProps): ReactElement {
  if (rows.length === 0) {
    return <div className="py-10 text-center">{emptySlot}</div>;
  }

  return (
    <table className="w-full border-collapse text-sm">
      <thead>
        <tr className="border-b border-slate-700 text-left text-xs uppercase tracking-wide text-muted">
          <th className="px-2 py-3 font-medium">#</th>
          <th className="px-2 py-3 font-medium">Player</th>
          <th className="px-2 py-3 text-right font-medium">Score</th>
          <th className="px-2 py-3 font-medium">Category</th>
          <th className="px-2 py-3 text-right font-medium">Date</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr
            key={`${row.rank}-${row.playerName}-${row.createdAt}`}
            className="border-b border-slate-800 last:border-0"
          >
            <td className="px-2 py-3 font-bold tabular-nums">
              {MEDALS[row.rank] ?? row.rank}
            </td>
            <td className="max-w-[8rem] truncate px-2 py-3 font-medium text-text">
              {row.playerName}
            </td>
            <td className="px-2 py-3 text-right font-bold tabular-nums text-primary">
              {row.score}
            </td>
            <td className="px-2 py-3 text-muted">{row.category}</td>
            <td className="px-2 py-3 text-right tabular-nums text-muted">
              {formatDate(row.createdAt)}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
