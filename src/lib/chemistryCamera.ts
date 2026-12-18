import { Vector3 } from "three";

export type ChemistryView = "closeup" | "pour" | "overview";
type Vec3 = [number, number, number];
export const CHEMISTRY_ROOM_BOUNDS = {
  min: [-3.9, -1.08, -3.3] as Vec3,
  max: [3.95, 2.5, 3.3] as Vec3,
};
// Frame the visible cutaway, without the imaginary upper corners of removed walls.
export const CHEMISTRY_ROOM_OUTLINE: Vec3[] = [
  [-3.9,-1.08,-3.3], [3.95,-1.08,-3.3], [-3.9,-1.08,3.3], [3.95,-1.08,3.3],
  [-3.9,2.5,-3.3], [3.95,2.5,-3.3], [-3.9,2.5,3.3], [3.95,1.65,-.3],
];
function frameRoom(aspect: number) {
  const direction = new Vector3(.34,.3,1).normalize();
  const right = new Vector3(0,1,0).cross(direction).normalize();
  const up = direction.clone().cross(right).normalize();
  const tanV = Math.tan(24 * Math.PI / 180) * .94, tanH = tanV * aspect;
  const points = CHEMISTRY_ROOM_OUTLINE.map(point => {
    const vector = new Vector3(...point);
    return { x:vector.dot(right), y:vector.dot(up), depth:vector.dot(direction) };
  });
  const intervals = (distance: number) => {
    let left=-Infinity,rightEdge=Infinity,bottom=-Infinity,top=Infinity;
    for (const p of points) {
      const depth = distance-p.depth;
      left=Math.max(left,p.x-tanH*depth);rightEdge=Math.min(rightEdge,p.x+tanH*depth);
      bottom=Math.max(bottom,p.y-tanV*depth);top=Math.min(top,p.y+tanV*depth);
    }
    return { left,rightEdge,bottom,top, fits:left<=rightEdge && bottom<=top };
  };
  let low=Math.max(...points.map(p=>p.depth))+.1,high=50;
  for(let i=0;i<60;i++){const middle=(low+high)/2;if(intervals(middle).fits)high=middle;else low=middle;}
  const range=intervals(high);
  const target=right.clone().multiplyScalar((range.left+range.rightEdge)/2).addScaledVector(up,(range.bottom+range.top)/2);
  return { target,position:target.clone().addScaledVector(direction,high) };
}

/** Finite, room-aware presets; wheel zoom can never leave the laboratory. */
export function chemistryCameraPreset(view: ChemistryView, aspect: number) {
  const ratio = Math.max(
    0.35,
    Math.min(4, Number.isFinite(aspect) ? aspect : 1.6),
  );
  const portrait = Math.max(1, 1.15 / ratio);
  let position: Vec3, target: Vec3;
  if (view === "overview") {
    const frame = frameRoom(ratio);
    target = frame.target.toArray() as Vec3;
    position = frame.position.toArray() as Vec3;
  } else if (view === "pour") {
    target = [0, 0.12, 0.3];
    position = [0.03, 0.12 + 0.35 * portrait, 0.3 + 0.94 * portrait];
  } else {
    target = [0, 0.18, -0.12];
    position = [0.58, 0.18 + 0.52 * portrait, -0.12 + 1.85 * portrait];
  }
  const distance = Math.hypot(...position.map((v, i) => v - target[i]));
  return {
    position,
    target,
    minDistance: view === "overview" ? distance : 0.62,
    fov: 48,
    maxDistance:
      view === "overview" ? distance : Math.max(2.9, distance * 1.18),
    minPolarAngle: view === "overview" ? 0 : 0.85,
    maxPolarAngle: Math.PI * 0.49,
    minAzimuthAngle: -0.95,
    maxAzimuthAngle: 0.95,
  };
}

export function constrainChemistryCamera(position: Vec3): Vec3 {
  return [
    Math.max(-3.5, Math.min(3.5, position[0])),
    Math.max(0.04, Math.min(2.18, position[1])),
    Math.max(-2.85, Math.min(3.7, position[2])),
  ];
}
