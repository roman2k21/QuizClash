'use client';

import type { ReactElement } from 'react';

interface TimerBarProps {
  secondsLeft: number;
  total: number;
  /** True under the warn threshold — drives red + pulse (color AND motion). */
  isWarning: boolean;
}

/**
 * Shrinking progress bar + numeral countdown. Conveys state with text and an
 * icon, never color alone (docs/04 §6). Pulses under the warn threshold;
 * `motion-reduce` disables the pulse per prefers-reduced-motion.
 */
export function TimerBar({ secondsLeft, total, isWarning }: TimerBarProps): ReactElement {
  const pct = total > 0 ? Math.max(0, Math.min(100, (secondsLeft / total) * 100)) : 0;

  return (
    <div className="flex items-center gap-3">
      <div
        className="h-2.5 flex-1 overflow-hidden rounded-full bg-slate-700"
        role="progressbar"
        aria-valuenow={secondsLeft}
        aria-valuemin={0}
        aria-valuemax={total}
        aria-label={`${secondsLeft} seconds remaining`}
      >
        <div
          className={`h-full rounded-full transition-[width] duration-1000 ease-linear ${
            isWarning ? 'bg-wrong' : 'bg-primary'
          }`}
          style={{ width: `${pct}%` }}
        />
      </div>
      <span
        aria-live="polite"
        className={`flex w-14 shrink-0 items-center justify-end gap-1 text-sm font-bold tabular-nums ${
          isWarning ? 'animate-pulse text-wrong motion-reduce:animate-none' : 'text-muted'
        }`}
      >
        <span aria-hidden="true">⏱</span>
        {secondsLeft}s
      </span>
    </div>
  );
}
