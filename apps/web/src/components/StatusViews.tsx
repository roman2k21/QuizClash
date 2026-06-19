'use client';

import type { ReactElement } from 'react';

/** Shared loading / error primitives so every screen renders states uniformly. */

export function Spinner({ label = 'Loading…' }: { label?: string }): ReactElement {
  return (
    <div className="flex flex-col items-center gap-3 py-10 text-muted" role="status">
      <span
        aria-hidden="true"
        className="h-8 w-8 animate-spin rounded-full border-2 border-slate-600 border-t-primary motion-reduce:animate-none"
      />
      <span className="text-sm">{label}</span>
    </div>
  );
}

interface ErrorStateProps {
  message: string;
  onRetry?: () => void;
}

export function ErrorState({ message, onRetry }: ErrorStateProps): ReactElement {
  return (
    <div className="flex flex-col items-center gap-4 py-10 text-center" role="alert">
      <p className="text-sm text-wrong">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="rounded-xl border-2 border-slate-600 px-4 py-2 text-sm font-semibold text-text transition-colors hover:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          Try again
        </button>
      )}
    </div>
  );
}
