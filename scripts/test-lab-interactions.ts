import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, openSync, readSync, closeSync, statSync } from "node:fs";
import { Quaternion } from "three";
import { AR } from "js-aruco2";
import { createHandState } from "../src/lib/handTracking";
import { labSign, labCommandSign, SignLatch } from "../src/lib/labGestures";
import {
  PhoneMarkerTracker,
  ShortMotionEstimate,
  PHONE_MARKER_ID,
  markerSample,
} from "../src/lib/phoneTracking";
import { getReaction } from "../src/lib/reactions";
import { getChemicalById } from "../src/lib/chemicals";
import {
  experimentVideos,
  videoForReaction,
} from "../src/lib/experimentVideos";

const h = createHandState();
h.detected = true;
h.isPinkyExtended = true;
assert.equal(labSign(h), "pinky");
h.isRingExtended = true;
assert.equal(labSign(h), "neutral");
h.isPinkyExtended = h.isRingExtended = false;
h.isIndexExtended = h.isMiddleExtended = true;
assert.equal(labSign(h), "victory");
h.leftHand.detected = true;
h.leftHand.isPinkyExtended = true;
assert.equal(labCommandSign(h), "pinky");
const latch = new SignLatch();
assert.equal(latch.update("victory", 0), null);
assert.equal(latch.update("victory", 699), null);
assert.equal(latch.update("victory", 700), "victory");
assert.equal(latch.update("victory", 3000), null);
latch.update("neutral", 4000, false);
assert.equal(latch.update("victory", 4800, true), null);
latch.update("neutral", 5000, true);
latch.update("victory", 5200, true);
assert.equal(latch.update("victory", 5900, true), "victory");
console.log(
  "PASS command signs: strict finger masks, two-hand priority, dwell, one command per hold, tracking loss does not repeat a command",
);

const svg = new AR.Dictionary("ARUCO").generateSVG(PHONE_MARKER_ID);
assert.equal(svg, readFileSync("public/markers/phone-37.svg", "utf8"));
const detector = new AR.Detector({ dictionaryName: "ARUCO" });
for (const angle of [0, Math.PI / 2, -0.42, 0.36]) {
  const width = 320,
    height = 240,
    data = new Uint8ClampedArray(width * height * 4).fill(255);
  const rects = Array.from(
    svg.matchAll(
      /<rect x="([\d.]+)" y="([\d.]+)" width="([\d.]+)" height="([\d.]+)" fill="(white|black)"/g,
    ),
  ).map((m) => ({
    x: +m[1],
    y: +m[2],
    w: +m[3],
    h: +m[4],
    value: m[5] === "white" ? 255 : 0,
  }));
  const units = 9,
    scale = 16;
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const dx = (x - width / 2) / scale,
        dy = (y - height / 2) / scale;
      const px = dx * Math.cos(angle) + dy * Math.sin(angle) + units / 2,
        py = -dx * Math.sin(angle) + dy * Math.cos(angle) + units / 2;
      let value = 255;
      for (const r of rects)
        if (px >= r.x && px < r.x + r.w && py >= r.y && py < r.y + r.h)
          value = r.value;
      const i = (y * width + x) * 4;
      data[i] = data[i + 1] = data[i + 2] = value;
    }
  const result = detector
    .detect({ width, height, data } as ImageData)
    .find((marker) => marker.id === PHONE_MARKER_ID);
  assert.ok(
    result,
    `actual detector did not identify rotated phone marker ${angle}`,
  );
  assert.ok(markerSample(result.corners, width, height, 100));
  assert.equal(result.hammingDistance,0,"production requires an exact marker match");
}
console.log(
  "PASS actual ArUco decoder: displayed phone marker is recognized at four rotations without a browser or camera fixture",
);
const tracker = new PhoneMarkerTracker();
tracker.observe({ x: 0.4, y: 0.6, roll: 10, area: 0.08, at: 100 });
const initial = tracker.pose([-0.35, 0, 0.36], "session", 100)!;
tracker.observe({ x: 0.6, y: 0.3, roll: 40, area: 0.08, at: 200 });
const raised = tracker.pose([-0.35, 0, 0.36], "session", 200)!;
assert.ok(
  raised.position[0] > initial.position[0] &&
    raised.position[1] > initial.position[1],
);
assert.ok(raised.tilt < 0);
assert.equal(tracker.pose([0, 0, 0], "session", 700), null);
tracker.clear();
assert.equal(tracker.fresh(200), false);
assert.equal(
  markerSample(
    [
      { x: 0, y: 0 },
      { x: 1, y: 0 },
      { x: 1, y: 1 },
      { x: 0, y: 1 },
    ],
    320,
    240,
    10,
  ),
  null,
);
const motion = new ShortMotionEstimate(),
  q = new Quaternion();
