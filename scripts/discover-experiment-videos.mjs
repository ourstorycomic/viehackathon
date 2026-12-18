import fs from "node:fs";
const queries = ["Category:Chemistry Wikiexperiments", "Category:Videos of alkali metals"];
const pages = new Map();
fs.mkdirSync("scratch", { recursive: true });
for (const query of queries) {
  const url = new URL("https://commons.wikimedia.org/w/api.php");
  Object.entries({ action: "query", format: "json", generator: "categorymembers", gcmtitle: query, gcmnamespace: "6", gcmlimit: "200", prop: "videoinfo", viprop: "url|size|extmetadata|sha1|derivatives" }).forEach(([key, value]) => url.searchParams.set(key, value));
  const response = await fetch(url, { headers: { "User-Agent": "SimLabEdu/1.0 (https://github.com/ourstorycomic/simlab)" }, signal: AbortSignal.timeout(25000) });
  if (!response.ok) throw new Error("Commons " + response.status);
  const data = await response.json();
  for (const page of Object.values(data.query?.pages || {})) {
    page.imageinfo = page.videoinfo || page.imageinfo;
    const info = page.imageinfo?.[0];
    if (info && /^(CC BY|CC0|Public domain)/.test(info.extmetadata?.LicenseShortName?.value || "")) pages.set(page.title, page);
  }
}
fs.writeFileSync("scratch/commons-video-discovery.json", JSON.stringify([...pages.values()], null, 2));
console.log("Discovered", pages.size, "licensed videos; metadata saved to scratch/commons-video-discovery.json");
