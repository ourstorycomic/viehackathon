import { chromium, expect } from "@playwright/test";
import { mkdir } from "node:fs/promises";
const base = process.env.BOND_SCREENSHOT_URL || "http://127.0.0.1:3000";
const browser = await chromium.launch({ channel: "chrome", headless: true });
const directory = new URL("../docs/images/", import.meta.url);
await mkdir(directory, { recursive: true });
const page = await browser.newPage({
  viewport: { width: 1440, height: 1000 },
  deviceScaleFactor: 1,
});
async function shot(name) {
  if (await page.locator(".storage-chip").count())
    await expect(page.locator(".storage-chip")).not.toContainText("Connecting");
  await page.screenshot({
    path: new URL(`${name}.png`, directory).pathname.replace(
      /^\/([A-Z]:)/i,
      "$1",
    ),
    fullPage: true,
    animations: "disabled",
  });
  console.log(`Captured ${name}`);
}
try {
  await page.goto(base);
  await page.getByRole("heading", { level: 1 }).waitFor();
  await shot("landing");
  await page.goto(`${base}/learn`);
  await page.locator(".mission-card").last().waitFor();
  await shot("studio");
  await page.goto(`${base}/learn/blue-mystery`);
  await page.locator('input[type="radio"][value="1"]').click();
  await page.getByLabel("How sure are you?").fill("100");
  await page
    .getByRole("button", { name: "Test my prediction", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Run experiment", exact: true })
    .click();
  await page.locator(".observation-reveal").waitFor();
  await shot("experiment");
  await page
    .getByRole("button", { name: "Write an explanation", exact: true })
    .click();
  await page
    .getByRole("textbox")
    .fill(
      "I expected the solutions to stay dissolved. The new blue solid suggests that copper ions combined with hydroxide ions to make a poorly soluble substance.",
    );
  await page.getByRole("button", { name: "Ask tutor", exact: true }).click();
  await page.locator(".coach-response").waitFor({ timeout: 26000 });
  await shot("coach");
  await page
    .getByRole("button", { name: "Continue to the question", exact: true })
    .click();
  await page.locator('input[type="radio"][value="1"]').click();
  await page.getByRole("button", { name: "Save lesson", exact: true }).click();
  await page
    .getByRole("link", { name: "Open my notebook", exact: true })
    .click();
  await page
    .getByRole("heading", { name: "Your notebook", level: 1 })
    .waitFor();
  await page.locator(".notebook-entry summary").click();
  await shot("notebook");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${base}/learn`);
  await page.locator(".mission-card").last().waitFor();
  await shot("mobile-studio");
} finally {
  await browser.close();
}
