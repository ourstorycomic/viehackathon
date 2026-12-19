const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const ts = require("typescript");
const filename = path.resolve(__dirname, "../src/media/reaction-media.ts");
const code = ts.transpileModule(fs.readFileSync(filename, "utf8"), {
  compilerOptions: {
    module: ts.ModuleKind.CommonJS,
    target: ts.ScriptTarget.ES2020,
      esModuleInterop: true,
  },
}).outputText;
const mod = { exports: {} };
vm.runInThisContext(`(function(module,exports,require){${code}\n})`, {
  filename,
})(mod, mod.exports, (name) =>
  require(path.resolve(path.dirname(filename), name)),
);
const media = mod.exports;

test("all catalog entries have valid source metadata and local files exist", () => {
  assert.equal(media.commonsClips.length, 84);
  assert.equal(media.onlineClips.length, 111);
  const ids = new Set();
  for (const clip of media.commonsClips) {
    assert.ok(!ids.has(clip.id));
    ids.add(clip.id);
    assert.equal(new URL(clip.sourcePage).hostname, "commons.wikimedia.org");
    assert.ok(clip.author && clip.license && clip.licenseUrl);
    assert.ok(fs.existsSync(path.resolve(__dirname, "../public" + clip.url)));
  }
  for (const clip of media.onlineClips) {
    assert.ok(!ids.has(clip.id));
    ids.add(clip.id);
    assert.match(clip.videoId, /^[A-Za-z0-9_-]{11}$/);
    const url = new URL(clip.sourcePage);
    assert.equal(url.hostname, "www.youtube.com");
    assert.equal(url.searchParams.get("v"), clip.videoId);
    assert.ok(clip.author.trim());
    assert.equal(clip.verification, "publisher-metadata");
  }
});
test("video matching is symmetric and unknown pairs never acquire evidence", () => {
  const first = media.findReactionVideos(["cuso4", "naoh"]);
  assert.ok(first.some((clip) => clip.provider === "youtube"));
  assert.deepEqual(first, media.findReactionVideos(["naoh", "cuso4"]));
  assert.deepEqual(media.findReactionVideos(["unknown", "hcl"]), []);
  assert.deepEqual(media.findReactionVideos(["hcl"]), []);
  assert.ok(
    first.every(
      (clip) =>
        clip.provider !== "youtube" || clip.match === "different-conditions",
    ),
  );
  assert.equal(media.findReactionVideos(["fe", "cuso4"])[0].match, "exact");
  assert.equal(
    media.findReactionVideos(["fe", "cuso4"], "heated")[0].match,
    "different-conditions",
  );
});
test("references resolve to catalog metadata and reject unknown playback URLs", () => {
  assert.equal(media.resolveVideo({ url: "javascript:alert(1)" }), null);
  assert.equal(
    media.resolveVideo({ url: "https://www.youtube.com/watch?v=unknown" }),
    null,
  );
  const clip = media.onlineReference(media.onlineClips[0]);
  assert.equal(media.resolveVideo({ ...clip, videoId: "wrong" }), null);
  assert.equal(
    media.resolveVideo({ ...clip, author: "forged" }).author,
    clip.author,
  );
});
test("common guided reactions have attributed local or publisher references", () => {
  for (const pair of [
    ["cuso4", "naoh"],
    ["hcl", "zn"],
    ["hcl", "cu"],
    ["agno3", "nacl"],
    ["fe", "cuso4"],
  ]) {
    const clips = media.findReactionVideos(pair);
    assert.ok(clips.length, pair.join("+"));
    assert.ok(clips.every((clip) => clip.sourceUrl && clip.author));
  }
});
