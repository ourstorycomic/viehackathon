import { test, expect, type Page } from "@playwright/test";
async function finish(page: Page, count = 5) {
  for (let index = 0; index < count; index++) {
    const card = page.locator(".daily-question-card").nth(index);
    await card.getByRole("radio").first().check();
    await card
      .getByRole("button", { name: "Check answer", exact: false })
      .click();
    await expect(card.locator(".daily-feedback")).toBeVisible();
  }
}
test("daily exam is visible at the study desk and preserves today's paper after reload", async ({
  page,
}) => {
  await page.clock.install({ time: new Date("2026-12-18T09:00:00Z") });
  await page.goto("/learn");
  await page
    .getByRole("link", { name: "Start daily exam", exact: true })
    .click();
  await expect(page.locator(".daily-question-card")).toHaveCount(5);
  const paper = await page.locator(".daily-question-list").innerText();
  await finish(page, 1);
  await page.reload();
  await expect(page.locator(".daily-count")).toContainText("1 / 5");
  await expect(
    page.locator(".daily-question-card").first().getByRole("radio").first(),
  ).toBeChecked();
  const restored = await page
    .locator(".daily-question-card h3")
    .allTextContents();
  for (const prompt of restored) expect(paper).toContain(prompt);
  await expect(page.locator(".daily-streak-value")).toContainText("0");
});
test("five submissions earn a day, the next exam changes, and the streak continues", async ({
  page,
}) => {
  await page.clock.install({ time: new Date("2026-12-18T09:00:00Z") });
  await page.goto("/daily-question");
  await expect(page.locator(".daily-question-card")).toHaveCount(5);
  const firstPaper = await page
    .locator(".daily-question-card h3")
    .allTextContents();
  await finish(page, 4);
  await expect(page.locator(".daily-complete")).toHaveCount(0);
  await expect(page.locator(".daily-streak-value")).toContainText("0");
  const last = page.locator(".daily-question-card").last();
  await last.getByRole("radio").first().check();
  await last
    .getByRole("button", { name: "Check answer", exact: false })
    .click();
  await expect(page.locator(".daily-streak-value")).toContainText("1");
  await page.clock.setSystemTime(new Date("2026-12-19T09:00:00Z"));
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  await expect(page.locator(".daily-count")).toContainText("0 / 5");
  await expect(page.locator(".daily-streak-value")).toContainText("1");
  expect(
    await page.locator(".daily-question-card h3").allTextContents(),
  ).not.toEqual(firstPaper);
  await finish(page);
  await expect(page.locator(".daily-streak-value")).toContainText("2");
  await page.reload();
  await expect(page.locator(".daily-streak-value")).toContainText("2");
});
test("two learner seeds produce different papers and 320px navigation remains usable", async ({
  page,
  browser,
}) => {
  await page.setViewportSize({ width: 320, height: 844 });
  await page.addInitScript(() =>
    localStorage.setItem(
      "simlab:daily-questions:v1:guest",
      JSON.stringify({ version: 1, seed: "learner-one-123", days: {} }),
    ),
  );
  await page.goto("/daily-question");
  await expect(page.locator(".daily-question-card")).toHaveCount(5);
  const first = await page.locator(".daily-question-list").innerText();
  const context = await browser.newContext({
    viewport: { width: 320, height: 844 },
  });
  try {
    await context.addInitScript(() =>
      localStorage.setItem(
        "simlab:daily-questions:v1:guest",
        JSON.stringify({ version: 1, seed: "learner-two-456", days: {} }),
      ),
    );
    const second = await context.newPage();
    await second.goto(new URL("/daily-question", page.url()).href);
    await expect(second.locator(".daily-question-card")).toHaveCount(5);
    expect(await second.locator(".daily-question-list").innerText()).not.toBe(
      first,
    );
  } finally {
    await context.close();
  }
  await page.getByRole("link", { name: "Lessons", exact: true }).click();
  await expect(
    page.getByRole("link", { name: "Daily exam", exact: true }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth + 1,
    ),
  ).toBe(true);
});
test("lesson choices shuffle per attempt while grading retains the authored meaning", async ({
  page,
}) => {
  await page.goto("/learn/blue-mystery");
  await expect(page.locator('input[type="radio"][value="1"]')).toBeEnabled();
  const original = await page.locator(".answer-option").allTextContents();
  await page.locator('input[type="radio"][value="1"]').check();
  await page
    .getByRole("button", { name: "Test my prediction", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Run experiment", exact: true })
    .click();
  await expect(page.locator(".observation-reveal")).toBeVisible();
  await page
    .getByRole("button", { name: "Write an explanation", exact: true })
    .click();
  await page
    .getByRole("textbox", { name: "Your explanation, in your own words" })
    .fill(
      "The new solid contains copper and hydroxide from the dissolved species.",
    );
  await page
    .getByRole("button", { name: "Continue to the question", exact: true })
    .click();
  await page.locator('input[type="radio"][value="1"]').check();
  await page.getByRole("button", { name: "Save lesson", exact: true }).click();
  await expect(page.locator(".completion-evidence")).toContainText(
    "Did not match",
  );
  await expect(page.locator(".completion-evidence")).toContainText(
    "Correct in a new context",
  );
  const permutations = new Set([JSON.stringify(original)]);
  for (let attempt = 0; attempt < 4; attempt++) {
    await page.goto("/learn/blue-mystery");
    await expect(page.locator('input[type="radio"][value="1"]')).toBeEnabled();
    permutations.add(
      JSON.stringify(await page.locator(".answer-option").allTextContents()),
    );
  }
  expect(permutations.size).toBeGreaterThan(1);
});
