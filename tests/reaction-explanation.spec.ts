import { test, expect, type Page } from "@playwright/test";
const explanation = (
  key = "hcl|zn:room",
  why = "Zinc transfers electrons as hydrogen ions form hydrogen gas.",
) => ({
  source: "groq",
  reactionKey: key,
  observed: "Hydrogen bubbles are produced in the recorded reaction.",
  why,
  conditions:
    "The record uses dilute acid at room conditions; rates are not measured.",
  question: "Which observation is evidence of a gas?",
});
async function experiment(page: Page, name = "Zinc and hydrochloric acid") {
  await page.getByRole("button", { name: "Experiments", exact: true }).click();
  const row = page
    .getByRole("dialog", { name: "Chemistry experiments" })
    .locator("li")
    .filter({ has: page.getByRole("heading", { name, exact: true }) });
  await row
    .getByRole("button", { name: "Load on the bench", exact: true })
    .click();
  if (await page.getByRole("dialog", { name: "Safety check" }).count())
    await page
      .getByRole("button", { name: "I understand, continue", exact: true })
      .click();
}
test("reaction analysis appears automatically without opening the analyst", async ({
  page,
}) => {
  await page.setViewportSize({width:320,height:568});
  let calls = 0;
  await page.route("**/api/reaction-explanation", (route) => {
    calls++;
    return route.fulfill({ json: explanation() });
  });
  await page.goto("/lab");
  await experiment(page);
  const panel = page.getByRole("region", { name: "Reaction explanation" });
  await expect(panel).toContainText("Zinc transfers electrons");
  await expect(panel).toContainText("Conditions to compare");
  await expect(
    page.getByRole("dialog", { name: "Chemistry lab analyst" }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Open lab analyst", exact: true }),
  ).toBeVisible();
  expect(calls).toBe(1);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
});
test("changing chemicals cannot display an older analysis", async ({
  page,
}) => {
  let firstStarted = false;
  await page.route("**/api/reaction-explanation", async (route) => {
    const body = route.request().postDataJSON();
    if ([body.chemical1, body.chemical2].includes("zn")) {
      firstStarted = true;
      await new Promise((resolve) => setTimeout(resolve, 1200));
      await route
        .fulfill({ json: explanation("hcl|zn:room", "OLD_ZINC_EXPLANATION") })
        .catch(() => undefined);
    } else
      await route.fulfill({
        json: explanation("cuso4|naoh:room", "NEW_PRECIPITATE_EXPLANATION"),
      });
  });
  await page.goto("/lab");
  await experiment(page);
  await expect.poll(() => firstStarted).toBe(true);
  await page.getByRole("button", { name: "Reset bench", exact: true }).click();
  await experiment(page, "Copper(II) sulfate and sodium hydroxide");
  const panel = page.getByRole("region", { name: "Reaction explanation" });
  await expect(panel).toContainText("NEW_PRECIPITATE_EXPLANATION");
  await page.waitForTimeout(1300);
  await expect(panel).not.toContainText("OLD_ZINC_EXPLANATION");
});
test("an explanation failure preserves the result and offers an inline retry", async ({
  page,
}) => {
  let calls = 0;
  await page.route("**/api/reaction-explanation", (route) =>
    ++calls === 1
      ? route.fulfill({ status: 503, json: { error: "Unavailable" } })
      : route.fulfill({ json: explanation() }),
  );
  await page.goto("/lab");
  await experiment(page);
  await expect(page.locator(".reaction-equation strong")).toContainText("ZnCl");
  await page.getByRole("button", { name: "Retry explanation" }).click();
  await expect(
    page.getByRole("region", { name: "Reaction explanation" }),
  ).toContainText("Zinc transfers electrons");
  expect(calls).toBe(2);
});
