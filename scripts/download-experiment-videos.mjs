import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
fs.mkdirSync("scratch", { recursive: true });
const catalogFile = "scratch/commons-video-catalog.json";
if (!fs.existsSync(catalogFile)) {
  const endpoint = new URL("https://commons.wikimedia.org/w/api.php");
  Object.entries({
    action: "query",
    format: "json",
    generator: "categorymembers",
    gcmtitle: "Category:Videos of chemistry experiments",
    gcmnamespace: "6",
    gcmlimit: "100",
    prop: "imageinfo",
    iiprop: "url|size|extmetadata|sha1",
  }).forEach(([key, value]) => endpoint.searchParams.set(key, value));
  const response = await fetch(endpoint, {
    headers: {
      "User-Agent": "SimLabEdu/1.0 (https://github.com/ourstorycomic/simlab)",
    },
    signal: AbortSignal.timeout(30000),
  });
  if (!response.ok) throw new Error("Commons metadata: " + response.status);
  fs.writeFileSync(catalogFile, JSON.stringify(await response.json()));
}
const catalog = JSON.parse(fs.readFileSync(catalogFile, "utf8"));
const candidates = Object.values(catalog.query.pages).filter((p) => {
  const i = p.imageinfo?.[0];
  return (
    i &&
    i.size < 60_000_000 &&
    /^(CC BY|CC0)/.test(i.extmetadata?.LicenseShortName?.value || "") &&
    !p.title.includes("GHK-Cu")
  );
});
fs.mkdirSync("public/experiment-videos", { recursive: true });
fs.mkdirSync("src/data", { recursive: true });
const clean = (s) =>
  (s || "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
const results = fs.existsSync("src/data/experiment-videos.json")
  ? JSON.parse(fs.readFileSync("src/data/experiment-videos.json", "utf8"))
  : [];
const failures = [];
let done = 0;
async function work(p) {
  const i = p.imageinfo[0],
    id = crypto.createHash("sha1").update(p.title).digest("hex").slice(0, 12),
    name = id + ".webm",
    out = path.join("public/experiment-videos", name);
  try {
    let data;
    if (fs.existsSync(out)) {
      data = fs.readFileSync(out);
    } else {
      const u = new URL(i.url);
      if (u.hostname !== "upload.wikimedia.org")
        throw new Error("Unexpected media host");
      const r = await fetch(u, {
        headers: {
          "User-Agent":
            "SimLabEdu/1.0 (https://github.com/ourstorycomic/simlab)",
        },
        signal: AbortSignal.timeout(120000),
      });
      if (!r.ok) throw new Error("HTTP " + r.status);
      data = Buffer.from(await r.arrayBuffer());
      if (data.length !== i.size) throw new Error("Size mismatch");
      fs.writeFileSync(out, data);
    }
    const hash = crypto.createHash("sha1").update(data).digest("hex");
    if (hash !== i.sha1) throw new Error("SHA1 mismatch");
    const entry = {
      id,
      title: p.title.slice(5).replace(/\.webm$/, ""),
      url: "/experiment-videos/" + name,
      sourcePage: i.descriptionurl,
      downloadUrl: i.url,
      author: clean(i.extmetadata?.Artist?.value),
      license: i.extmetadata.LicenseShortName.value,
      licenseUrl:
        i.extmetadata.LicenseUrl?.value ||
        "https://creativecommons.org/publicdomain/zero/1.0/",
      description: clean(i.extmetadata?.ImageDescription?.value),
      bytes: data.length,
      sha1: hash,
      modified: false,
    };
    const previous = results.findIndex((video) => video.id === id);
    if (previous >= 0) results[previous] = { ...results[previous], ...entry };
    else results.push(entry);
    done++;
    console.log("Downloaded " + done + "/" + candidates.length + " " + p.title);
  } catch (e) {
    failures.push({ title: p.title, error: e.message });
  }
}
for (let offset = 0; offset < candidates.length; offset += 2)
  await Promise.all(candidates.slice(offset, offset + 2).map(work));
results.sort((a, b) => a.title.localeCompare(b.title));
fs.writeFileSync(
  "src/data/experiment-videos.json",
  JSON.stringify(results, null, 2),
);
fs.writeFileSync(
  "public/experiment-videos/ATTRIBUTION.json",
  JSON.stringify(
    results.map(({ downloadUrl, ...v }) => v),
    null,
    2,
  ),
);
fs.writeFileSync(
  "scratch/video-download-report.json",
  JSON.stringify(
    {
      downloaded: results.length,
      bytes: results.reduce((s, v) => s + v.bytes, 0),
      failures,
    },
    null,
    2,
  ),
);
console.log(
  JSON.stringify({
    downloaded: results.length,
    bytes: results.reduce((s, v) => s + v.bytes, 0),
    failures,
  }),
);
if (failures.length) process.exitCode = 1;
