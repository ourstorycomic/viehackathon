import { test, expect } from "@playwright/test";

async function observation(
  page: import("@playwright/test").Page,
  mission: string,
) {
  await page.goto("/learn/" + mission);
  await page.getByRole("radio").first().click();
  await page
    .getByRole("button", { name: "Test my prediction", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Run experiment", exact: true })
    .click();
  await page.getByText("Compare with filmed evidence", { exact: true }).click();
}
test("a lesson shows a thumbnail first and opens local footage only when selected", async ({
  page,
}) => {
  await observation(page, "metal-swap");
  await expect(page.locator("video")).toHaveCount(0);
  const card = page.locator(".lesson-film .source-card").first();
  await expect
    .poll(() =>
      card
        .locator("img")
        .evaluate((image: HTMLImageElement) => image.naturalWidth),
    )
    .toBeGreaterThan(0);
  await card.click();
  const dialog = page.getByRole("dialog");
  const video = dialog.locator("video");
  await expect(video).toBeVisible();
  await expect
    .poll(() =>
      video.evaluate((element: HTMLVideoElement) => element.readyState),
    )
    .toBeGreaterThanOrEqual(1);
  await video.evaluate((element: HTMLVideoElement) => {
    element.muted = true;
    return element.play();
  });
  await expect
    .poll(() =>
      video.evaluate((element: HTMLVideoElement) => element.currentTime),
    )
    .toBeGreaterThan(0);
  await expect(dialog.getByLabel("Video attribution")).toContainText("CC BY");
  await expect(dialog.locator(".dat-video-prompt")).toContainText(
    "visible detail",
  );
  await dialog.getByRole("button", { name: "Close video" }).click();
  await page
    .getByRole("button", { name: "Write an explanation", exact: true })
    .click();
  await expect(
    page.getByRole("textbox", { name: "Your explanation, in your own words" }),
  ).toBeVisible();
  await expect(page.locator("video")).toHaveCount(0);
});
test("English lesson uses an English publisher and keeps YouTube unloaded until requested", async ({
  page,
}) => {
  const requests: string[] = [];
  page.on("request", (request) => {
    if (new URL(request.url()).hostname.endsWith("youtube-nocookie.com"))
      requests.push(request.url());
  });
  await page.route("https://www.youtube-nocookie.com/**", (route) =>
    route.fulfill({
      contentType: "text/html",
      body: "<p>Playback fixture</p>",
    }),
  );
  await observation(page, "blue-mystery");
  await expect(page.locator(".lesson-film .source-copy")).toContainText(
    "Doc Tang",
  );
  await page.locator(".lesson-film .source-card").first().click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toContainText("Compare the conditions");
  await expect(
    dialog.getByRole("link", { name: "Watch on YouTube", exact: false }),
  ).toHaveAttribute("href", /youtube.com\/watch/);
  expect(requests).toEqual([]);
  await expect(page.locator("iframe")).toHaveCount(0);
  await dialog.getByRole("button", { name: "Load YouTube player" }).click();
  await expect(dialog.locator("iframe")).toHaveAttribute(
    "src",
    /^https:\/\/www.youtube-nocookie.com\/embed\//,
  );
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
});
test("library is separate, paginated, searchable by ASCII formula and has real YouTube thumbnails", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto("/lab");
  await page
    .getByRole("link", { name: "Browse library", exact: false })
    .click();
  await expect(page).toHaveURL(/\/videos$/);
  await expect(page.locator(".video-library-grid .source-card")).toHaveCount(9);
  const first = await page.locator(".source-copy strong").first().textContent();
  await page.getByRole("button", { name: "Next", exact: false }).click();
  await expect(page.locator(".source-copy strong").first()).not.toHaveText(
    first!,
  );
  await page
    .getByRole("searchbox", { name: "Search references" })
    .fill("CuSO4 + NaOH");
  const card = page.locator(".video-library-grid .source-card");
  await expect(card).toHaveCount(1);
  await expect(card).toContainText("Doc Tang");
  await expect
    .poll(() =>
      card
        .locator("img")
        .evaluate((image: HTMLImageElement) => image.naturalWidth),
    )
    .toBeGreaterThan(0);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth + 1,
    ),
  ).toBe(true);
  await card.click();
  await page
    .getByRole("dialog")
    .getByRole("link", { name: "Home", exact: true })
    .click();
  await expect(page).toHaveURL(/\/$/);
});
test("missing local footage keeps credits and does not trap the lesson", async ({
  page,
}) => {
  await page.route("**/experiment-videos/*.webm", (route) => route.abort());
  await observation(page, "metal-swap");
  await page.locator(".lesson-film .source-card").first().click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("alert")).toContainText("could not be loaded");
  await expect(dialog.getByLabel("Video attribution")).toContainText("CC BY");
  await dialog.getByRole("button", { name: "Close video" }).click();
  await page
    .getByRole("button", { name: "Write an explanation", exact: true })
    .click();
  await expect(
    page.getByRole("textbox", { name: "Your explanation, in your own words" }),
  ).toBeVisible();
});
test("copper and nitric acid suggest Royal Society of Chemistry without an inline player", async ({
  page,
}) => {
  await page.goto("/lab");
  await page
    .getByRole("searchbox", { name: "Search by name or formula" })
    .fill("HNO3");
  await page.locator(".chemical-row").first().click();
  await page
    .getByRole("button", { name: "I understand, continue", exact: true })
    .click();
  await page
    .getByRole("searchbox", { name: "Search by name or formula" })
    .fill("Copper");
  await page
    .locator(".chemical-row")
    .filter({ has: page.getByText("Copper", { exact: true }) })
    .click();
  await expect(page.locator(".reaction-references .source-card")).toHaveCount(
    1,
  );
  await expect(page.locator(".reaction-references")).toContainText(
    "Royal Society of Chemistry",
  );
  await expect(page.locator("video,iframe")).toHaveCount(0);
  await expect
    .poll(() =>
      page
        .locator(".reaction-references img")
        .evaluate((image: HTMLImageElement) => image.naturalWidth),
    )
    .toBeGreaterThan(0);
  await page.locator(".reaction-references").scrollIntoViewIfNeeded();
  await page.screenshot({ path: ".test-tmp/international-lab.png" });
});
test("additional language sources require a deliberate library opt-in", async ({
  page,
}) => {
  await page.goto("/videos?q=cuso4%20naoh");
  await expect(page.locator(".video-library-grid .source-card")).toHaveCount(1);
  await expect(page.locator(".video-library-grid")).not.toContainText(
    "HÓA HỌC",
  );
  await page
    .getByRole("checkbox", {
      name: "Include additional sources in other languages",
    })
    .check();
  await expect(page.locator(".video-library-grid .source-card")).toHaveCount(2);
});
