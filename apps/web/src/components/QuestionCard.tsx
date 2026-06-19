'use client';

import type { ReactElement } from 'react';
import { ChoiceButton, type ChoiceState } from './ChoiceButton';

interface QuestionCardProps {
  text: string;
  choices: string[];
  locked: boolean;
  /** The choice the player committed, or null for a timeout. */
  lockedChoice: number | null;
  onAnswer: (index: number) => void;
}

/**
 * Renders the question and its 4 ChoiceButtons.
 *
 * NOTE: `correctIndex` is server-only (docs/02 AC-2), so the client cannot
 * reveal WHICH answer was correct before submit. On lock we highlight the
 * player's own selection and dim the rest; full right/wrong correctness is
 * surfaced on the Results screen after server grading.
 */
export function QuestionCard({
  text,
  choices,
  locked,
  lockedChoice,
  onAnswer,
}: QuestionCardProps): ReactElement {
  const stateFor = (index: number): ChoiceState => {
    if (!locked) return 'idle';
    if (index === lockedChoice) return 'correct';
    return 'dim';
  };

  return (
    <div className="flex flex-col gap-6">
      <h2 className="text-balance text-xl font-semibold leading-snug text-text sm:text-2xl">
        {text}
      </h2>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {choices.map((choice, i) => (
          <ChoiceButton
            key={i}
            label={choice}
            index={i}
            state={stateFor(i)}
            disabled={locked}
            onSelect={onAnswer}
          />
        ))}
      </div>
    </div>
  );
}
