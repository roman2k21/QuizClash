import { test, expect } from '@playwright/test';

/**
 * Additional QuizClash E2E specs that cover UI paths the happy-path test does
 * not, without replaying a full game:
 *   1. Start-screen validation — "Start Game" stays disabled until name +
 *      category + difficulty are all chosen (client-side gate in page.tsx).
 *   2. Leaderboard scope chips (AC-10) — "All" is the default scope; selecting
 *      a category re-scopes and re-ranks within it.
 *
 * Like the happy-path spec these drive the real web app + seeded API on :3000.
 */

const DIFFICULTY = 'Easy';

test('start screen keeps Start disabled until name + category + difficulty chosen', async ({
  page,
}) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: /QuizClash/ })).toBeVisible();

  const startButton = page.getByRole('button', { name: /Start Game/ });

  // Nothing chosen yet → disabled.
  await expect(startButton).toBeDisabled();

  // Name only → still disabled (category + difficulty missing).
  await page.getByLabel('Your name').fill('Validator');
  await expect(startButton).toBeDisabled();

  // Wait for the async category load, then pick the first category chip.
  await expect(page.getByText('Loading categories…')).toHaveCount(0);
  const firstCategory = page.locator('button[aria-pressed]').first();
  await firstCategory.click();
  await expect(firstCategory).toHaveAttribute('aria-pressed', 'true');

  // Category chosen but difficulty still missing → disabled.
  await expect(startButton).toBeDisabled();

  // Pick a difficulty → all three satisfied → enabled.
  await page.getByRole('button', { name: DIFFICULTY }).click();
  await expect(startButton).toBeEnabled();
});

test('leaderboard scope chips: All is default, selecting a category re-scopes (AC-10)', async ({
  page,
}) => {
  await page.goto('/leaderboard');
  await expect(page.getByRole('heading', { name: /Leaderboard/ })).toBeVisible();

  // Best-per-name note (AC-11) is always shown above the table.
  await expect(page.getByText(/only their highest score/)).toBeVisible();

  const scopeGroup = page.getByRole('group', { name: 'Leaderboard scope' });
  await expect(scopeGroup).toBeVisible();

  // "All" is the default active scope.
  const allChip = scopeGroup.getByRole('button', { name: 'All', exact: true });
  await expect(allChip).toHaveAttribute('aria-pressed', 'true');

  // First category chip (index 1; index 0 is "All") renders once categories load.
  const firstCategory = scopeGroup.getByRole('button').nth(1);
  await expect(firstCategory).toBeVisible();
  const categoryName = (await firstCategory.textContent())?.trim() ?? '';
  expect(categoryName.length).toBeGreaterThan(0);

  // Selecting a category re-scopes: its chip becomes active and "All" clears.
  await firstCategory.click();
  await expect(firstCategory).toHaveAttribute('aria-pressed', 'true');
  await expect(allChip).toHaveAttribute('aria-pressed', 'false');

  // The board settles (no stuck spinner) — either rows or the scoped empty state.
  await expect(page.getByText('Loading leaderboard…')).toHaveCount(0);
});
