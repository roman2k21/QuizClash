import type { Prisma } from '@prisma/client';

/**
 * Safely narrow a Question.choices JSON column to `string[]`.
 * The seed enforces exactly 4 non-empty strings; this guards the read path
 * so a malformed row surfaces a clear error instead of a runtime `any`.
 */
export function parseChoices(value: Prisma.JsonValue): string[] {
  if (!Array.isArray(value) || value.some((c) => typeof c !== 'string')) {
    throw new Error('Question.choices is not a string[] — data integrity violation');
  }
  return value as string[];
}
