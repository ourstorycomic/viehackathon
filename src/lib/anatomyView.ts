import * as THREE from "three";
import { frameApparatus } from "./cameraFraming";

export type AnatomyAngle = "front" | "back" | "side" | "perspective";
const directions: Record<AnatomyAngle, THREE.Vector3> = {
  front: new THREE.Vector3(0, 0, 1),
  back: new THREE.Vector3(0, 0, -1),
  side: new THREE.Vector3(1, 0, 0),
  perspective: new THREE.Vector3(0.8, 0.25, 1),
};

/** Frozen local mesh matrices still need fresh WORLD matrices after their root moves. */
export function anatomyBounds(root: THREE.Object3D) {
  root.updateWorldMatrix(true, false);
  root.updateMatrixWorld(true);
  const bounds = new THREE.Box3();
  root.traverseVisible((object) => {
    if (!(object instanceof THREE.Mesh)) return;
    if (!object.geometry.boundingBox) object.geometry.computeBoundingBox();
    if (object.geometry.boundingBox)
      bounds.union(
        object.geometry.boundingBox.clone().applyMatrix4(object.matrixWorld),
      );
  });
  return bounds;
}

export function frameAnatomy(
  root: THREE.Object3D,
  aspect: number,
  fov = 42,
  angle: AnatomyAngle | THREE.Vector3 = "front",
) {
  const bounds = anatomyBounds(root);
  if (bounds.isEmpty()) return null;
  return frameApparatus(
    bounds,
    aspect,
    fov,
    typeof angle === "string" ? directions[angle] : angle,
  );
}
