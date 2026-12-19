import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { missions } from "../src/lib/learning";

test("landing introduces VieHackathon and opens the first guided mission", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "Chemistry,",
  );
  await page.getByRole("button", { name: "Copper", exact: true }).click();
  await expect(page.locator(".plate-result")).toContainText(
    "No visible reaction",
  );
  await page.getByRole("link", { name: "Start a lesson", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "A blue precipitate", level: 1 }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Test my prediction", exact: true }),
  ).toBeDisabled();
  expect(errors).toEqual([]);
});

test("a learner can make a mistake, reflect, transfer and recover the notebook after reload", async ({
  page,
}) => {
  await page.route("**/api/coach", (route) =>
    route.fulfill({
      json: {
        source: "reference",
        notice: "Reference fixture for UI testing",
        feedback: "Copper ions and hydroxide ions form a poorly soluble solid.",
        question: "Which ions remain in solution?",
      },
    }),
  );
  await page.goto("/learn/blue-mystery");
  await page.locator('input[type="radio"][value="1"]').click();
  await page.getByLabel("How sure are you?").fill("100");
  await page
    .getByRole("button", { name: "Test my prediction", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Write an explanation", exact: true }),
  ).toBeDisabled();
  await page
    .getByRole("button", { name: "Run experiment", exact: true })
    .click();
  await expect(page.locator(".canonical-equation")).toContainText("Cu(OH)");
  await page
    .getByRole("button", { name: "Write an explanation", exact: true })
    .click();
  await page
    .getByRole("textbox", { name: "Your explanation, in your own words" })
    .fill(
      "The blue solid is a new poorly soluble substance formed when copper and hydroxide ions combine.",
    );
  await page.getByRole("button", { name: "Ask tutor", exact: true }).click();
  await expect(page.locator(".coach-response")).toContainText(
    "Lesson reference",
  );
  await page
    .getByRole("button", { name: "Continue to the question", exact: true })
    .click();
  await page.locator('input[type="radio"][value="1"]').click();
  await page.getByRole("button", { name: "Save lesson", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Lesson saved" }),
  ).toBeVisible();
  await page
    .getByRole("link", { name: "Open my notebook", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Your notebook", level: 1 }),
  ).toBeVisible();
  await page.reload();
  await expect(page.locator(".notebook-entry")).toHaveCount(1);
  await page.locator(".notebook-entry summary").click();
  await expect(page.locator(".entry-reflection")).toContainText(
    "poorly soluble substance",
  );
  await expect(page.locator(".entry-answer-grid")).toContainText(
    "Both solutions stay clear",
  );
  await expect(page.locator(".thinking-signal")).toBeVisible();
  const downloadPromise = page.waitForEvent("download");
  await page
    .getByRole("button", { name: "Export notebook", exact: true })
    .click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(
    /^viehackathon-notebook-.*\.json$/,
  );
});

test("Vietnamese is persistent and mission filtering works", async ({
  page,
}) => {
  await page.goto("/learn");
  await page.getByRole("button", { name: "Chuyển sang tiếng Việt" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "Bài học của bạn",
  );
  await page.getByRole("button", { name: "Kết tủa", exact: true }).click();
  await expect(page.locator(".mission-card")).toHaveCount(2);
  await page
    .getByRole("textbox", { name: "Tìm nhiệm vụ" })
    .fill("không có nhiệm vụ này");
  await expect(page.locator(".empty-state")).toBeVisible();
  await page.reload();
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "Bài học của bạn",
  );
});

for (const mission of missions) {
  test(`recorded observation renders in ${mission.id}`, async ({ page }) => {
    await page.goto(`/learn/${mission.id}`);
    await page.getByRole("radio").nth(0).click();
    await page
      .getByRole("button", { name: "Test my prediction", exact: true })
      .click();
    await page
      .getByRole("button", { name: "Run experiment", exact: true })
      .click();
    await expect(page.locator(".observation-reveal")).toContainText(
      mission.observation.en,
    );
    await expect(page.locator(".canonical-equation")).not.toBeEmpty();
    if (mission.id === "invisible-gas") {
      await page
        .getByRole("button", {
          name: "What if we change only the metal?",
          exact: true,
        })
        .click();
      await page
        .getByRole("button", { name: "Cu Copper", exact: true })
        .click();
      await expect(page.locator(".counterfactual-result")).toContainText(
        "No reaction",
      );
    }
    await page
      .getByRole("button", { name: "Write an explanation", exact: true })
      .click();
    await page
      .getByRole("textbox", { name: "Your explanation, in your own words" })
      .fill(
        `The model shows that ${mission.observation.en} I can use this evidence to reconsider my first prediction.`,
      );
    await page
      .getByRole("button", { name: "Continue to the question", exact: true })
      .click();
    await page
      .locator(`input[type="radio"][value="${mission.transfer.answer}"]`)
      .click();
    await page
      .getByRole("button", { name: "Save lesson", exact: true })
      .click();
    await expect(
      page.getByRole("heading", {
        name: "Lesson saved",
        exact: true,
      }),
    ).toBeVisible();
  });
}

test("mobile pages fit the viewport and preserve the essential actions", async ({
  page,
}) => {
  for (const width of [320, 390]) {
    await page.setViewportSize({ width, height: 844 });
    for (const url of [
      "/",
      "/learn",
      "/learn/blue-mystery",
      "/learn/notebook",
      "/about",
    ]) {
      await page.goto(url);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      const overflow = await page.evaluate(() => ({
        fits: document.documentElement.scrollWidth <= window.innerWidth + 1,
        elements: [...document.querySelectorAll("body *")]
          .filter(
            (element) =>
              element.getBoundingClientRect().right > window.innerWidth + 1,
          )
          .slice(0, 8)
          .map((element) => ({
            tag: element.tagName,
            class: element.className,
            right: Math.round(element.getBoundingClientRect().right),
          })),
      }));
      expect(
        overflow.fits,
        `${width}px ${url}: ${JSON.stringify(overflow.elements)}`,
      ).toBe(true);
    }
  }
});

test("the original prediction stays locked after observation and native radios support keyboard navigation", async ({
  page,
}) => {
  await page.goto("/learn/blue-mystery");
  await expect(page.locator(".storage-chip")).not.toContainText("Connecting");
  await page.getByRole("radio").nth(0).press("Space");
  await expect(page.getByRole("radio").nth(0)).toBeChecked();
  await page.getByRole("radio").nth(0).press("ArrowDown");
  await expect(page.getByRole("radio").nth(1)).toBeChecked();
  await page
    .getByRole("button", { name: "Test my prediction", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Run experiment", exact: true })
    .click();
  await expect(page.locator(".observation-reveal")).toBeVisible();
  await page.getByRole("button", { name: "Go back", exact: true }).click();
  for (const radio of await page.getByRole("radio").all())
    await expect(radio).toBeDisabled();
  await expect(page.getByLabel("How sure are you?")).toBeDisabled();
});

test("an offline save survives reload and never claims cloud synchronization", async ({
  page,
}) => {
  await page.route("**/api/progress", (route) => route.abort("failed"));
  await page.goto("/learn/blue-mystery");
  await page.getByRole("radio").nth(0).click();
  await page
    .getByRole("button", { name: "Test my prediction", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Run experiment", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Write an explanation", exact: true })
    .click();
  await page
    .getByRole("textbox")
    .fill(
      "Copper and hydroxide ions make a new solid that does not remain dissolved.",
    );
  await page
    .getByRole("button", { name: "Continue to the question", exact: true })
    .click();
  await page.locator('input[type="radio"][value="1"]').click();
  await page.getByRole("button", { name: "Save lesson", exact: true }).click();
  await page
    .getByRole("link", { name: "Open my notebook", exact: true })
    .click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "notebook",
  );
  await page.reload();
  await expect(page.locator(".notebook-entry")).toHaveCount(1);
  await expect(page.locator(".storage-chip")).toContainText("Offline");
});

test("landing and guided learning have no serious automated accessibility violations", async ({
  page,
}) => {
  for (const url of [
    "/",
    "/learn",
    "/learn/blue-mystery",
    "/learn/notebook",
    "/about",
  ]) {
    await page.goto(url);
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
      .analyze();
    expect(
      results.violations.map((v) => ({
        id: v.id,
        impact: v.impact,
        nodes: v.nodes.map((n) => ({
          target: n.target,
          summary: n.failureSummary,
        })),
      })),
      url,
    ).toEqual([]);
  }
});
