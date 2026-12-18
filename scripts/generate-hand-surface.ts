/** Offline generation only. The browser loads one connected, indexed skin surface. */
import { mkdirSync, writeFileSync } from "node:fs";
import { BufferAttribute, BufferGeometry, MeshBasicMaterial, Vector3 } from "three";
import { MarchingCubes } from "three/examples/jsm/objects/MarchingCubes.js";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { HAND_REST_POINTS, HAND_SEGMENTS, handVertexWeights } from "../src/lib/handSurface";

const resolution = 80, half = .132;
const material = new MeshBasicMaterial();
const marching = new MarchingCubes(resolution, material, false, false, 40000);
marching.isolation = 0;
const outline = [[-.023, -.095], [.023, -.095], [.030, -.049], [.038, -.013], [.032, -.001], [-.030, .005], [-.044, -.029], [-.032, -.059]];

function polygonDistance(x: number, y: number) {
  let distance = Infinity, inside = false;
  for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) {
    const a = outline[j], b = outline[i], ex = b[0] - a[0], ey = b[1] - a[1];
    const t = Math.max(0, Math.min(1, ((x - a[0]) * ex + (y - a[1]) * ey) / (ex * ex + ey * ey)));
    distance = Math.min(distance, Math.hypot(x - a[0] - ex * t, y - a[1] - ey * t));
    if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) inside = !inside;
  }
  return inside ? -distance : distance;
}
function smoothUnion(a: number, b: number, k: number) {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * .25;
}
const radii = [[.012, .0105, .0085, .007], [.0094, .0085, .0075, .0065], [.0098, .0088, .0078, .0066], [.009, .008, .0071, .0063], [.008, .0071, .0062, .0055]];
const segments = HAND_SEGMENTS.map(([a, b], index) => {
  const start = HAND_REST_POINTS[a], delta = HAND_REST_POINTS[b].clone().sub(start);
  return { start, delta, lengthSq: delta.lengthSq(), r0: radii[Math.floor(index / 3)][index % 3], r1: radii[Math.floor(index / 3)][index % 3 + 1] };
});
for (let z = 0; z < resolution; z++) for (let y = 0; y < resolution; y++) for (let x = 0; x < resolution; x++) {
  const px = (x / resolution * 2 - 1) * half, py = (y / resolution * 2 - 1) * half, pz = (z / resolution * 2 - 1) * half;
  const p = polygonDistance(px, py), depth = Math.abs(pz) - (.0085 + .002 * Math.exp(-(((py + .043) / .03) ** 2)));
  let distance = Math.hypot(Math.max(p, 0), Math.max(depth, 0)) + Math.min(Math.max(p, depth), 0) - .003;
  for (const segment of segments) {
    const { start, delta, lengthSq, r0, r1 } = segment;
    const t = Math.max(0, Math.min(1, ((px - start.x) * delta.x + (py - start.y) * delta.y + (pz - start.z) * delta.z) / lengthSq));
    const d = Math.hypot(px - start.x - delta.x * t, py - start.y - delta.y * t, (pz - start.z - delta.z * t) * 1.08) - (r0 + (r1 - r0) * t);
    distance = smoothUnion(distance, d, .005);
  }
  marching.field[z * resolution * resolution + y * resolution + x] = -distance;
}
marching.update();
const raw = new BufferGeometry();
const coordinates = marching.geometry.getAttribute("position").array.slice(0, marching.count * 3) as Float32Array;
for (let i = 0; i < coordinates.length; i++) coordinates[i] *= half;
raw.setAttribute("position", new BufferAttribute(coordinates, 3));
const surface = mergeVertices(raw, .000001);
const positions = surface.getAttribute("position"), ids: number[] = [], weights: number[] = [];
for (let i = 0; i < positions.count; i++) {
  const skin = handVertexWeights(new Vector3().fromBufferAttribute(positions, i));
  ids.push(...skin.indices); weights.push(...skin.weights);
}
surface.setAttribute("skinIndex", new BufferAttribute(new Uint16Array(ids), 4));
surface.setAttribute("skinWeight", new BufferAttribute(new Float32Array(weights), 4));
surface.computeVertexNormals();
surface.userData = { author: "SimLab", generator: "scripts/generate-hand-surface.ts", license: "Project-owned procedural geometry", landmarks: 21 };
mkdirSync("public/models", { recursive: true });
writeFileSync("public/models/student-hand.json", JSON.stringify(surface.toJSON()));
console.log(`Generated continuous hand: ${positions.count} vertices, ${surface.index!.count / 3} triangles.`);
raw.dispose(); surface.dispose(); marching.geometry.dispose(); material.dispose();
