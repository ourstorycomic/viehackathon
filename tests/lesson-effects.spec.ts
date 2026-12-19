import { test, expect } from "@playwright/test";
test("a run pours visibly, produces audio samples, and can be muted", async ({
  page,
}) => {
  await page.addInitScript(() => {
    (window as any).__vieAnalysers = [];
    const connect = AudioNode.prototype.connect as (
      this: AudioNode,
      destination: AudioNode,
    ) => AudioNode;
    AudioNode.prototype.connect = function (
      destination: any,
      ...args: any[]
    ): any {
      if (destination instanceof AudioDestinationNode) {
        const analyser = this.context.createAnalyser();
        analyser.fftSize = 2048;
        (window as any).__vieAnalysers.push(analyser);
        connect.call(this, analyser);
        return connect.call(analyser, destination);
      }
      return (connect as any).call(this, destination, ...args);
    };
  });
  const energy = () =>
    page.evaluate(() =>
      Math.max(
        0,
        ...(window as any).__vieAnalysers.map((node: AnalyserNode) => {
          const values = new Float32Array(node.fftSize);
          node.getFloatTimeDomainData(values);
          return Math.sqrt(
            values.reduce((sum, value) => sum + value * value, 0) /
              values.length,
          );
        }),
      ),
    );
  await page.goto("/learn/blue-mystery");
  await page.getByRole("radio").first().click();
  await page
    .getByRole("button", { name: "Test my prediction", exact: true })
    .click();
  const initial = await page
    .locator(".reagent-bottle")
    .evaluate((element) => getComputedStyle(element).transform);
  await page
    .getByRole("button", { name: "Run experiment", exact: true })
    .click();
  await expect(page.locator(".pour-flow")).toBeAttached();
  await expect.poll(energy).toBeGreaterThan(0.001);
  await page.waitForTimeout(700);
  const tilted = await page
    .locator(".reagent-bottle")
    .evaluate((element) => getComputedStyle(element).transform);
  expect(tilted).not.toBe(initial);
  await page
    .locator(".experiment-stage")
    .screenshot({ path: ".test-tmp/lesson-pour.png" });
  await page.getByRole("button", { name: "Sound on", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Sound off", exact: true }),
  ).toHaveAttribute("aria-pressed", "false");
  await expect.poll(energy).toBeLessThan(0.0001);
  await page.getByRole("button", { name: "Run again", exact: true }).click();
  await page.waitForTimeout(800);
  await expect.poll(energy).toBeLessThan(0.0001);
  await expect(page.locator(".pour-flow")).toBeAttached();
  await expect(page.locator(".observation-reveal")).toBeVisible();
  await expect(page.locator(".pour-flow")).toHaveCount(0);
});
test("reduced motion keeps a coherent pouring pose and the same observation", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/learn/blue-mystery");
  await page.getByRole("radio").first().click();
  await page
    .getByRole("button", { name: "Test my prediction", exact: true })
    .click();
  await page.getByRole("button", { name: "Sound on", exact: true }).click();
  await page
    .getByRole("button", { name: "Run experiment", exact: true })
    .click();
  await expect(page.locator(".pour-flow")).toBeAttached();
  await expect(page.locator(".observation-reveal")).toContainText("blue");
  await expect(page.locator(".canonical-equation")).toContainText("Cu(OH)");
});
