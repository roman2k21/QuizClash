'use client';

import type { ReactElement } from 'react';
import type { Category } from '@/lib/types';

interface LeaderboardScopeChipsProps {
  categories: Category[];
  /** Active scope: null = All (overall/global board). */
  selected: number | null;
  onSelect: (categoryId: number | null) => void;
}

/** Scope filter for the leaderboard (AC-10): an "All" chip (default) plus one
 *  per category. Selecting a category re-queries + re-ranks within it; "All"
 *  is never removed and restores the global board. */
export function LeaderboardScopeChips({
  categories,
  selected,
  onSelect,
}: LeaderboardScopeChipsProps): ReactElement {
  const chip = (key: string, label: string, value: number | null) => {
    const active = selected === value;
    return (
      <button
        key={key}
        type="button"
        aria-pressed={active}
        onClick={() => onSelect(value)}
        className={`rounded-xl border-2 px-4 py-2 text-sm font-semibold transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
          active
            ? 'border-primary bg-primary/20 text-text'
            : 'border-slate-600 bg-bg text-muted hover:border-slate-400'
        }`}
      >
        {label}
      </button>
    );
  };

  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label="Leaderboard scope">
      {chip('all', 'All', null)}
      {categories.map((cat) => chip(String(cat.id), cat.name, cat.id))}
    </div>
  );
}
