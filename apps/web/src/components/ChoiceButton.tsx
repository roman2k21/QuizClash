'use client';

import type { ReactElement } from 'react';

export type ChoiceState = 'idle' | 'correct' | 'wrong' | 'dim';

interface ChoiceButtonProps {
  label: string;
  /** 0-based index, rendered as A/B/C/D. */
  index: number;
  state: ChoiceState;
  disabled: boolean;
  onSelect: (index: number) => void;
}

const LETTERS = ['A', 'B', 'C', 'D'];

const STATE_STYLES: Record<ChoiceState, string> = {
  idle: 'bg-surface border-slate-600 hover:border-primary hover:bg-slate-700',
  correct: 'bg-correct/20 border-correct text-correct',
  wrong: 'bg-wrong/20 border-wrong text-wrong',
  dim: 'bg-surface border-slate-700 opacity-50',
};

export function ChoiceButton({
  label,
  index,
  state,
  disabled,
  onSelect,
}: ChoiceButtonProps): ReactElement {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => onSelect(index)}
      aria-label={`Choice ${LETTERS[index]}: ${label}`}
      className={`flex min-h-[56px] items-center gap-3 rounded-xl border-2 p-4 text-left text-base font-medium text-text transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary enabled:active:scale-[0.98] disabled:cursor-default ${STATE_STYLES[state]}`}
    >
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-slate-900/50 text-sm font-bold">
        {LETTERS[index]}
      </span>
      <span>{label}</span>
    </button>
  );
}
