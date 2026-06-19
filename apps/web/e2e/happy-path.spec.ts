import { test, expect, type Page, type Request } from '@playwright/test';

/**
 * QuizClash E2E happy path (GitHub #140 / QC-8).
 *
 * Covers the full required flow end-to-end against the real API + seeded DB:
 *   start → name → category + difficulty → answer every question →
 *   Results (score + correct/total) → Leaderboard (player row present).
 *
 * Also asserts the no-leak contract: the /api/questions response must NEVER
 * contain `correctIndex` (server-only, AC-2) — complements the backend
 * integration test by checking the actual wire payload the browser receives.
 *
 * Reveal behavior is "your-pick-only": on lock the player's own choice is
 * highlighted; the true answer is surfaced only on Results after server
 * grading. So this test does NOT assert which choice was correct mid-quiz.
 */

// EASY is the most reliably seeded difficulty across categories.
const DIFFICULTY = 'Easy';

/** A name unique per run so the leaderboard assertion can't match a stale row. */
function uniqueName(): string {
  return `E2E-${Date.now().toString().slice(-7)}`;
}

/** Capture the /api/questions JSON payload to assert the no-leak contract. */
function watchQuestionsPayload(page: Page): { rows: unknown[] | null } {
  const captured: { rows: unknown[] | null } = { rows: null };
  page.on('response', async (response) => {
    const url = response.url();
    if (!/\/api\/questions(\?|$)/.test(url)) return;
    if (!response.ok()) return;
    try {
      captured.rows = (await response.json()) as unknown[];
    } catch {
      // non-JSON body — ignored; assertion below will catch a missing payload
    }
  });
  return captured;
}

/** Answer the currently displayed question by tapping the first choice. */
async function answerCurrent(page: Page): Promise<void> {
  const firstChoice = page.getByRole('button', { name: /^Choice A:/ });
  await expect(firstChoice).toBeEnabled();
  await firstChoice.click();
}

test('happy path: play a full game, see score, appear on leaderboard', async ({
  page,
}) => {
  const playerName = uniqueName();
  const questionsPayload = watchQuestionsPayload(page);

  // --- Start screen: enter name, pick category + difficulty ---
  await page.goto('/');
  await expect(
    page.getByRole('heading', { name: /QuizClash/ }),
  ).toBeVisible();

  await page.getByLabel('Your name').fill(playerName);

  // Wait for categories to finish loading before selecting. Difficulty chips
  // also carry aria-pressed and render immediately, so resolving the first
  // category chip before the async load completes is racy (cold-start flake).
  await expect(page.getByText('Loading categories…')).toHaveCount(0);

  // First category chip (any seeded category works for EASY).
  const categoryGroup = page.locator('button[aria-pressed]').first();
  await categoryGroup.click();
  await expect(categoryGroup).toHaveAttribute('aria-pressed', 'true');

  const difficultyChip = page.getByRole('button', { name: DIFFICULTY });
  await difficultyChip.click();

  await page.getByRole('button', { name: /Start Game/ }).click();

  // --- Quiz screen: answer every question ---
  // Read total from the "Q X / Y" progress label.
  const progress = page.locator('text=/^Q \\d+ \\/ \\d+$/');
  await expect(progress).toBeVisible();
  const progressText = (await progress.textContent()) ?? '';
  const total = Number(progressText.split('/')[1].trim());
  expect(total).toBeGreaterThan(0);

  for (let i = 0; i < total; i++) {
    // Wait until this question's choices are interactive (not in reveal/lock).
    await expect(page.getByRole('button', { name: /^Choice A:/ })).toBeEnabled();
    await answerCurrent(page);

    // After lock the app reveals briefly then advances; on the last question it
    // navigates to /results. We assert progress moves or we land on results.
    if (i < total - 1) {
      await expect(progress).toHaveText(`Q ${i + 2} / ${total}`);
    }
  }

  // --- Results screen: score + correct/total ---
  await expect(page).toHaveURL(/\/results/);
  await expect(page.getByRole('heading', { name: 'Results' })).toBeVisible();
  await expect(page.getByText('points scored')).toBeVisible();
  const correctLine = page.getByText(/\d+ \/ \d+ correct/);
  await expect(correctLine).toBeVisible();

  // Derive correct/total from the "X / Y correct" line for the review assertion.
  const correctText = (await correctLine.textContent()) ?? '';
  const [, correctStr, totalStr] = correctText.match(/(\d+)\s*\/\s*(\d+)\s*correct/) ?? [];
  const correctCount = Number(correctStr);
  const reviewTotal = Number(totalStr);
  expect(reviewTotal).toBe(total);

  // --- Answer review (AC-9): open the panel, every missed question reveals its
  // correct answer; correct ones do not re-reveal. ---
  const review = page.locator('details', { has: page.getByText('Review answers') });
  await review.locator('summary').click();
  await expect(review.getByRole('listitem')).toHaveCount(total);
  // One "Correct:" reveal per missed question (wrong or timed out).
  await expect(review.getByText(/^Correct:/)).toHaveCount(total - correctCount);

  // Read the score the server awarded so we can verify it on the leaderboard.
  const scoreText =
    (await page.locator('.tabular-nums').first().textContent()) ?? '';
  const score = Number(scoreText.trim());
  expect(Number.isNaN(score)).toBe(false);

  // --- No-leak contract on the actual wire payload ---
  expect(questionsPayload.rows, '/api/questions returned a payload').not.toBeNull();
  const rows = questionsPayload.rows ?? [];
  expect(rows.length).toBeGreaterThan(0);
  for (const row of rows) {
    expect(
      Object.prototype.hasOwnProperty.call(row, 'correctIndex'),
      'question payload must not leak correctIndex',
    ).toBe(false);
  }

  // --- Leaderboard: player's name + score row appears ---
  await page.getByRole('link', { name: /Leaderboard/ }).click();
  await expect(page).toHaveURL(/\/leaderboard/);
  await expect(page.getByRole('heading', { name: /Leaderboard/ })).toBeVisible();

  const playerRow = page.getByRole('row').filter({ hasText: playerName });
  await expect(playerRow).toBeVisible();
  await expect(playerRow).toContainText(String(score));

  // --- Scope chips (AC-10): "All" is the default scope, shown alongside the row. ---
  const scopeGroup = page.getByRole('group', { name: 'Leaderboard scope' });
  await expect(scopeGroup).toBeVisible();
  await expect(scopeGroup.getByRole('button', { name: 'All', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  );

  // Best-per-name note (AC-11) is always visible above the table.
  await expect(page.getByText(/only their highest score/)).toBeVisible();
});
