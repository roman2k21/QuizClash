'use client';

import type { ReactElement } from 'react';
import type { Difficulty } from '@quizclash/shared';

interface DifficultyChipProps {
  level: Difficulty;
  selected: boolean;
  onSelect: (level: Difficulty) => void;
}

const LABELS: Record<Difficulty, string> = {
  EASY: 'Easy',
  MEDIUM: 'Medium',
  HARD: 'Hard',
};

// Color-coded for quick scan (docs/04 §2): Easy=green, Medium=amber, Hard=red.
const SELECTED_STYLES: Record<Difficulty, string> = {
  EASY: 'border-correct bg-correct/20 text-correct',
  MEDIUM: 'border-amber-500 bg-amber-500/20 text-amber-400',
  HARD: 'border-wrong bg-wrong/20 text-wrong',
};

export function DifficultyChip({
  level,
  selected,
  onSelect,
}: DifficultyChipProps): ReactElement {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={() => onSelect(level)}
      className={`flex-1 rounded-xl border-2 px-4 py-3 text-sm font-semibold transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
        selected
          ? SELECTED_STYLES[level]
          : 'border-slate-600 bg-surface text-muted hover:border-slate-400'
      }`}
    >
      {LABELS[level]}
    </button>
  );
}
