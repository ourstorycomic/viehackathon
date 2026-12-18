import assert from "node:assert/strict";
import {
  PHYSICS_2D_LESSONS,
  PHYSICS_2D_DYNAMIC,
} from "../src/lib/physics2dCatalog";

const origin = "http://127.0.0.1:3000";
const htmlEscape = (text: string) =>
  text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
const scripts = new Set<string>(),
  styles = new Set<string>();
async function page(path: string) {
  const r = await fetch(origin + path);
  assert.equal(r.status, 200, path);
  const html = await r.text();
  for (const m of Array.from(html.matchAll(/<script[^>]+src="([^"]+)"/g)))
    scripts.add(m[1].replaceAll("&amp;", "&"));
  for (const m of Array.from(html.matchAll(/href="([^"]+\.css[^"]*)"/g)))
    styles.add(m[1].replaceAll("&amp;", "&"));
  return html;
}
async function main() {
  const catalogue = await page("/physics");
  assert.equal(
    (catalogue.match(/class="physics-catalog-row"/g) || []).length,
    20,
  );
  assert.equal(
    (catalogue.match(/data-lesson-preview=/g) || []).length,
    20,
    "every catalogue entry includes its apparatus illustration",
  );
  for (const lesson of PHYSICS_2D_LESSONS) {
    const html = await page(`/physics?mode=${lesson.id}`);
    assert.ok(
      html.includes(`<h1>${htmlEscape(lesson.title)}</h1>`),
      lesson.id + " directly loads the selected lesson",
    );
    assert.equal(
      (html.match(/<dt>/g) || []).length,
      4,
      lesson.id + " live measurements",
    );
    assert.ok(
      html.includes('id="physics-parameters"'),
      lesson.id + " controls",
    );
    assert.ok(html.includes(lesson.source), lesson.id + " scientific source");
    assert.ok(
      html.includes("Tự kiểm tra kiến thức"),
      lesson.id + " investigation context",
    );
    assert.ok(
      html.includes("Cách dùng") && html.includes("Hướng dẫn bằng hình"),
      lesson.id + " visible visual-help entry",
    );
    assert.equal(
      (html.match(/<figure>/g) || []).length,
      3,
      lesson.id + " three illustrated instructions",
    );
    if (PHYSICS_2D_DYNAMIC.has(lesson.id))
      assert.ok(
        html.includes("physics-time-controls"),
        lesson.id + " time controls",
      );
    console.log("PASS HTTP + initial render", lesson.id);
  }
  for (const path of ["/physics?mode=missing", "/physics?mode=rc&mode=gas"]) {
    const html = await page(path);
    assert.equal((html.match(/class="physics-catalog-row"/g) || []).length, 20);
  }
  await page("/lab");
  await page("/biology");
  const atlasResponse = await fetch(origin + "/atlas/atlas.json");
  assert.equal(atlasResponse.status, 200);
  const atlas = (await atlasResponse.json()) as { parts: unknown[] };
  assert.ok(atlas.parts.length > 2000);
  for (let i = 0; i < 15; i++)
    assert.equal(
      (await fetch(origin + `/atlas/body-${i}.bin.gz`, { method: "HEAD" }))
        .status,
      200,
    );
  for (const path of Array.from(styles)) {
    assert.equal((await fetch(origin + path)).status, 200, path);
  }
  for (const path of Array.from(scripts)) {
    assert.equal(
      (await fetch(origin + path, { method: "HEAD" })).status,
      200,
      path,
    );
  }
  assert.equal(
    (await fetch(origin + "/logo/logo_catnen.png", { method: "HEAD" })).status,
    200,
  );
  console.log(
    `PASS catalogue + all 20 lesson URLs + invalid/duplicate IDs; ${styles.size} CSS and ${scripts.size} scripts, original logo`,
  );
  console.log(
    "PASS chemistry/biology routes and all 15 anatomy chunks served by the new production build",
  );
  console.log(
    "Read-only HTTP/SSR validation; this does not verify interactive browser input or rendering.",
  );
}
main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
