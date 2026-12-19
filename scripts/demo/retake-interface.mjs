import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { prepareInterface, captureInterface } from "./interface-actions.mjs";
const root = fileURLToPath(new URL("../../", import.meta.url));
process.env.PLAYWRIGHT_BROWSERS_PATH = path.join(root, ".tools/playwright");
const { chromium } = await import("@playwright/test");
const out = path.join(root, "exports/viehackathon/source");
const base = process.env.VIE_DEMO_URL || "http://localhost:3000";
const timeline = JSON.parse(
  await readFile(path.join(out, "timeline.json"), "utf8"),
);
const definitions = JSON.parse(
  await readFile(new URL("./scenes.json", import.meta.url), "utf8"),
);
const browser = await chromium.launch({
  channel: "chrome",
  headless: true,
  args: ["--autoplay-policy=no-user-gesture-required"],
});
try {
  for (const id of (
    process.env.VIE_INTERFACE_SCENES || "film,online,lab,library"
  ).split(",")) {
    const context = await browser.newContext({
      viewport: { width: 1440, height: 810 },
      recordVideo: { dir: out, size: { width: 1440, height: 810 } },
    });
    const epoch = Date.now();
    const page = await context.newPage();
    page.setDefaultTimeout(25000);
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await prepareInterface(page, id, base);
    await page.waitForTimeout(900);
    const start = (Date.now() - epoch) / 1000;
    await page.waitForTimeout(650);
    await captureInterface(page, id);
    await page.mouse.move(1418, 795, { steps: 10 });
    const audio = JSON.parse(
      await readFile(path.join(out, id + ".json"), "utf8"),
    );
    const action = (Date.now() - epoch) / 1000 - start;
    const target = Math.max(audio.duration + 1.5, action + 3);
    await page.waitForTimeout((target - action) * 1000);
    const duration = (Date.now() - epoch) / 1000 - start;
    await page.screenshot({ path: path.join(out, id + ".png") });
    const elapsed = (Date.now() - epoch) / 1000;
    const video = page.video();
    await context.close();
    await video.saveAs(path.join(out, id + "-interface.webm"));
    if (errors.length) throw new Error(errors.join(";"));
    const scene = timeline.scenes.find((scene) => scene.id === id);
    Object.assign(
      scene,
      definitions.find((scene) => scene.id === id),
      {
        start,
        duration,
        recording: id + "-interface.webm",
        sourceElapsed: elapsed,
        audioDuration: audio.duration,
      },
    );
    await writeFile(
      path.join(out, "timeline.json"),
      JSON.stringify(timeline, null, 2),
    );
    console.log("Updated interface chapter:", id, duration.toFixed(1) + "s");
  }
} finally {
  await browser.close();
}
