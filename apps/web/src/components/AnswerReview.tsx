import { useMemo, type ReactElement } from 'react';
import type { BreakdownItem } from '@/lib/types';
import { outcomeForBreakdown, quoteForOutcome } from '@/lib/feedback-quotes';

interface AnswerReviewProps {
  breakdown: BreakdownItem[];
}

const LETTERS = ['A', 'B', 'C', 'D'];

/** Renders one choice line: a letter chip + label, tinted by role. */
function ChoiceLine({
  index,
  label,
  tone,
}: {
  index: number;
  label: string;
  tone: 'correct' | 'wrong' | 'muted';
}): ReactElement {
  const toneClass =
    tone === 'correct'
      ? 'text-correct'
      : tone === 'wrong'
        ? 'text-wrong'
        : 'text-muted';
  return (
    <p className={`flex items-center gap-2 text-sm ${toneClass}`}>
      <span className="font-bold tabular-nums">{LETTERS[index] ?? '—'}</span>
      <span>{label}</span>
    </p>
  );
}

/** A single reviewed question (AC-9). Correct rows reveal nothing new; missed
 *  rows highlight the player's pick in red and reveal the correct answer. */
function ReviewRow({
  item,
  position,
  quote,
}: {
  item: BreakdownItem;
  position: number;
  quote: string;
}): ReactElement {
  const timedOut = item.yourChoiceIndex === null;
  return (
    <li className="flex flex-col gap-2 border-t border-slate-700 py-3 first:border-t-0">
      <p className="flex items-start gap-2 font-medium text-text">
        <span aria-hidden className={item.correct ? 'text-correct' : 'text-wrong'}>
          {item.correct ? '✓' : '✗'}
        </span>
        <span>
          <span className="text-muted">Q{position}. </span>
          {item.text}
        </span>
      </p>

      {timedOut ? (
        <ChoiceLine index={-1} label="Your answer: No answer (timed out)" tone="muted" />
      ) : (
        <ChoiceLine
          index={item.yourChoiceIndex as number}
          label={`Your answer: ${item.choices[item.yourChoiceIndex as number]} · ⏱ ${item.timeRemainingSeconds}s left`}
          tone={item.correct ? 'correct' : 'wrong'}
        />
      )}

      {!item.correct && (
        <ChoiceLine
          index={item.correctIndex}
          label={`Correct: ${item.choices[item.correctIndex]}`}
          tone="correct"
        />
      )}

      <p className="pl-6 text-sm italic text-muted">{quote}</p>
    </li>
  );
}

/** Collapsible post-game answer review (AC-9, docs/02 §2.3). */
export function AnswerReview({ breakdown }: AnswerReviewProps): ReactElement {
  // Pick each row's quote once (stable across re-renders / toggling the details).
  const quotes = useMemo(
    () => breakdown.map((item) => quoteForOutcome(outcomeForBreakdown(item))),
    [breakdown],
  );

  return (
    <details className="w-full rounded-2xl bg-surface p-4">
      <summary className="cursor-pointer select-none font-semibold text-text focus:outline-none focus-visible:ring-2 focus-visible:ring-primary">
        Review answers
      </summary>
      <ul className="mt-2">
        {breakdown.map((item, i) => (
          <ReviewRow key={item.questionId} item={item} position={i + 1} quote={quotes[i]} />
        ))}
      </ul>
    </details>
  );
}
