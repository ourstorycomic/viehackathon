import * as THREE from "three";

/** Fit every corner of an apparatus to the perspective frustum, including its depth. */
export function frameApparatus(
  box: THREE.Box3,
  aspect: number,
  fov = 40,
  viewDirection = new THREE.Vector3(0.3, 0.22, 1),
) {
  const target = box.getCenter(new THREE.Vector3());
  const direction = viewDirection.clone().normalize();
  const right = new THREE.Vector3(0, 1, 0).cross(direction).normalize();
  const up = direction.clone().cross(right).normalize();
  const tanV = Math.tan(THREE.MathUtils.degToRad(fov / 2));
  const tanH = tanV * Math.max(0.1, aspect);
  let distance = 0.5;
  for (const x of [box.min.x, box.max.x])
    for (const y of [box.min.y, box.max.y])
      for (const z of [box.min.z, box.max.z]) {
        const offset = new THREE.Vector3(x, y, z).sub(target);
        distance = Math.max(
          distance,
          offset.dot(direction) +
            Math.max(
              Math.abs(offset.dot(right)) / tanH,
              Math.abs(offset.dot(up)) / tanV,
            ),
        );
      }
  return {
    target,
    position: target.clone().addScaledVector(direction, distance * 1.12),
  };
}
