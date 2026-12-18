import { Euler, Plane, Raycaster, Vector2, Vector3, type Camera } from "three";
import type { HandLandmark } from "./handTracking";

export const WORKBENCH_SURFACE_Y = -0.052;
export const HAND_GEOMETRY_RADIUS = 0.045;

/** Translate the complete hand instead of independently flattening its fingers. */
export function keepHandAboveTable(points: Vector3[], tableY = WORKBENCH_SURFACE_Y) {
  if (!points.length) return 0;
  const minimum = Math.min(...points.map(point => point.y - HAND_GEOMETRY_RADIUS));
  const lift = Math.max(0, tableY + 0.002 - minimum);
  if (lift) points.forEach(point => { point.y += lift; });
  return lift;
}

/** Shared by the rendered hand and the apparatus controller, in the same camera/scene. */
export function workbenchHandPose(landmarks: HandLandmark[], camera: Camera, canvas: {
  left: number; top: number; width: number; height: number;
}, viewport: { width: number; height: number }) {
  if (landmarks.length < 21 || landmarks.some(point => !Number.isFinite(point.x) || !Number.isFinite(point.y) || !Number.isFinite(point.z))) return null;
  const ids = [0, 5, 9, 13, 17];
  const center = ids.reduce((sum, id) => sum.add(new Vector3(landmarks[id].x, landmarks[id].y, landmarks[id].z)), new Vector3()).multiplyScalar(0.2);
  const screenX = (1 - center.x) * viewport.width, screenY = center.y * viewport.height;
  if (screenX < canvas.left || screenX > canvas.left + canvas.width || screenY < canvas.top || screenY > canvas.top + canvas.height) return null;
  const ray = new Raycaster();
  ray.setFromCamera(new Vector2((screenX - canvas.left) / canvas.width * 2 - 1, 1 - (screenY - canvas.top) / canvas.height * 2), camera);
  const palm = ray.ray.intersectPlane(new Plane(new Vector3(0, 0, 1), -0.36), new Vector3());
  if (!palm) return null;
  palm.x = Math.max(-0.82, Math.min(0.82, palm.x));
  palm.y = Math.max(WORKBENCH_SURFACE_Y, Math.min(0.85, palm.y));
  const span = Math.max(0.04, Math.hypot(landmarks[9].x - landmarks[0].x, landmarks[9].y - landmarks[0].y));
  const scale = Math.min(1.5, 0.095 / span);
  const points = landmarks.map(point => new Vector3(
    palm.x - (point.x - center.x) * scale,
    palm.y - (point.y - center.y) * scale,
    palm.z + Math.max(-0.08, Math.min(0.08, (point.z - center.z) * scale)),
  ));
  const lift = keepHandAboveTable(points);
  palm.y += lift;
  return { points, palm, atTable: lift > 0 };
}

/** Bound the tilted cylinder, including its bottom edge, rather than only clamping the origin. */
export function keepVesselAboveTable(position: [number, number, number], tilt: number, pitch = 0, height = 0.28, radius = 0.092) {
  const rotation = new Euler(pitch, 0, tilt);
  let lowest = Infinity;
  for (const y of [-0.1, height - 0.1]) for (let i = 0; i < 16; i++) {
    const a = i * Math.PI / 8;
    const point = new Vector3(Math.cos(a) * radius, y, Math.sin(a) * radius).applyEuler(rotation);
    lowest = Math.min(lowest, position[1] + 0.1 + point.y);
  }
  const lift = Math.max(0, WORKBENCH_SURFACE_Y + 0.002 - lowest);
  return [position[0], position[1] + lift, position[2]] as [number, number, number];
}
