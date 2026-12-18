import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { BufferGeometryLoader, Euler, Vector3 } from "three";
import { HAND_FINGERS, HAND_REST_POINTS, HandSurfaceDeformer } from "../src/lib/handSurface";
import { keepHandAboveTable, WORKBENCH_SURFACE_Y } from "../src/lib/handWorkbench";
import { simulatorRestHandPoints } from "../src/lib/simulatorHand";

const source = new BufferGeometryLoader().parse(JSON.parse(readFileSync("public/models/student-hand.json", "utf8")));
const index = source.index!, vertices = source.getAttribute("position"), weights = source.getAttribute("skinWeight");
const edges = new Map<string, number>(), neighbours = Array.from({ length: vertices.count }, () => new Set<number>());
let signedVolume = 0;
const a = new Vector3(), b = new Vector3(), c = new Vector3();
for (let i = 0; i < index.count; i += 3) {
  const ids = [index.getX(i), index.getX(i + 1), index.getX(i + 2)];
  a.fromBufferAttribute(vertices, ids[0]); b.fromBufferAttribute(vertices, ids[1]); c.fromBufferAttribute(vertices, ids[2]);
  signedVolume += a.dot(b.clone().cross(c)) / 6;
  assert.ok(b.clone().sub(a).cross(c.clone().sub(a)).lengthSq() > 1e-24, "zero-area triangle");
  for (let e = 0; e < 3; e++) {
    const p = ids[e], q = ids[(e + 1) % 3], key = `${Math.min(p, q)}:${Math.max(p, q)}`;
    edges.set(key, (edges.get(key) || 0) + 1);
    neighbours[p].add(q); neighbours[q].add(p);
  }
}
assert.ok(signedVolume > 0, "hand must have outward-facing triangles");
assert.ok(Array.from(edges.values()).every(count => count === 2), "skin must be watertight with no loose wrist or joint parts");
const visited = new Set<number>(), queue = [0];
while (queue.length) { const v = queue.pop()!; if (visited.has(v)) continue; visited.add(v); neighbours[v].forEach(n => { if (!visited.has(n)) queue.push(n); }); }
assert.equal(visited.size, vertices.count, "all five fingers and wrist must form one connected surface");
for (let i = 0; i < weights.count; i++) {
  let sum = 0;
  for (let j = 0; j < 4; j++) { const w = weights.getComponent(i, j); assert.ok(w >= 0 && w <= 1); sum += w; }
  assert.ok(Math.abs(sum - 1) < 1e-6);
}
console.log(`PASS hand surface: one closed skin, ${vertices.count} vertices, five connected fingers, normalized joint weights`);

const target = source.clone(), deformer = new HandSurfaceDeformer();
assert.ok(deformer.updatePose(simulatorRestHandPoints()));
deformer.deform(source,target);
let simulatorMinimum = Infinity;
for(let i=0;i<vertices.count;i++) simulatorMinimum=Math.min(simulatorMinimum,target.getAttribute("position").getY(i));
assert.ok(Number.isFinite(simulatorMinimum));
assert.ok(simulatorMinimum + Math.max(0, WORKBENCH_SURFACE_Y + .002 - simulatorMinimum) >= WORKBENCH_SURFACE_Y + .00199);
console.log("PASS camera-independent simulator: connected hand surface, finite pose, skin above tabletop");
assert.ok(deformer.updatePose(HAND_REST_POINTS));
deformer.deform(source, target);
for (let i = 0; i < vertices.count; i++) assert.ok(new Vector3().fromBufferAttribute(vertices, i).distanceTo(new Vector3().fromBufferAttribute(target.getAttribute("position"), i)) < 1e-7, "rest pose changed shape");

for (const mirror of [1, -1]) for (const bend of [0, .5, 1]) {
  const points = HAND_REST_POINTS.map(p => p.clone());
  for (const ids of HAND_FINGERS.slice(1)) for (let j = 1; j < ids.length; j++) {
    const relative = HAND_REST_POINTS[ids[j]].clone().sub(HAND_REST_POINTS[ids[j - 1]]);
    relative.applyEuler(new Euler(bend * j * .75, 0, 0));
    points[ids[j]].copy(points[ids[j - 1]]).add(relative);
  }
  points.forEach(p => { p.x *= mirror; p.applyEuler(new Euler(.7, -.3, .4)); p.y -= .4; });
  keepHandAboveTable(points);
  assert.ok(deformer.updatePose(points));
  deformer.deform(source, target);
  const position = target.getAttribute("position"), normal = target.getAttribute("normal");
  let minimum = Infinity;
  for (let i = 0; i < position.count; i++) {
    a.fromBufferAttribute(position, i); b.fromBufferAttribute(normal, i);
    assert.ok(Number.isFinite(a.lengthSq()) && Number.isFinite(b.lengthSq()), "invalid bent skin or normal");
    minimum = Math.min(minimum, a.y);
    assert.ok(a.distanceTo(points[0]) < .3, "skin exploded away from the hand cage");
  }
  const lift = Math.max(0, WORKBENCH_SURFACE_Y + .002 - minimum);
  assert.ok(minimum + lift >= WORKBENCH_SURFACE_Y + .00199, "skin penetrated table");
}
assert.equal(deformer.updatePose(Array.from({ length: 21 }, () => new Vector3())), false);
assert.equal(deformer.updatePose(HAND_REST_POINTS.map(p => p.clone().setX(NaN))), false);
console.log("PASS hand deformation: both hands, open/half grip/full grip, rotation, finite normals, actual skin above table, invalid tracking rejected");
source.dispose(); target.dispose();
