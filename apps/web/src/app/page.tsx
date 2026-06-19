'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { DIFFICULTIES, type Difficulty } from '@quizclash/shared';
import { getCategories, getQuestions } from '@/lib/api';
import type { Category } from '@/lib/types';
import { saveGameSetup, saveLastName, loadLastName } from '@/lib/session';
import { DifficultyChip } from '@/components/DifficultyChip';
import { Spinner, ErrorState } from '@/components/StatusViews';

const MAX_NAME = 20;

export default function StartPage() {
  const router = useRouter();

  const [name, setName] = useState('');
  const [categories, setCategories] = useState<Category[]>([]);
  const [categoryId, setCategoryId] = useState<number | null>(null);
  const [difficulty, setDifficulty] = useState<Difficulty | null>(null);

  const [loadingCategories, setLoadingCategories] = useState(true);
  const [categoriesError, setCategoriesError] = useState<string | null>(null);

  const [starting, setStarting] = useState(false);
  const [startError, setStartError] = useState<string | null>(null);

  // Pre-fill the last used name on replay.
  useEffect(() => {
    setName(loadLastName());
  }, []);

  const fetchCategories = useCallback(async (signal?: AbortSignal) => {
    setLoadingCategories(true);
    setCategoriesError(null);
    try {
      const data = await getCategories(signal);
      setCategories(data);
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      setCategoriesError('Could not load categories.');
    } finally {
      setLoadingCategories(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void fetchCategories(controller.signal);
    return () => controller.abort();
  }, [fetchCategories]);

  const trimmedName = name.trim();
  const isValid =
    trimmedName.length >= 1 &&
    trimmedName.length <= MAX_NAME &&
    categoryId !== null &&
    difficulty !== null;

  const handleStart = async () => {
    if (!isValid || categoryId === null || difficulty === null) return;
    setStarting(true);
    setStartError(null);
    try {
      const questions = await getQuestions(categoryId, difficulty);
      if (questions.length === 0) {
        setStartError('No questions yet for that combo — try another.');
        return;
      }
      const category = categories.find((c) => c.id === categoryId);
      saveLastName(trimmedName);
      saveGameSetup({
        playerName: trimmedName,
        categoryId,
        categoryName: category?.name ?? 'Quiz',
        difficulty,
        questions,
      });
      router.push('/quiz');
    } catch {
      setStartError('Could not start the game. Please try again.');
    } finally {
      setStarting(false);
    }
  };

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-[640px] flex-col justify-center gap-8 p-6">
      <header className="text-center">
        <h1 className="text-4xl font-extrabold tracking-tight">QuizClash 🎯</h1>
        <p className="mt-1 text-muted">Pick. Race the clock. Win.</p>
      </header>

      <div className="flex flex-col gap-6 rounded-2xl bg-surface p-6">
        {/* Name */}
        <div className="flex flex-col gap-2">
          <label htmlFor="name" className="text-sm font-medium text-muted">
            Your name
          </label>
          <input
            id="name"
            type="text"
            value={name}
            maxLength={MAX_NAME}
            onChange={(e) => setName(e.target.value)}
            placeholder="Name"
            className="rounded-xl border-2 border-slate-600 bg-bg px-4 py-3 text-text placeholder:text-slate-500 focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          />
        </div>

        {/* Category */}
        <div className="flex flex-col gap-2">
          <span className="text-sm font-medium text-muted">Category</span>
          {loadingCategories ? (
            <Spinner label="Loading categories…" />
          ) : categoriesError ? (
            <ErrorState message={categoriesError} onRetry={() => void fetchCategories()} />
          ) : (
            <div className="flex flex-wrap gap-2">
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  aria-pressed={categoryId === cat.id}
                  onClick={() => setCategoryId(cat.id)}
                  className={`rounded-xl border-2 px-4 py-2 text-sm font-semibold transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                    categoryId === cat.id
                      ? 'border-primary bg-primary/20 text-text'
                      : 'border-slate-600 bg-bg text-muted hover:border-slate-400'
                  }`}
                >
                  {cat.name}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Difficulty */}
        <div className="flex flex-col gap-2">
          <span className="text-sm font-medium text-muted">Difficulty</span>
          <div className="flex gap-2">
            {DIFFICULTIES.map((level) => (
              <DifficultyChip
                key={level}
                level={level}
                selected={difficulty === level}
                onSelect={setDifficulty}
              />
            ))}
          </div>
        </div>

        {startError && <p className="text-center text-sm text-wrong" role="alert">{startError}</p>}

        <button
          type="button"
          disabled={!isValid || starting}
          onClick={handleStart}
          className="rounded-xl bg-primary px-6 py-4 text-lg font-bold text-white transition-all enabled:hover:brightness-110 enabled:active:scale-[0.99] focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface disabled:cursor-not-allowed disabled:opacity-40"
        >
          {starting ? 'Starting…' : 'Start Game ▶'}
        </button>
      </div>

      <Link
        href="/leaderboard"
        className="text-center text-sm font-medium text-muted underline-offset-4 hover:text-text hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      >
        View Leaderboard
      </Link>
    </main>
  );
}
