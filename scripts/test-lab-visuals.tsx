import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import * as THREE from "three";
import ChemistryBenchWelcome from "../src/components/workspace/ChemistryBenchWelcome";
import ChemicalSampleIllustration from "../src/components/workspace/ChemicalSampleIllustration";
import { labChemicals } from "../src/lib/chemicals";
import { frameApparatus } from "../src/lib/cameraFraming";
import {
  anatomyBounds,
  frameAnatomy,
  type AnatomyAngle,
} from "../src/lib/anatomyView";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";

const welcome = renderToStaticMarkup(
  <ChemistryBenchWelcome onOpen={() => {}} onExamples={() => {}} />,
);
assert.ok(
  welcome.includes("Ống nghiệm trống") && welcome.includes("Ống nghiệm 1"),
);
assert.equal((welcome.match(/<li>/g) || []).length, 3);
assert.ok((welcome.match(/<svg/g) || []).length >= 4);
assert.ok(
  welcome.includes("Chọn thí nghiệm mẫu") &&
    welcome.includes("Mở kho hóa chất"),
);
console.log(
  "PASS chemistry initial bench: actual empty vessel, three visual instructions and working entry buttons",
);

for (const chemical of labChemicals) {
  const markup = renderToStaticMarkup(
    <ChemicalSampleIllustration chemical={chemical} />,
  );
  assert.ok(markup.includes(`data-sample-state="${chemical.state}"`));
  assert.ok(!/undefined|NaN/.test(markup), chemical.id);
}
console.log(
  `PASS ${labChemicals.length} chemical samples: liquid, solid and gas illustrations`,
);

interface Part {
  id: string;
  name: string;
  system: string;
  chunk: number;
  positions: number;
  normals?: number;
  indices?: number;
  vertexCount: number;
  indexCount: number;
  bounds: number[][];
}
const manifest: { parts: Part[] } = JSON.parse(
  readFileSync("public/atlas/atlas.json", "utf8"),
);
const allBounds = new THREE.Box3(),
  visibleBounds = new THREE.Box3();
const atlasRoot = new THREE.Group();
const atlasGroups = new Map<string, THREE.Group>();
const active = new Set([
  "skeletal",
  "cardiac",
  "respiratory",
  "digestive",
  "urinary",
]);
let count = 0,
  visibleCount = 0,
  vertices = 0;
for (let chunk = 0; chunk < 15; chunk++) {
  const bytes = Uint8Array.from(
    gunzipSync(readFileSync(`public/atlas/body-${chunk}.bin.gz`)),
  ).buffer;
  for (const part of manifest.parts.filter(
    (part) => (part.chunk || 0) === chunk,
  )) {
    const positions = new Float32Array(
      bytes,
      part.positions,
      part.vertexCount * 3,
    );
    const box = new THREE.Box3();
    for (let i = 0; i < positions.length; i += 3) {
      const point = new THREE.Vector3(
        positions[i],
        positions[i + 1],
        positions[i + 2],
      );
      assert.ok(
        Number.isFinite(point.x) &&
          Number.isFinite(point.y) &&
          Number.isFinite(point.z),
        part.id,
      );
      box.expandByPoint(point);
    }
    assert.ok(!box.isEmpty(), part.id + " contains actual vertices");
    if (part.normals != null)
      assert.equal(
        new Int16Array(bytes, part.normals, positions.length).length,
        positions.length,
      );
    if (part.indices != null) {
      const indices = new Uint32Array(bytes, part.indices, part.indexCount);
      for (let i = 0; i < indices.length; i++)
        assert.ok(
          indices[i] < part.vertexCount,
          part.id + " valid triangle index",
        );
    }
    if (
      part.id === "FJ2810" ||
      part.name === "Skin" ||
      part.system === "integumentary"
    )
      continue;
    allBounds.union(box);
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geometry.boundingBox = box.clone();
    const mesh = new THREE.Mesh(geometry);
    mesh.matrixAutoUpdate = false;
    mesh.updateMatrix();
    mesh.visible = active.has(part.system);
    let group = atlasGroups.get(part.system);
    if (!group) {
      group = new THREE.Group();
      atlasGroups.set(part.system, group);
      atlasRoot.add(group);
    }
    group.add(mesh);
    count++;
    vertices += part.vertexCount;
    if (active.has(part.system)) {
      visibleBounds.union(box);
      visibleCount++;
    }
  }
}
assert.ok(count > 500 && visibleCount > 400 && vertices > 100_000);
console.log(
  `PASS atlas binary assets: all 15 chunks, ${count} structures, ${vertices} vertices, ${visibleCount} default visible structures`,
);

