import { test, expect, type Page } from "@playwright/test";

async function openAnalyst(page: Page) {
  await page.route("**/api/analyze", (route) =>
    route.fulfill({
      json: {
        reply: Array.from(
          { length: 18 },
          () =>
            "No reactants have been selected. Choose a recorded reaction to inspect its observations.",
        ).join("\n\n"),
      },
    }),
  );
  await page
    .getByRole("button", { name: "Open lab analyst", exact: true })
    .click();
  await page
    .getByRole("textbox", { name: "Question for the lab analyst" })
    .fill("hi");
  await page.getByRole("button", { name: "Send", exact: true }).click();
  await expect(page.getByRole("log")).toContainText(
    "No reactants have been selected.",
  );
}

for (const viewport of [
  { name: "desktop", width: 1440, height: 900 },
  { name: "mobile", width: 390, height: 844 },
  { name: "small mobile", width: 320, height: 568 },
  { name: "short viewport", width: 390, height: 480 },
]) {
  test(`${viewport.name}: direct lab entry can return home with the analyst open`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    await page.goto("/lab");
    await openAnalyst(page);
    const home = page.getByRole("link", { name: "Home", exact: true });
    await expect(home).toBeVisible({ timeout: 3000 });
    await expect(home).toHaveAttribute("href", "/");
    const header = await page.locator(".workspace-header").boundingBox();
    const chat = await page
      .getByRole("dialog", { name: "Chemistry lab analyst" })
      .boundingBox();
    expect(header).not.toBeNull();
    expect(chat).not.toBeNull();
    expect(chat!.y).toBeGreaterThanOrEqual(header!.y + header!.height);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth + 1,
      ),
    ).toBe(true);
    if (viewport.name === "desktop" || viewport.name === "mobile") {
      await page.screenshot({
        path: `.test-tmp/lab-navigation-${viewport.name}.png`,
      });
    }
    await home.click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      "Chemistry,",
    );
  });
}

test("home to lab to home works without closing the analyst", async ({
  page,
}) => {
  await page.goto("/");
  await page
    .getByRole("link", { name: "Use the open lab", exact: true })
    .click();
  await expect(page).toHaveURL(/\/lab$/);
  await openAnalyst(page);
  await page.getByRole("link", { name: "Home", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "Chemistry,",
  );
});

test("lab navigation remains usable after scrolling and can open the notebook", async ({
  page,
}) => {
  await page.goto("/lab");
  await page.locator(".chemical-register-body").evaluate((element) => {
    element.scrollTop = element.scrollHeight;
  });
  await page.locator(".lab-stage").evaluate((element) => {
    element.scrollTop = element.scrollHeight;
  });
  const header = await page.locator(".workspace-header").boundingBox();
  expect(header!.y).toBe(0);
  await page.getByRole("link", { name: "Notebook", exact: true }).click();
  await expect(page).toHaveURL(/\/learn\/notebook$/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "Your notebook",
  );
});

for (const viewport of [
  { name: "desktop", width: 1440, height: 900 },
  { name: "mobile", width: 320, height: 568 },
]) {
  test(`${viewport.name}: lab menus can close and still allow Home navigation`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    for (const name of ["Experiments", "Daily Question"]) {
      await page.goto("/lab");
      const open = page.getByRole("button", { name, exact: true });
      await open.click();
      const dialog = page.getByRole("dialog");
      await expect(dialog).toBeVisible();
      await dialog.getByRole("button", { name: "Close", exact: true }).click();
      await expect(dialog).toHaveCount(0);
      await open.click();
      await page.getByRole("link", { name: "Home", exact: true }).click();
      await expect(page).toHaveURL(/\/$/);
      await expect(page.getByRole("heading", { level: 1 })).toContainText(
        "Chemistry,",
      );
    }
  });
}

test("a safety check can be cancelled or exited through Home on mobile", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 480 });
  await page.goto("/lab");
  const acid = page.getByRole("button", { name: /Hydrochloric acid/ });
  await acid.click();
  const dialog = page.getByRole("dialog", { name: "Safety check" });
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "Cancel", exact: true }).click();
  await expect(dialog).toHaveCount(0);
  await acid.click();
  await expect(dialog).toBeVisible();
  await page.getByRole("link", { name: "Home", exact: true }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "Chemistry,",
  );
});

test("standalone daily questions have a direct route home", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto("/daily-question");
  await page.getByRole("link", { name: "Home", exact: true }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "Chemistry,",
  );
});
