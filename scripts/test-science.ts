import assert from "node:assert/strict";
import {
  chemistryCameraPreset,
  constrainChemistryCamera,
  CHEMISTRY_ROOM_OUTLINE,
} from "../src/lib/chemistryCamera";
import * as THREE from "three";
import { frameApparatus } from "../src/lib/cameraFraming";
import { deviceSensors } from "../src/lib/deviceSensors";
import {
  PHYSICS_LESSONS,
  defaultsFor,
  initialSimulation,
  advanceSimulation,
  evaluatePhysics,
  dampCabinetAngle,
} from "../src/lib/physicsStudio";
import { clampPanelPosition } from "../src/lib/floatingPanel";
import { vesselPourPose, type PourMotion } from "../src/lib/vesselMotion";
import {
  createHandState,
  createDefaultSingleHand,
  updateMultiHandState,
  updateSingleHand,
  type HandLandmark,
} from "../src/lib/handTracking";
import {
  circuitMeasurements,
  lensImage,
  pendulumEnergy,
  stepPendulum,
} from "../src/lib/physics";
import { getChemicalById, labChemicals } from "../src/lib/chemicals";
import { getReaction } from "../src/lib/reactions";
import { experimentHref, submissionScore } from "../src/lib/workspace";
import { experiments } from "../src/lib/experiments";
import {
  showcaseBottlePose,
  showcaseChemistry,
} from "../src/lib/homeExperiment";

let passed = 0;
function test(name: string, run: () => void) {
  run();
  passed++;
  console.log(`PASS ${name}`);
}
const near = (actual: number, expected: number, epsilon = 1e-6) =>
  assert.ok(Math.abs(actual - expected) < epsilon, `${actual} ≠ ${expected}`);
function hand(closed = false, scale = 1): HandLandmark[] {
  const points = [
    [0.5, 0.85],
    [0.42, 0.76],
    [0.34, 0.68],
    [0.3, 0.58],
    [0.27, 0.52],
    [0.43, 0.62],
    [0.42, 0.43],
    [0.42, 0.34],
    [0.42, 0.26],
    [0.5, 0.6],
    [0.5, 0.38],
    [0.5, 0.27],
    [0.5, 0.18],
    [0.57, 0.62],
    [0.58, 0.44],
    [0.58, 0.34],
    [0.58, 0.27],
    [0.64, 0.66],
    [0.66, 0.52],
    [0.67, 0.44],
    [0.68, 0.36],
  ];
  if (closed) {
    points[4] = [0.46, 0.67];
    for (const [tip, pip] of [
      [8, 6],
      [12, 10],
      [16, 14],
      [20, 18],
    ]) {
      points[tip] = [points[pip][0], 0.73];
      points[tip - 1] = [points[pip][0] - 0.02, 0.67];
    }
  }
  return points.map(([x, y]) => ({
    x: 0.5 + (x - 0.5) * scale,
    y: 0.85 + (y - 0.85) * scale,
    z: 0,
  }));
}
function tilt(points: HandLandmark[], radians: number) {
  return points.map((p) => ({
    x: 0.5 + (p.x - 0.5) * Math.cos(radians) - (p.y - 0.85) * Math.sin(radians),
    y:
      0.85 + (p.x - 0.5) * Math.sin(radians) + (p.y - 0.85) * Math.cos(radians),
    z: p.z,
  }));
}