const center = allBounds.getCenter(new THREE.Vector3());
for (const bounds of [allBounds, visibleBounds]) {
  const centered = bounds.clone().translate(center.clone().negate());
  for (const [width, height] of [
    [320, 350],
    [390, 500],
    [640, 320],
    [1024, 448],
    [1500, 600],
  ]) {
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    const view = frameApparatus(centered, camera.aspect, camera.fov);
    camera.position.copy(view.position);
    camera.lookAt(view.target);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld(true);
    for (const x of [centered.min.x, centered.max.x])
      for (const y of [centered.min.y, centered.max.y])
        for (const z of [centered.min.z, centered.max.z]) {
          const projected = new THREE.Vector3(x, y, z).project(camera);
          assert.ok(
            Math.abs(projected.x) < 1 &&
              Math.abs(projected.y) < 1 &&
              projected.z > -1 &&
              projected.z < 1,
            `${width}x${height}: anatomy fits inside the real viewport`,
          );
        }
  }
}
console.log(
  "PASS atlas framing: all geometry remains in view at five portrait and landscape viewport sizes",
);

// Reproduce the actual load order: freeze local mesh matrices, measure, recenter,
// attach to the scene, fit BEFORE the renderer's first world-matrix update.
const scene = new THREE.Scene();
const initialBounds = new THREE.Box3().setFromObject(atlasRoot);
atlasRoot.position.sub(initialBounds.getCenter(new THREE.Vector3()));
scene.add(atlasRoot);
const staleBounds = new THREE.Box3().setFromObject(atlasRoot);
assert.ok(
  staleBounds.getCenter(new THREE.Vector3()).y > 0.5,
  "fixture reproduces the old stale-parent matrix bug",
);
const oldCamera = new THREE.PerspectiveCamera(42, 1920 / 480, 0.1, 100);
const oldView = frameApparatus(staleBounds, oldCamera.aspect, oldCamera.fov);
oldCamera.position.copy(oldView.position);
oldCamera.lookAt(oldView.target);
oldCamera.updateMatrixWorld(true);
scene.updateMatrixWorld(true);
const renderedBody = anatomyBounds(atlasRoot);
const feetInOldView = new THREE.Vector3(0, renderedBody.min.y, 0).project(
  oldCamera,
);
assert.ok(
  feetInOldView.y < -1,
  "old fit demonstrably clips the actual body's feet after the first renderer update",
);
let viewChecks = 0;
for (const angle of [
  "front",
  "back",
  "side",
  "perspective",
] as AnatomyAngle[]) {
  for (const [width, height] of [
    [1920, 600],
    [1366, 560],
    [800, 550],
    [390, 430],
    [320, 180],
  ]) {
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(0, 0.15, 3.1);
    const controls = new OrbitControls(camera);
    controls.enableDamping = true;
    controls.minDistance = 0.05;
    controls.maxDistance = 30;
    const view = frameAnatomy(atlasRoot, camera.aspect, camera.fov, angle)!;
    camera.position.copy(view.position);
    controls.target.copy(view.target);
    controls.update();
    scene.updateMatrixWorld(true);
    camera.updateMatrixWorld(true);
    const actual = anatomyBounds(atlasRoot);
    assert.ok(
      Math.abs(actual.getCenter(new THREE.Vector3()).y) < 0.01,
      "body is centered after the real parent transform",
    );
    for (const x of [actual.min.x, actual.max.x])
      for (const y of [actual.min.y, actual.max.y])
        for (const z of [actual.min.z, actual.max.z]) {
          const projected = new THREE.Vector3(x, y, z).project(camera);
          assert.ok(
            Math.abs(projected.x) < 1 &&
              Math.abs(projected.y) < 1 &&
              projected.z > -1 &&
              projected.z < 1,
            `${angle} ${width}x${height}: head and feet stay inside the canvas AFTER the first draw update`,
          );
        }
    viewChecks++;
  }
}
console.log(
  `PASS actual anatomy scene: frozen matrices, recentered root, OrbitControls, first draw and ${viewChecks} camera/viewport combinations`,
);
atlasRoot.traverse((object) => {
  if (object instanceof THREE.Mesh) object.geometry.dispose();
});
console.log(
  "Asset/geometry validation does not verify GPU draw or interactive browser layout.",
);
