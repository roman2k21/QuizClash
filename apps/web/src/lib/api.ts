/**
 * Typed fetch client — the ONLY module that knows the API base URL.
 * Every screen calls these typed functions; raw fetch is never used elsewhere.
 */
import type { Difficulty } from '@quizclash/shared';
import type {
  Category,
  GameResult,
  LeaderboardEntry,
  Question,
  SubmitResultPayload,
} from './types';
import { LEADERBOARD_SIZE, QUESTIONS_PER_GAME } from './constants';

const BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001/api';

/** Raised for any non-2xx response or network failure. */
export class ApiError extends Error {
  constructor(
    message: string,
    readonly status?: number,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

interface RequestOptions {
  method?: string;
  body?: unknown;
  signal?: AbortSignal;
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, signal } = options;

  let response: Response;
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
      signal,
    });
  } catch (cause) {
    // Network-level failure (offline, DNS, CORS preflight, abort).
    if (cause instanceof DOMException && cause.name === 'AbortError') {
      throw cause;
    }
    throw new ApiError('Network request failed — is the API running?');
  }

  if (!response.ok) {
    const detail = await safeErrorMessage(response);
    throw new ApiError(detail ?? `Request failed (${response.status})`, response.status);
  }

  // 204 / empty body guard.
  const text = await response.text();
  return (text ? JSON.parse(text) : undefined) as T;
}

/** Best-effort extraction of a server error message without throwing. */
async function safeErrorMessage(response: Response): Promise<string | null> {
  try {
    const data = await response.clone().json();
    if (data && typeof data === 'object' && 'message' in data) {
      const { message } = data as { message: unknown };
      if (typeof message === 'string') return message;
      if (Array.isArray(message)) return message.join(', ');
    }
  } catch {
    // body was not JSON — fall through to status-based message
  }
  return null;
}

export function getCategories(signal?: AbortSignal): Promise<Category[]> {
  return request<Category[]>('/categories', { signal });
}

export function getQuestions(
  categoryId: number,
  difficulty: Difficulty,
  signal?: AbortSignal,
): Promise<Question[]> {
  const params = new URLSearchParams({
    categoryId: String(categoryId),
    difficulty,
    limit: String(QUESTIONS_PER_GAME),
  });
  return request<Question[]>(`/questions?${params.toString()}`, { signal });
}

export function submitResult(
  payload: SubmitResultPayload,
  signal?: AbortSignal,
): Promise<GameResult> {
  return request<GameResult>('/results', { method: 'POST', body: payload, signal });
}

export function getLeaderboard(
  categoryId?: number | null,
  signal?: AbortSignal,
): Promise<LeaderboardEntry[]> {
  const params = new URLSearchParams({ limit: String(LEADERBOARD_SIZE) });
  if (categoryId != null) params.set('categoryId', String(categoryId));
  return request<LeaderboardEntry[]>(`/leaderboard?${params.toString()}`, { signal });
}
