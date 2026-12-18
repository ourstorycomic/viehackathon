import { Vector3, type Quaternion } from "three";
import type { Position3 } from "./phoneControl";

export const PHONE_MARKER_ID = 37;
export interface MarkerSample {
  x: number;
  y: number;
  roll: number;
  area: number;
  at: number;
}
export function markerSample(
  corners: { x: number; y: number }[],
  width: number,
  height: number,
  at: number,
): MarkerSample | null {
  if (
    corners.length !== 4 ||
    width <= 0 ||
    height <= 0 ||
    corners.some((p) => !Number.isFinite(p.x) || !Number.isFinite(p.y))
  )
    return null;
  const area =
    Math.abs(
      corners.reduce((sum, p, i) => {
        const q = corners[(i + 1) % 4];
        return sum + p.x * q.y - q.x * p.y;
      }, 0),
    ) /
    2 /
    width /
    height;
  if (area < 0.003 || area > 0.8) return null;
  const center = corners.reduce(
    (s, p) => ({ x: s.x + p.x / 4, y: s.y + p.y / 4 }),
    { x: 0, y: 0 },
  );
  return {
    x: 1 - center.x / width,
    y: center.y / height,
    roll:
      (-Math.atan2(corners[1].y - corners[0].y, corners[1].x - corners[0].x) *
        180) /
      Math.PI,
    area,
    at,
  };
}
const clamp = (v: number, min: number, max: number) =>
  Math.max(min, Math.min(max, v));
export class PhoneMarkerTracker {
  private sample: MarkerSample | null = null;
  private baseline: MarkerSample | null = null;
  private epoch = "";
  observe(sample: MarkerSample) {
    this.sample = sample;
  }
  reset() {
    this.baseline = null;
  }
  clear() {
    this.sample = null;
    this.baseline = null;
  }
  fresh(now = performance.now()) {
    return !!this.sample && now >= this.sample.at && now - this.sample.at < 450;
  }
  pose(rest: Position3, epoch: string, now = performance.now()) {
    if (!this.fresh(now)) return null;
    if (epoch !== this.epoch) {
      this.epoch = epoch;
      this.baseline = null;
    }
    const sample = this.sample!;
    if (!this.baseline) this.baseline = { ...sample };
    const base = this.baseline;
    let roll = sample.roll - base.roll;
    roll = ((((roll + 180) % 360) + 360) % 360) - 180;
    const depth = clamp(
      (Math.sqrt(sample.area / base.area) - 1) * 0.25,
      -0.12,
      0.18,
    );
    return {
      position: [
        clamp(rest[0] + (sample.x - base.x) * 1.8, -0.78, 0.78),
        clamp(rest[1] + 0.06 + (base.y - sample.y) * 1.45, -0.03, 0.75),
        rest[2] + depth,
      ] as Position3,
      tilt: (-clamp(roll, -75, 75) * Math.PI) / 180,
      pitch: 0,
    };
  }
}
export const phoneMarkerTracker = new PhoneMarkerTracker();

/** Short relative IMU estimate with stationary velocity reset. It is not absolute position tracking. */
export class ShortMotionEstimate {
  private velocity = new Vector3();
  private position = new Vector3();
  private still = 0;
  reset() {
    this.velocity.set(0, 0, 0);
    this.position.set(0, 0, 0);
    this.still = 0;
  }
  update(
    acceleration: { x: number; y: number; z: number },
    orientation: Quaternion,
    baseline: Quaternion,
    dt: number,
  ) {
    if (
      !Object.values(acceleration).every(Number.isFinite) ||
      dt <= 0 ||
      dt > 0.1
    ) {
      this.velocity.set(0, 0, 0);
      return this.value();
    }
    const world = new Vector3(
      acceleration.x,
      acceleration.y,
      acceleration.z,
    ).applyQuaternion(orientation);
    const right = new Vector3(1, 0, 0).applyQuaternion(baseline);
    right.z = 0;
    right.normalize();
    const input = new Vector3(world.dot(right), world.z, 0);
    if (input.length() < 0.22) {
      this.still += dt;
      if (this.still > 0.12) this.velocity.set(0, 0, 0);
    } else {
      this.still = 0;
      this.velocity.addScaledVector(input, dt);
    }
    this.velocity.clampLength(0, 0.7);
    this.position.addScaledVector(this.velocity, dt);
    this.position.x = clamp(this.position.x, -0.4, 0.4);
    this.position.y = clamp(this.position.y, -0.2, 0.55);
    return this.value();
  }
  value() {
    return { x: this.position.x, y: this.position.y, z: 0 };
  }
}
