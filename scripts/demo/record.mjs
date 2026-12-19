import { prepareInterface, captureInterface } from "./interface-actions.mjs";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = fileURLToPath(new URL("../../", import.meta.url));
process.env.PLAYWRIGHT_BROWSERS_PATH = path.join(root, ".tools/playwright");
const { chromium, expect } = await import("@playwright/test");
const scenes = JSON.parse(
  await readFile(new URL("./scenes.json", import.meta.url), "utf8"),
);
const out = path.join(root, "exports/viehackathon/source");
await mkdir(out, { recursive: true });
const base = process.env.VIE_DEMO_URL || "http://localhost:3000";
const rehearsal = process.env.VIE_DEMO_REHEARSAL === "1";
const browser = await chromium.launch({
  channel: "chrome",
  headless: true,
  args: ["--autoplay-policy=no-user-gesture-required"],
});
const context = await browser.newContext({
  viewport: { width: 1440, height: 810 },
  deviceScaleFactor: 1,
  recordVideo: { dir: out, size: { width: 1440, height: 810 } },
  reducedMotion: "no-preference",
  acceptDownloads: true,
});
const epoch = Date.now();
const page = await context.newPage();
page.setDefaultTimeout(20000);
const errors = [];
page.on("pageerror", (error) => errors.push(error.message));
const pause = (milliseconds) =>
  page.waitForTimeout(rehearsal ? Math.min(milliseconds, 80) : milliseconds);
