type Position = [number, number, number];
const smooth = (x: number) => {
  const t = Math.max(0, Math.min(1, x));
  return t * t * (3 - 2 * t);
};
export interface PourMotion {
  started: number;
  sourceId: string;
  targetId: string;
  start: Position;
  sourceFill: number;
  targetFill: number;
  sourceMouth: number;
  targetMouth: number;
  sourceColor: string;
  targetColor: string;
}
export const POUR_DURATION = 2800;
export function vesselPourPose(
  progress: number,
  motion: PourMotion,
  target: Position,
) {
  const p = Math.max(0, Math.min(1, progress));
  const rise = smooth(p / 0.22),
    approach = smooth((p - 0.15) / 0.18),
    returning = smooth((p - 0.82) / 0.18);
  const tilt = -1.18 * approach * (1 - returning),
    grip = 0.1;
  // At full tilt, the vessel mouth is directly above the receiving center.
  const xPour = target[0] + (motion.sourceMouth - grip) * Math.sin(-1.18);
  const yPour =
    target[1] +
    motion.targetMouth +
    0.13 -
    grip -
    (motion.sourceMouth - grip) * Math.cos(-1.18);
  const x =
    motion.start[0] + (xPour - motion.start[0]) * approach * (1 - returning);
  const y =
    motion.start[1] + (yPour - motion.start[1]) * rise * (1 - returning);
  const z =
    motion.start[2] +
    (target[2] - motion.start[2]) * approach * (1 - returning);
  const transferred = Math.max(0, Math.min(1, (p - 0.36) / 0.43));
  return {
    position: [x, y, z] as Position,
    tilt,
    transferred,
    pouring: p >= 0.36 && p < 0.79,
    mouth: [
      x - (motion.sourceMouth - grip) * Math.sin(tilt),
      y + grip + (motion.sourceMouth - grip) * Math.cos(tilt),
      z,
    ] as Position,
  };
}
