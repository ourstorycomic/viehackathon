import * as THREE from "three";
const installedSelections = new WeakMap<
  THREE.Material,
  {
    original: THREE.Material["onBeforeCompile"];
    selection: SurfaceSelection;
    cacheKey: string;
  }
>();

export function createSurfaceSelection() {
  return {
    selectionEnabled: { value: 0 },
    selectionCount: { value: 0 },
    selectionPoints: {
      value: Array.from({ length: 8 }, () => new THREE.Vector3()),
    },
    selectionRadius: { value: 0.25 },
    selectionColor: { value: new THREE.Color("#52d999") },
    selectionRootInverse: { value: new THREE.Matrix4() },
  };
}
export type SurfaceSelection = ReturnType<typeof createSurfaceSelection>;
export function nearestSurfaceHotspot<
  T extends {
    position: [number, number, number];
    snappedPos?: [number, number, number];
  },
>(
  worldPoint: THREE.Vector3,
  pivot: THREE.Object3D,
  hotspots: readonly T[],
  maxDistance = 1.5,
): T | null {
  pivot.updateWorldMatrix(true, false);
  const localPoint = pivot.worldToLocal(worldPoint.clone());
  let nearest: T | null = null;
  let distance = maxDistance;
  for (const hotspot of hotspots) {
    const current = localPoint.distanceTo(
      new THREE.Vector3(...(hotspot.snappedPos || hotspot.position)),
    );
    if (current < distance) {
      distance = current;
      nearest = hotspot;
    }
  }
  return nearest;
}
export function updateSurfaceSelection(
  selection: SurfaceSelection,
  points: readonly [number, number, number][],
  radius: number,
  color: string,
  enabled = true,
) {
  selection.selectionEnabled.value = enabled && points.length ? 1 : 0;
  selection.selectionCount.value = Math.min(points.length, 8);
  selection.selectionRadius.value = radius;
  selection.selectionColor.value.set(color);
  points
    .slice(0, 8)
    .forEach((point, index) =>
      selection.selectionPoints.value[index].fromArray(point),
    );
}
export function installSurfaceSelection(
  material: THREE.Material,
  selection: SurfaceSelection,
) {
  const installed = installedSelections.get(material);
  if (installed?.selection === selection) return;
  const original = installed?.original || material.onBeforeCompile;
  const cacheKey = installed?.cacheKey || material.customProgramCacheKey();
  installedSelections.set(material, { original, selection, cacheKey });
  material.onBeforeCompile = (shader, renderer) => {
    original.call(material, shader, renderer);
    Object.assign(shader.uniforms, selection);
    shader.vertexShader =
      `varying vec3 vSelectionPosition; uniform mat4 selectionRootInverse;\n${shader.vertexShader}`.replace(
        "#include <project_vertex>",
        "#include <project_vertex>\nvSelectionPosition = (selectionRootInverse * modelMatrix * vec4(transformed, 1.0)).xyz;",
      );
    shader.fragmentShader =
      `varying vec3 vSelectionPosition; uniform float selectionEnabled; uniform int selectionCount; uniform vec3 selectionPoints[8]; uniform float selectionRadius; uniform vec3 selectionColor;\n${shader.fragmentShader}`.replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>
      if (selectionEnabled > .5) {
        float selectionDistance = 100000.0;
        for (int i = 0; i < 8; i++) { if (i < selectionCount) selectionDistance = min(selectionDistance, distance(vSelectionPosition, selectionPoints[i])); }
        float selectionAmount = 1.0 - smoothstep(selectionRadius * .6, selectionRadius, selectionDistance);
        diffuseColor.rgb = mix(diffuseColor.rgb, selectionColor, selectionAmount * .45);
        totalEmissiveRadiance += selectionColor * selectionAmount * .65;
      }
    `,
      );
  };
  material.customProgramCacheKey = () =>
    `${cacheKey}:simlab-selected-surface-v1`;
  material.needsUpdate = true;
}