const button = (name) => page.getByRole("button", { name, exact: true });
const link = (name) => page.getByRole("link", { name, exact: true });
const timeline = [];
async function go(route) {
  await page.goto(base + route);
  await page.locator("main").first().waitFor();
  await pause(500);
}
async function click(locator) {
  await locator.scrollIntoViewIfNeeded();
  const box = await locator.boundingBox();
  if (box)
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, {
      steps: 18,
    });
  await pause(180);
  await locator.click();
  await pause(450);
}
async function type(locator, text) {
  await locator.scrollIntoViewIfNeeded();
  await locator.fill("");
  await locator.pressSequentially(text, { delay: rehearsal ? 1 : 20 });
}
async function observe(id, choice = 0) {
  await go("/learn/" + id);
  await click(page.locator(`input[type="radio"][value="${choice}"]`));
  await click(button("Test my prediction"));
  await click(button("Run experiment"));
  await page.locator(".observation-reveal").waitFor();
}
async function runScene(id, action) {
  const scene = scenes.find((item) => item.id === id);
  if (!scene) throw new Error("Unknown scene: " + id);
  const audio = JSON.parse(
    await readFile(path.join(out, id + ".json"), "utf8"),
  );
  const start = (Date.now() - epoch) / 1000;
  await pause(650);
  if (await page.locator(".video-preview[open]").count())
    await page.getByRole("button", { name: "Close video" }).click();
  await action();
  await page.mouse.move(1418, 795, { steps: 10 });
  const elapsed = (Date.now() - epoch) / 1000 - start;
  const target = rehearsal
    ? elapsed + 0.1
    : Math.max(audio.duration + 1.5, elapsed + 0.8);
  await pause(Math.max(0, target - elapsed) * 1000);
  const entry = {
    ...scene,
    start,
    duration: (Date.now() - epoch) / 1000 - start,
    audioDuration: audio.duration,
  };
  timeline.push(entry);
  await page.screenshot({ path: path.join(out, id + ".png") });
  await writeFile(
    path.join(out, "timeline.json"),
    JSON.stringify(
      {
        base,
        viewport: { width: 1440, height: 810 },
        scenes: timeline,
        errors,
        rehearsal,
      },
      null,
      2,
    ),
  );
  console.log("Recorded:", id, entry.duration.toFixed(1) + "s");
}
try {
  await go("/");
  await runScene("intro", async () => {
    await expect(
      page.getByRole("banner").getByRole("link", { name: "VieHackathon home" }),
    ).toBeVisible();
    await pause(2400);
    await click(button("Copper"));
    await pause(1600);
    await click(button("Zinc"));
  });
  if (process.env.VIE_DEMO_SMOKE !== "1") {
    await runScene("catalog", async () => {
      await click(link("Open study desk"));
      await page.locator(".mission-card").last().waitFor();
      await pause(1200);
      await click(button("Reactivity"));
      await pause(1200);
      await click(button("All lessons"));
    });
    await runScene("predict", async () => {
      await go("/learn/metal-swap");
      await click(page.locator('input[type="radio"][value="2"]'));
      await page.getByLabel("How sure are you?").fill("100");
      await pause(1800);
      await click(button("Test my prediction"));
    });
    await runScene("observe", async () => {
      await click(button("Run experiment"));
      await page.locator(".observation-reveal").waitFor();
      await page.locator(".observation-reveal").scrollIntoViewIfNeeded();
      await pause(2200);
      await page.evaluate(() =>
        window.scrollTo({ top: 0, behavior: "smooth" }),
      );
    });
    await runScene("particles", async () => {
      await click(button("Particle view"));
      await pause(3000);
      await click(button("Apparatus view"));
      await click(button("Run again"));
      await page.locator(".observation-reveal").waitFor();
    });
    await runScene("film", async () => {
      await captureInterface(page, "film");
    });
    await runScene("coach", async () => {
      await click(button("Write an explanation"));
      await type(
        page.getByRole("textbox", {
          name: "Your explanation, in your own words",
        }),
        "I first thought iron became copper. The copper coating comes from dissolved copper ions, while iron enters the solution. The elements keep their identity.",
      );
      const response = page.waitForResponse((response) =>
        response.url().endsWith("/api/coach"),
      );
      await click(button("Ask tutor"));
      const body = await (await response).json();
      await page.locator(".coach-response").waitFor({ timeout: 30000 });
      await page.locator(".coach-response").scrollIntoViewIfNeeded();
      await writeFile(
        path.join(out, "coach-response.json"),
        JSON.stringify(body, null, 2),
      );
      if (body.source !== "groq")
        throw new Error("The recorded tutor response must come from live Groq");
    });
    await runScene("transfer", async () => {
      await click(button("Continue to the question"));
      await click(page.locator('input[type="radio"][value="2"]'));
      await pause(2000);
      await click(button("Save lesson"));
      await expect(
        page.getByRole("heading", { name: "Lesson saved", exact: true }),
      ).toBeVisible();
    });
    await runScene("notebook", async () => {
      await click(link("Open my notebook"));
      await page.locator(".notebook-entry").waitFor();
      await click(page.locator(".notebook-entry summary").first());
      await pause(1200);
      const downloadPromise = page.waitForEvent("download");
      await click(button("Export notebook"));
      const download = await downloadPromise;
      await download.saveAs(path.join(out, "sample-notebook.json"));
      await page.reload();
      await page.locator(".notebook-entry").waitFor();
      await click(page.locator(".notebook-entry summary").first());
      await page.pdf({
        path: path.join(out, "sample-notebook.pdf"),
        format: "A4",
        printBackground: true,
      });
    });
    await runScene("contrast", async () => {
      await observe("invisible-gas", 0);
      await click(button("What if we change only the metal?"));
      await click(page.getByRole("button", { name: "Cu Copper", exact: true }));
      await pause(2000);
      await click(page.getByRole("button", { name: "Zn Zinc", exact: true }));
      await pause(1200);
    });
    await runScene("online", async () => {
      await prepareInterface(page, "online", base);
      await captureInterface(page, "online");
    });
    await runScene("bilingual", async () => {
      await go("/learn");
      await click(page.getByRole("button", { name: "Chuyển sang tiếng Việt" }));
      await pause(1800);
      await click(page.getByRole("button", { name: "Switch to English" }));
      await click(button("Precipitation"));
      await pause(1300);
      await click(button("All lessons"));
    });
    await runScene("lab", async () => {
      await prepareInterface(page, "lab", base);
      await captureInterface(page, "lab");
    });
    await runScene("shelf", async () => {
      await click(button("Beaker"));
      await pause(1200);
      await click(button("Flask"));
      await pause(1200);
      await click(button("Reset bench"));
      await click(
        page
          .getByRole("group", { name: "Category" })
          .getByRole("button", { name: "Metals", exact: true }),
      );
      await type(
        page.getByRole("searchbox", { name: "Search by name or formula" }),
        "Zinc",
      );
      await pause(1400);
      await page
        .getByRole("searchbox", { name: "Search by name or formula" })
        .fill("");
      await click(
        page
          .getByRole("group", { name: "Category" })
          .getByRole("button", { name: "All", exact: true }),
      );
    });
    await runScene("library", async () => {
      await prepareInterface(page, "library", base);
      await captureInterface(page, "library");
    });
    await runScene("analyst", async () => {
      await go("/lab");
      await page
        .locator(".lab-stage")
        .evaluate((element) => (element.scrollTop = 0));
      await click(button("Experiments"));
      const row = page
        .getByRole("dialog", { name: "Chemistry experiments" })
        .locator("li")
        .filter({
          has: page.getByRole("heading", {
            name: "Zinc and hydrochloric acid",
            exact: true,
          }),
        });
      await click(
        row.getByRole("button", { name: "Load on the bench", exact: true }),
      );
      if (await page.getByRole("dialog", { name: "Safety check" }).count())
        await click(button("I understand, continue"));
      await click(button("Open lab analyst"));
      await type(
        page.getByRole("textbox", { name: "Question for the lab analyst" }),
        "Which observation supports the formation of a gas?",
      );
      await click(button("Send"));
      await expect(page.locator(".dat-analyst__message")).toHaveCount(3);
      await pause(1400);
      await click(page.locator(".dat-analyst__trigger"));
    });
    await runScene("daily", async () => {
      await click(button("Daily Question"));
      const question = page.locator(".daily-question-card").first();
      await question.getByRole("radio").first().check();
      await click(
        question.getByRole("button", { name: "Check answer", exact: false }),
      );
      await question.locator(".daily-feedback").waitFor();
      await pause(1800);
      await page.locator(".daily-progress-card").scrollIntoViewIfNeeded();
      await pause(1200);
      await click(
        page
          .getByRole("dialog", { name: "Daily chemistry questions" })
          .getByRole("button", { name: "Close", exact: true }),
      );
    });
    await runScene("offline", async () => {
      await observe("blue-mystery", 1);
      await click(button("Write an explanation"));
      await type(
        page.getByRole("textbox", {
          name: "Your explanation, in your own words",
        }),
        "The blue solid is a new poorly soluble substance formed by copper and hydroxide ions.",
      );
      await click(button("Continue to the question"));
      await click(page.locator('input[type="radio"][value="1"]'));
      await context.setOffline(true);
      await click(button("Save lesson"));
      await expect(page.locator(".storage-chip")).toContainText("Offline");
      await pause(1800);
      await context.setOffline(false);
      await click(link("Open my notebook"));
      await page.reload();
      await expect(page.locator(".notebook-entry")).toHaveCount(2);
      await pause(1200);
    });
    await runScene("privacy", async () => {
      await go("/about");
      await page.getByRole("heading", { level: 1 }).waitFor();
      await pause(1600);
      await page.evaluate(() =>
        window.scrollTo({
          top: document.body.scrollHeight,
          behavior: "smooth",
        }),
      );
      await pause(2000);
    });
    await runScene("outro", async () => {
      await go("/");
      await pause(1800);
    });
  }
  if (errors.length)
    throw new Error("Page errors during recording: " + errors.join("; "));
  const elapsed = (Date.now() - epoch) / 1000;
  const video = page.video();
  await context.close();
  await video.saveAs(path.join(out, "walkthrough-raw.webm"));
  await writeFile(
    path.join(out, "timeline.json"),
    JSON.stringify(
      {
        base,
        viewport: { width: 1440, height: 810 },
        elapsed,
        scenes: timeline,
        errors,
        rehearsal,
      },
      null,
      2,
    ),
  );
  console.log("Recording saved:", path.join(out, "walkthrough-raw.webm"));
} finally {
  await browser.close();
}