for (let i = 0; i < 100; i++) motion.update({ x: 0, y: 0, z: 0 }, q, q, 0.016);
assert.deepEqual(motion.value(), { x: 0, y: 0, z: 0 });
for (let i = 0; i < 20; i++) motion.update({ x: 0, y: 0, z: 1 }, q, q, 0.016);
assert.ok(motion.value().y > 0);
motion.reset();
assert.deepEqual(motion.value(), { x: 0, y: 0, z: 0 });
console.log(
  "PASS phone position: camera lift/translation/roll, stale and missing marker stop, small marker rejection, stationary IMU and calibration reset",
);

const chem = (id: string) => {
  const value = getChemicalById(id);
  assert.ok(value, id);
  return value;
};
assert.equal(getReaction(chem("cu"), chem("hcl"))!.effects.length, 0);
assert.equal(getReaction(chem("cu"), chem("h2so4"))!.pendingConditions, true);
assert.notEqual(
  getReaction(chem("cu"), chem("h2so4"), { heated: true, concentrated: true })!
    .type,
  "none",
);
const dilute = getReaction(chem("cu"), chem("hno3"))!,
  concentrated = getReaction(chem("cu"), chem("hno3"), { concentrated: true })!;
assert.match(dilute.equation, /2NO↑/);
assert.ok(dilute.products.includes("no") && !dilute.products.includes("no2"));
assert.ok(!dilute.effects.some((e) => e.type === "smoke"));
assert.match(concentrated.equation, /NO[₂2]/);
assert.ok(getReaction(chem("al"), chem("fe2o3"))!.pendingConditions);
assert.ok(
  !getReaction(chem("al"), chem("fe2o3"), { ignited: true })!.pendingConditions,
);
assert.ok(
  videoForReaction("fe", "cuso4")?.url.startsWith("/experiment-videos/"),
);
console.log(
  "PASS reaction conditions: copper/HCl stays unchanged, sulfuric acid requires heat/concentration, nitric concentration distinguishes gas, thermite requires ignition, exact pair video",
);
assert.ok(experimentVideos.length >= 84);
for (const video of experimentVideos) {
  assert.match(video.license, /^(CC BY|CC0)/);
  assert.ok(
    video.author &&
      video.sourcePage.startsWith("https://commons.wikimedia.org/"),
  );
  assert.match(video.sha1, /^[a-f0-9]{40}$/);
  const path = "public" + video.url;
  assert.equal(statSync(path).size, video.bytes);
  const file = openSync(path, "r"),
    header = Buffer.alloc(4);
  readSync(file, header, 0, 4, 0);
  closeSync(file);
  assert.equal(header.toString("hex"), "1a45dfa3");
}
console.log(
  "PASS all local video assets: matching sizes, WebM container signature, authors, source and open license metadata",
);

const localModel = JSON.parse(
  readFileSync("public/hand-tracking/manifest.json", "utf8"),
);
assert.equal(localModel.sdk, "@mediapipe/tasks-vision@1.1.1");
assert.equal(
  localModel.files[0].sha256,
  "fbc2a30080c3c557093b5ddfc334698132eb341044ccee322ccf8bcf3607cde1",
);
for (const asset of localModel.files) {
  const buffer = readFileSync("public/hand-tracking/" + asset.file);
  assert.equal(buffer.length, asset.bytes);
  assert.equal(createHash("sha256").update(buffer).digest("hex"), asset.sha256);
  if (asset.file.endsWith(".wasm"))
    assert.equal(buffer.subarray(0, 8).toString("hex"), "0061736d01000000");
}
console.log(
  "PASS local hand recognition: pinned official model, complete matching SDK runtime, SHA256 and WASM format; no CDN runtime assets required",
);
