import { BufferGeometry, Matrix4, Vector3 } from "three";

/** Anatomical rest cage, in metres. The generated surface is our own asset. */
export const HAND_REST_POINTS = [
  [0, -.082, 0],
  [-.031, -.053, 0], [-.055, -.034, .002], [-.073, -.009, .004], [-.086, .012, .004],
  [-.029, -.003, 0], [-.035, .043, 0], [-.037, .071, 0], [-.038, .092, 0],
  [-.009, .002, 0], [-.009, .053, 0], [-.009, .084, 0], [-.009, .108, 0],
  [.014, 0, 0], [.017, .047, 0], [.020, .075, 0], [.023, .096, 0],
  [.034, -.008, 0], [.043, .029, 0], [.049, .050, 0], [.053, .069, 0],
].map(([x, y, z]) => new Vector3(x, y, z));

export const HAND_FINGERS = [[1, 2, 3, 4], [5, 6, 7, 8], [9, 10, 11, 12], [13, 14, 15, 16], [17, 18, 19, 20]];
export const HAND_SEGMENTS = HAND_FINGERS.flatMap(ids => ids.slice(0, 3).map((id, i) => [id, ids[i + 1]]));
export const HAND_SURFACE_URL = "/models/student-hand.json";

const restAxis = HAND_REST_POINTS[9].clone().sub(HAND_REST_POINTS[0]).normalize();
const restSide = new Vector3(restAxis.y, -restAxis.x, 0);
const restNormal = restSide.clone().cross(restAxis).normalize();
const restPalmWidth = HAND_REST_POINTS[5].distanceTo(HAND_REST_POINTS[17]);

/** Four influences per vertex; fingers blend across joints instead of displaying joint balls. */
export function handVertexWeights(point: Vector3) {
  const ranked = HAND_SEGMENTS.map(([a, b], index) => {
    const start = HAND_REST_POINTS[a], direction = HAND_REST_POINTS[b].clone().sub(start);
    const t = Math.max(0, Math.min(1, point.clone().sub(start).dot(direction) / direction.lengthSq()));
    const distance = point.distanceTo(start.clone().addScaledVector(direction, t));
    return { index: index + 1, score: 1 / Math.pow(distance + .004, 5), distance };
  }).sort((a, b) => a.distance - b.distance);
  const nearest = HAND_SEGMENTS[ranked[0].index - 1];
  const finger = HAND_FINGERS.find(ids => ids.includes(nearest[0]))!;
  const base = HAND_REST_POINTS[finger[0]], next = HAND_REST_POINTS[finger[1]];
  const extension = point.clone().sub(base).dot(next.clone().sub(base).normalize());
  const t = Math.max(0, Math.min(1, (extension + .014) / .034));
  const fingerWeight = t * t * (3 - 2 * t);
  const chosen = ranked.slice(0, 3), total = chosen.reduce((sum, bone) => sum + bone.score, 0);
  return {
    indices: [0, ...chosen.map(bone => bone.index)],
    weights: [1 - fingerWeight, ...chosen.map(bone => fingerWeight * bone.score / total)],
  };
}

function frame(start: Vector3, end: Vector3, normal: Vector3, width: number) {
  const axis = end.clone().sub(start);
  const side = axis.clone().cross(normal);
  if (side.lengthSq() < 1e-10) side.set(normal.y, -normal.x, .001);
  side.normalize();
  const depth = side.clone().cross(axis).normalize();
  return new Matrix4().makeBasis(side.multiplyScalar(width), axis, depth.multiplyScalar(width)).setPosition(start);
}

const restFrames = [
  frame(HAND_REST_POINTS[0], HAND_REST_POINTS[9], restNormal, 1),
  ...HAND_SEGMENTS.map(([a, b]) => frame(HAND_REST_POINTS[a], HAND_REST_POINTS[b], restNormal, 1)),
];
const inverseRest = restFrames.map(matrix => matrix.clone().invert());

/** Reusable buffers: no geometry allocation or skeleton rebuilding in the render loop. */
export class HandSurfaceDeformer {
  readonly transforms = Array.from({ length: 16 }, () => new Matrix4());
  private normal = new Vector3();
  private axis = new Vector3();
  private side = new Vector3();
  private depth = new Vector3();
  private point = new Vector3();
  private result = new Vector3();

  updatePose(points: Vector3[]) {
    if (points.length !== 21 || points.some(point => !Number.isFinite(point.lengthSq()))) return false;
    this.axis.subVectors(points[9], points[0]);
    this.side.subVectors(points[17], points[5]);
    this.normal.crossVectors(this.side, this.axis);
    if (this.axis.lengthSq() < 1e-10 || this.normal.lengthSq() < 1e-12) return false;
    this.normal.normalize();
    const width = Math.max(.35, Math.min(2, points[5].distanceTo(points[17]) / restPalmWidth));
    for (let i = 0; i < this.transforms.length; i++) {
      const [a, b] = i === 0 ? [0, 9] : HAND_SEGMENTS[i - 1];
      this.axis.subVectors(points[b], points[a]);
      // Coincident tracked joints keep a small finite segment rather than producing NaN normals.
      if (this.axis.lengthSq() < 1e-10) this.axis.subVectors(points[9], points[0]).normalize().multiplyScalar(.001);
      this.side.crossVectors(this.axis, this.normal);
      if (this.side.lengthSq() < 1e-10) this.side.subVectors(points[17], points[5]);
      this.side.normalize().multiplyScalar(width);
      this.depth.crossVectors(this.side, this.axis).normalize().multiplyScalar(width);
      this.transforms[i].makeBasis(this.side, this.axis, this.depth).setPosition(points[a]).multiply(inverseRest[i]);
    }
    return true;
  }

  deform(source: BufferGeometry, target: BufferGeometry) {
    const rest = source.getAttribute("position"), indices = source.getAttribute("skinIndex"), weights = source.getAttribute("skinWeight");
    const output = target.getAttribute("position");
    for (let i = 0; i < rest.count; i++) {
      this.result.set(0, 0, 0);
      for (let j = 0; j < 4; j++) {
        const weight = weights.getComponent(i, j);
        if (!weight) continue;
        this.point.fromBufferAttribute(rest, i).applyMatrix4(this.transforms[indices.getComponent(i, j)]);
        this.result.addScaledVector(this.point, weight);
      }
      output.setXYZ(i, this.result.x, this.result.y, this.result.z);
    }
    output.needsUpdate = true;
    target.computeVertexNormals();
  }
}