test("hand sessions and reset states do not share mutable arrays", () => {
  const a = createHandState(),
    b = createHandState();
  a.leftHand.palmPos[0] = 9;
  a.rightHand.landmarks.push({ x: 1, y: 1, z: 0 });
  assert.equal(b.leftHand.palmPos[0], 0);
  assert.equal(b.rightHand.landmarks.length, 0);
});
test("open hands stay open at different camera distances", () => {
  for (const scale of [0.3, 0.5, 1]) {
    const state = createDefaultSingleHand();
    for (let t = 0; t <= 600; t += 16)
      updateSingleHand(state, hand(false, scale), t);
    assert.equal(state.gesture, "OPEN");
    assert.equal(state.isHolding, false);
  }
});
test("grabbing works at continuous 60 FPS and requires stable intent", () => {
  const state = createDefaultSingleHand();
  for (let t = 0; t < 300; t += 16) updateSingleHand(state, hand(), t);
  updateSingleHand(state, hand(true), 304);
  assert.equal(state.isHolding, false);
  for (let t = 320; t <= 700; t += 16) updateSingleHand(state, hand(true), t);
  assert.equal(state.gesture, "GRAB");
  assert.equal(state.isHolding, false);
});
test("pour requires a sustained tilt, and losing detection stops pouring", () => {
  const state = createDefaultSingleHand();
  for (let t = 0; t <= 400; t += 16) updateSingleHand(state, hand(true), t);
  state.heldObjectId = "bottle";
  state.isHolding = true;
  updateSingleHand(state, tilt(hand(true), 0.8), 416);
  assert.notEqual(state.gesture, "POUR");
  for (let t = 432; t <= 750; t += 16)
    updateSingleHand(state, tilt(hand(true), 0.8), t);
  assert.equal(state.gesture, "POUR");
  updateSingleHand(state, null, 760);
  assert.equal(state.detected, false);
  assert.notEqual(state.gesture, "POUR");
  assert.equal(state.isHolding, true);
  updateSingleHand(state, null, 1200);
  assert.equal(state.isHolding, false);
  assert.equal(state.heldObjectId, null);
});
test("opening releases a held object after hysteresis", () => {
  const state = createDefaultSingleHand();
  for (let t = 0; t <= 500; t += 16) updateSingleHand(state, hand(true), t);
  state.heldObjectId = "beaker";
  state.isHolding = true;
  for (let t = 516; t < 1400; t += 16) updateSingleHand(state, hand(), t);
  assert.equal(state.gesture, "OPEN");
  assert.equal(state.isHolding, false);
  assert.equal(state.heldObjectId, null);
});
test("two hands remain separate and malformed frames are ignored", () => {
  const state = createHandState();
  updateMultiHandState(
    state,
    {
      landmarks: [hand(), hand()],
      handednesses: [[{ categoryName: "Left" }], [{ categoryName: "Right" }]],
    },
    100,
  );
  assert.equal(state.activeHandsCount, 2);
  assert.equal(state.leftHand.detected, true);
  assert.equal(state.rightHand.detected, true);
  updateMultiHandState(
    state,
    { landmarks: [[], hand().map((p) => ({ ...p, x: NaN }))] },
    600,
  );
  assert.equal(state.activeHandsCount, 0);
  assert.equal(state.detected, false);
});
test("pendulum energy is conserved over one minute without damping", () => {
  let motion = { angle: Math.PI / 4, velocity: 0 };
  const initial = pendulumEnergy(motion.angle, 0, 2, 2, 9.8).total;
  for (let i = 0; i < 3600; i++)
    motion = stepPendulum(motion.angle, motion.velocity, 2, 9.8, 0, 1 / 60);
  near(
    pendulumEnergy(motion.angle, motion.velocity, 2, 2, 9.8).total,
    initial,
    1e-5,
  );
});
test("pendulum damping dissipates energy", () => {
  let motion = { angle: Math.PI / 4, velocity: 0 };
  const initial = pendulumEnergy(motion.angle, 0, 2, 2, 9.8).total;
  for (let i = 0; i < 600; i++)
    motion = stepPendulum(motion.angle, motion.velocity, 2, 9.8, 0.2, 1 / 60);
  assert.ok(
    pendulumEnergy(motion.angle, motion.velocity, 2, 2, 9.8).total <
      initial * 0.25,
  );
});
test("circuit obeys Ohm's law and open-switch current is zero", () => {
  const closed = circuitMeasurements(12, 10, 5, true);
  near(closed.current, 0.8);
  near(closed.bulbPower, 3.2);
  near(closed.bulbVoltage, 4);
  near(circuitMeasurements(12, 10, 5, false).current, 0);
  near(circuitMeasurements(12, 0, 0, true).current, 0);
});
test("lens handles real, virtual and focal-plane images", () => {
  const real = lensImage(10, 30, 3);
  near(real.distance, 15);
  near(real.height, -1.5);
  assert.equal(real.virtual, false);
  const virtual = lensImage(10, 5, 3);
  near(virtual.distance, -10);
  near(virtual.height, 6);
  assert.equal(virtual.virtual, true);
  assert.equal(lensImage(10, 10, 3).atFocus, true);
  assert.equal(lensImage(10, 10, 3).distance, Infinity);
});
test("chemistry cabinets retain water and oxides while excluding equipment", () => {
  assert.ok(labChemicals.some((chemical) => chemical.id === "water"));
  assert.ok(labChemicals.some((chemical) => chemical.id === "mgo"));
  assert.ok(labChemicals.some((chemical) => chemical.id === "o2"));
  assert.ok(
    !labChemicals.some((chemical) =>
      ["lens", "microscope", "battery", "pendulum"].includes(chemical.id),
    ),
  );
});
test("neutralization products reference existing water resource", () => {
  for (const acid of ["hcl", "h2so4"]) {
    const reaction = getReaction(
      getChemicalById(acid)!,
      getChemicalById("baoh2")!,
    );
    assert.ok(reaction);
    assert.ok(reaction.products.includes("water"));
    reaction.products.forEach((id) => assert.ok(getChemicalById(id)));
  }
});
test("experiment links retain lesson and assignment identifiers", () => {
  for (const experiment of experiments) {
    const url = new URL(
      experimentHref(experiment, "assignment-test"),
      "http://localhost",
    );
    assert.equal(url.searchParams.get("experiment"), experiment.id);
    assert.equal(url.searchParams.get("assignment"), "assignment-test");
    assert.equal(
      url.pathname,
      experiment.subject === "biology" ? "/biology" : "/lab",
    );
  }
});
test("grading normalizes question counts to a ten-point scale", () => {
  near(submissionScore({ correctCount: 2, totalQuestions: 3 } as never), 6.7);
  near(submissionScore({ correctCount: 0, totalQuestions: 0 } as never), 0);
});
test("homepage pour starts empty, stops at the end and obeys stoichiometry", () => {
  near(showcaseChemistry(0, 1).volume, 40);
  near(showcaseChemistry(0, 1).precipitateGrams, 0);
  near(showcaseChemistry(1, 1).volume, 60);
  near(showcaseChemistry(1, 1).precipitateGrams, 1.9512);
  near(showcaseChemistry(1, 0.2).precipitateGrams, 0.39024);
  assert.equal(showcaseChemistry(0, 1).pouring, false);
  assert.equal(showcaseChemistry(1, 1).pouring, false);
  near(showcaseChemistry(2, 1).volume, 60);
});
test("homepage liquid stream originates above the receiving beaker throughout the pour", () => {
  for (let p = 0.221; p < 0.78; p += 0.01) {
    const pose = showcaseBottlePose(p);
    const mouthX = pose.x - 2.15 * Math.sin(pose.tilt);
    const mouthY = pose.y + 2.15 * Math.cos(pose.tilt);
    assert.ok(Math.abs(mouthX - 1) < 0.7, "stream must land inside the beaker");
    assert.ok(mouthY > 1.75, "bottle mouth must clear the beaker rim");
  }
  near(showcaseBottlePose(0).tilt, 0);
  near(showcaseBottlePose(1).tilt, 0);
  near(showcaseBottlePose(1).x, showcaseBottlePose(0).x);
});
test("cabinet door converges monotonically even after a multi-second loading stall", () => {
  for (const dt of [0, 1 / 144, 1 / 30, 0.5, 3, 60]) {
    const next = dampCabinetAngle(0, 2, dt);
    assert.ok(next >= 0 && next <= 2);
    const closing = dampCabinetAngle(2, 0, dt);
    assert.ok(closing >= 0 && closing <= 2);
  }
  near(
    dampCabinetAngle(0, 2, 1),
    dampCabinetAngle(dampCabinetAngle(0, 2, 0.3), 2, 0.7),
  );
});
test("all ten workbenches have valid parameter ranges and usable initial readouts", () => {
  assert.equal(PHYSICS_LESSONS.length, 10);
  for (const lesson of PHYSICS_LESSONS) {
    const p = defaultsFor(lesson.id);
    for (const v of lesson.variables)
      assert.ok(v.min <= p[v.key] && p[v.key] <= v.max);
    const result = evaluatePhysics(lesson.id, p, initialSimulation(p));
    assert.equal(result.readings.length, 3);
    assert.ok(Number.isFinite(result.plot));
    assert.ok(lesson.assumptions.length > 30);
  }
});
test("research pendulum conserves energy at large amplitude and different frame rates", () => {
  const p = { ...defaultsFor("pendulum"), angle: 60 };
  const energy = evaluatePhysics("pendulum", p, initialSimulation(p))
    .readings[2].value;
  for (const hz of [30, 60, 144]) {
    let s = initialSimulation(p);
    for (let i = 0; i < hz * 10; i++)
      s = advanceSimulation("pendulum", p, s, 1 / hz);
    near(evaluatePhysics("pendulum", p, s).readings[2].value, energy, 1e-6);
  }
});
test("spring period scales with sqrt(m) and kinetic plus potential energy is constant", () => {
  const p = defaultsFor("spring"),
    base = evaluatePhysics("spring", p, initialSimulation(p));
  const heavy = evaluatePhysics(
    "spring",
    { ...p, mass: p.mass * 4 },
    initialSimulation(p),
  );
  near(heavy.readings[0].value, base.readings[0].value * 2);
  for (let t = 0; t < 3; t += 0.017) {
    const q = evaluatePhysics("spring", p, {
      time: t,
      angle: 0,
      angularVelocity: 0,
    });
    near(
      0.5 * p.mass * q.pose.speed ** 2 + 0.5 * p.stiffness * q.pose.x ** 2,
      q.readings[2].value,
    );
  }
});
test("projectile lands at predicted range and complementary launch angles give equal range", () => {
  const p = defaultsFor("projectile");
  const first = evaluatePhysics(
      "projectile",
      { ...p, angle: 30 },
      initialSimulation(p),
    ),
    second = evaluatePhysics(
      "projectile",
      { ...p, angle: 60 },
      initialSimulation(p),
    );
  near(first.readings[0].value, second.readings[0].value);
  const landed = evaluatePhysics("projectile", p, {
    time: 100,
    angle: 0,
    angularVelocity: 0,
  });
  near(landed.pose.x, landed.readings[0].value);
  near(landed.pose.y, 0);
});
test("incline distinguishes static equilibrium from sliding and stops at the end of the track", () => {
  const p: Record<string, number> = {
    ...defaultsFor("incline"),
    angle: 10,
    friction: 0.5,
  };
  const stopped = evaluatePhysics("incline", p, {
    time: 100,
    angle: 0,
    angularVelocity: 0,
  });
  near(stopped.pose.distance, 0);
  near(stopped.readings[0].value, 0);
  near(stopped.readings[2].value, p.mass * 9.81 * Math.sin(Math.PI / 18));
  const free = evaluatePhysics(
    "incline",
    { ...p, angle: 30, friction: 0 },
    { time: 100, angle: 0, angularVelocity: 0 },
  );
  near(free.readings[0].value, 4.905);
  near(free.pose.distance, 3);
});
test("collisions preserve momentum; restitution controls kinetic energy loss", () => {
  for (const e of [0, 0.3, 1]) {
    const p: Record<string, number> = {
        ...defaultsFor("collision"),
        mass1: 1.4,
        mass2: 0.6,
        restitution: e,
      },
      r = evaluatePhysics("collision", p, {
        time: 4,
        angle: 0,
        angularVelocity: 0,
      }),
      v1 = r.readings[1].value,
      v2 = r.readings[2].value;
    near(p.mass1 * v1 + p.mass2 * v2, p.mass1 * p.speed);
    near(v2 - v1, e * p.speed);
    assert.ok(r.plot <= 0.5 * p.mass1 * p.speed ** 2 + 1e-9);
    if (e === 1) near(r.plot, 0.5 * p.mass1 * p.speed ** 2);
  }
});
test("series/parallel circuit obeys Ohm law and an open switch has no current", () => {
  const p = defaultsFor("circuit"),
    series = evaluatePhysics("circuit", p, initialSimulation(p)),
    parallel = evaluatePhysics(
      "circuit",
      { ...p, parallel: 1 },
      initialSimulation(p),
    );
  near(series.readings[0].value, 100);
  near(series.readings[1].value, 0.06);
  near(parallel.readings[0].value, 24);
  near(parallel.readings[1].value, 0.25);
  near(
    evaluatePhysics("circuit", { ...p, closed: 0 }, initialSimulation(p))
      .readings[1].value,
    0,
  );
});
test("refraction handles Snell law, critical incidence and total internal reflection", () => {
  const p = { ...defaultsFor("refraction"), n1: 1.5, n2: 1, angle: 30 };
  const r = evaluatePhysics("refraction", p, initialSimulation(p));
  near(Math.sin((r.readings[0].value * Math.PI) / 180), 0.75);
  const critical = (Math.asin(1 / 1.5) * 180) / Math.PI;
  near(
    evaluatePhysics(
      "refraction",
      { ...p, angle: critical },
      initialSimulation(p),
    ).readings[0].value,
    90,
    1e-5,
  );
  assert.equal(
    evaluatePhysics("refraction", { ...p, angle: 60 }, initialSimulation(p))
      .pose.tir,
    1,
  );
});
test("standing wave frequency follows tension and has fixed boundary nodes", () => {
  const p = defaultsFor("waves"),
    a = evaluatePhysics("waves", p, initialSimulation(p)),
    b = evaluatePhysics(
      "waves",
      { ...p, tension: p.tension * 4 },
      initialSimulation(p),
    );
  near(b.readings[0].value, 2 * a.readings[0].value);
  near(a.readings[0].value * a.readings[1].value, a.readings[2].value);
  near(Math.sin(p.mode * Math.PI), 0);
});
test("Archimedes converts cm3 to SI and balances the suspended body", () => {
  const p = { ...defaultsFor("buoyancy"), volume: 100, immersion: 100 };
  const r = evaluatePhysics("buoyancy", p, initialSimulation(p));
  near(r.readings[0].value, 0.981);
  near(r.readings[0].value + r.readings[2].value, r.readings[1].value);
  near(
    evaluatePhysics("buoyancy", { ...p, immersion: 0 }, initialSimulation(p))
      .readings[0].value,
    0,
  );
});
test("tutor panel stays reachable after dragging and shrinking to a phone viewport", () => {
  const bounds = clampPanelPosition(
    { x: 1000, y: 800 },
    { width: 359, height: 400 },
    { width: 375, height: 667 },
  );
  near(bounds.x, 8);
  near(bounds.y, 259);
  const negative = clampPanelPosition(
    { x: -400, y: -50 },
    { width: 340, height: 300 },
    { width: 1280, height: 800 },
  );
  near(negative.x, 8);
  near(negative.y, 76);
});
test("workbench pour starts and ends at rest and its stream clears the receiving rim", () => {
  const motion: PourMotion = {
      started: 0,
      sourceId: "source",
      targetId: "target",
      start: [-0.32, -0.06, 0.36],
      sourceFill: 0.65,
      targetFill: 0,
      sourceMouth: 0.28,
      targetMouth: 0.24,
      sourceColor: "#2563eb",
      targetColor: "transparent",
    },
    target: [number, number, number] = [0.32, -0.06, 0.36];
  const start = vesselPourPose(0, motion, target),
    end = vesselPourPose(1, motion, target);
  near(start.tilt, 0);
  near(end.tilt, 0);
  near(start.position[0], end.position[0]);
  near(start.position[1], end.position[1]);
  near(end.transferred, 1);
  for (let progress = 0.36; progress < 0.79; progress += 0.01) {
    const pose = vesselPourPose(progress, motion, target);
    near(pose.mouth[0], target[0]);
    assert.ok(pose.mouth[1] > target[1] + motion.targetMouth);
    assert.equal(pose.pouring, true);
  }
});
test("sensor subscribers never activate hardware and simulated pour fully stops", () => {
  const host = globalThis as unknown as { window?: unknown };
  const previous = host.window;
  let starts = 0;
  host.window = {
    addEventListener: () => {
      starts++;
    },
    removeEventListener: () => {},
  };
  try {
    const unsubscribe = deviceSensors.subscribe(() => {});
    assert.equal(starts, 0);
    deviceSensors.simulatePour(0.8);
    assert.equal(deviceSensors.getData().isPourTilted, true);
    assert.equal(deviceSensors.getData().pitch, -30);
    deviceSensors.simulatePour(0);
    assert.equal(deviceSensors.getData().pitch, 0);
    assert.equal(deviceSensors.getData().pourIntensity, 0);
    assert.equal(deviceSensors.getData().isPourTilted, false);
    unsubscribe();
  } finally {
    if (previous === undefined) delete host.window;
    else host.window = previous;
  }
});
test("apparatus framing keeps all eight bounds corners visible on portrait and wide screens", () => {
  for (const aspect of [0.65, 1, 1.5, 3.5]) {
    for (const box of [
      new THREE.Box3(
        new THREE.Vector3(-3.3, 0, -0.6),
        new THREE.Vector3(3.3, 1.2, 0.6),
      ),
      new THREE.Box3(
        new THREE.Vector3(-1.3, 0, -0.35),
        new THREE.Vector3(0.9, 2.5, 0.4),
      ),
    ]) {
      const frame = frameApparatus(box, aspect);
      const camera = new THREE.PerspectiveCamera(40, aspect, 0.01, 100);
      camera.position.copy(frame.position);
      camera.lookAt(frame.target);
      camera.updateMatrixWorld();
      for (const x of [box.min.x, box.max.x])
        for (const y of [box.min.y, box.max.y])
          for (const z of [box.min.z, box.max.z]) {
            const projected = new THREE.Vector3(x, y, z).project(camera);
            assert.ok(Math.abs(projected.x) < 1 && Math.abs(projected.y) < 1);
            assert.ok(projected.z > -1 && projected.z < 1);
          }
    }
  }
});
test("chemistry room camera keeps vessels visible and rejects zoom outside the room", () => {
  for (const aspect of [0.55, 0.85, 1.6, 2.8, 4]) {
    for (const view of ["closeup", "pour"] as const) {
      const preset = chemistryCameraPreset(view, aspect);
      const camera = new THREE.PerspectiveCamera(preset.fov, aspect, 0.015, 40);
      camera.position.set(...preset.position);
      camera.lookAt(...preset.target);
      camera.updateMatrixWorld();
      for (const x of [-0.43, 0.43])
        for (const y of [-0.05, 0.24]) {
          const projected = new THREE.Vector3(x, y, 0.36).project(camera);
          assert.ok(
            Math.abs(projected.x) < 1 && Math.abs(projected.y) < 1,
            `${view} at ${aspect} clipped vessel`,
          );
        }
      assert.ok(Number.isFinite(preset.maxDistance) && preset.maxDistance < 7);
    }
  }
  assert.deepEqual(constrainChemistryCamera([100, -50, 90]), [3.5, 0.04, 3.7]);
  assert.deepEqual(
    constrainChemistryCamera([-100, 50, -90]),
    [-3.5, 2.18, -2.85],
  );
});
test("whole-room view fits every wall, cabinet and floor boundary without cropping", () => {
  for (const aspect of [0.4, 0.55, 0.85, 1.6, 2.8, 4]) {
    const preset = chemistryCameraPreset("overview", aspect);
    const camera = new THREE.PerspectiveCamera(preset.fov, aspect, 0.015, 40);
    camera.position.set(...preset.position);
    camera.lookAt(...preset.target);
    camera.updateMatrixWorld();
    let extent = 0;
    for (const vertex of CHEMISTRY_ROOM_OUTLINE) {
      const point = new THREE.Vector3(...vertex).project(camera);
      extent = Math.max(extent, Math.abs(point.x), Math.abs(point.y));
      assert.ok(Math.abs(point.x) < .98 && Math.abs(point.y) < .98, `room clipped at ${aspect}`);
      assert.ok(point.z < 1 && point.z > -1);
    }
    assert.ok(extent > .9, "overview wastes the canvas instead of filling it");
  }
});
console.log(`\n${passed} science regression checks passed.`);
