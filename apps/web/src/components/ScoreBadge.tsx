'use client';

import { useEffect, useState, type ReactElement } from 'react';

interface ScoreBadgeProps {
  score: number;
}

const COUNT_UP_MS = 800;

/** Large animated count-up; respects prefers-reduced-motion (instant). */
export function ScoreBadge({ score }: ScoreBadgeProps): ReactElement {
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    const reduce =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (reduce || score === 0) {
      setDisplay(score);
      return;
    }

    let frame: number;
    const start = performance.now();
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / COUNT_UP_MS);
      setDisplay(Math.round(progress * score));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [score]);

  return (
    <div className="flex flex-col items-center">
      <span className="text-6xl font-extrabold tabular-nums text-primary sm:text-7xl">
        {display}
      </span>
      <span className="text-sm uppercase tracking-wide text-muted">points scored</span>
    </div>
  );
}
