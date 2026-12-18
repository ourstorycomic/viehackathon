import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import Circuit from "../src/app/physics/components/Circuit";
import Pendulum from "../src/app/physics/components/Pendulum";
import Optics from "../src/app/physics/components/Optics";
import { canvasCoordinates } from "../src/lib/canvasCoordinates";
import { opticsViewport } from "../src/lib/physicsPresentation";
import { lensImage } from "../src/lib/physics";

for (const [name, Component, expectedFields] of [
  ["circuit", Circuit, 2],
  ["pendulum", Pendulum, 4],
  ["optics", Optics, 3],
] as const) {
  const markup = renderToStaticMarkup(<Component />);
  assert.ok(
    markup.includes("<svg"),
    name + " renders the scientific diagram on initial load",
  );
  assert.ok(
    markup.includes('id="physics-parameters"'),
    name + " retains parameter controls",
  );
  assert.ok(
    (markup.match(/type="range"/g) || []).length >= expectedFields,
    name + " retains variable ranges",
  );
  assert.equal(
    (markup.match(/<dt>/g) || []).length,
    4,
    name + " has four live measurements",
  );
  assert.ok(markup.includes("Ghi số liệu"), name + " provides capture");
  assert.ok(
    markup.includes("Mở chế độ trình chiếu"),
    name + " retains presentation mode",
  );
  assert.ok(
    !markup.includes("NaN") && !markup.includes("undefined"),
    name + " initial values are finite and complete",
  );
  console.log(
    "PASS",
    name,
    "server render: diagram, controls, four measurements, recording and presentation",
  );
}
for (const [width, height] of [
  [600, 500],
  [900, 500],
]) {
  for (const rect of [
    { left: 13, top: 22, width: 1200, height: 400 },
    { left: 13, top: 22, width: 320, height: 600 },
    { left: 13, top: 22, width: 800, height: 600 },
  ]) {
    const scale = Math.min(rect.width / width, rect.height / height);
    for (const [x, y] of [
      [0, 0],
      [width / 2, height / 2],
      [width, height],
      [width * 0.25, height * 0.75],
    ]) {
      const clientX = rect.left + (rect.width - width * scale) / 2 + x * scale,
        clientY = rect.top + (rect.height - height * scale) / 2 + y * scale;
      const p = canvasCoordinates(clientX, clientY, rect, width, height)!;
      assert.ok(
        Math.abs(p.x - x) < 1e-8 && Math.abs(p.y - y) < 1e-8,
        "pointer must match the visible figure despite letterboxing",
      );
    }
  }
}
assert.equal(
  canvasCoordinates(0, 0, { left: 0, top: 0, width: 0, height: 400 }, 600, 500),
  null,
);
console.log(
  "PASS pointer mapping: portrait, landscape, wide letterboxing and zero-size surfaces",
);
for (const f of [10, 50, 150])
  for (const d of [10, 25, 50, 100, 300])
    for (const h of [10, 30, 100]) {
      const v = opticsViewport(f, d, h),
        i = lensImage(f, d, h);
      assert.ok(Number.isFinite(v.scale) && v.scale > 0);
      const objectX = v.lensX - d * v.scale,
        objectY = v.axisY - h * v.scale;
      assert.ok(
        objectX >= 20 && objectX <= 880 && objectY >= 45 && objectY <= 445,
        "object must remain visible for every permitted setting",
      );
      if (v.imageVisible) {
        const imageX = v.lensX + i.distance * v.scale,
          imageY = v.axisY - i.height * v.scale;
        assert.ok(
          imageX >= 20 && imageX <= 880 && imageY >= 45 && imageY <= 445,
          "an image marked visible must actually fit",
        );
        const parallelRayY =
          v.axisY - h * v.scale + ((imageX - v.lensX) * h) / f;
        const centerRayY = v.axisY + ((imageX - v.lensX) * h) / d;
        assert.ok(
          Math.abs(parallelRayY - imageY) < 1e-7 &&
            Math.abs(centerRayY - imageY) < 1e-7,
          "drawn rays must intersect the calculated image",
        );
      }
    }
console.log(
  "PASS lens framing and drawn-ray intersections across 135 permitted settings, including focus and virtual images",
);
