"use client";

import { useEffect, useMemo, useRef, type MutableRefObject } from "react";
import { useFrame, useLoader } from "@react-three/fiber";
import * as THREE from "three";
import type { HandState, SingleHandData } from "@/lib/handTracking";
import { keepHandAboveTable, workbenchHandPose, WORKBENCH_SURFACE_Y } from "@/lib/handWorkbench";
import { HAND_FINGERS, HAND_SURFACE_URL, HandSurfaceDeformer } from "@/lib/handSurface";

export interface IndexTipInfo {
  screenX: number;
  screenY: number;
  ndcX: number;
  ndcY: number;
  worldPos: THREE.Vector3;
  isPointing: boolean;
}

export interface Lab3DFullHandModelProps {
  handStateRef: MutableRefObject<HandState>;
  positionOffset?: [number, number, number];
  scaleFactor?: number;
  onIndexTipUpdate?: (info: IndexTipInfo | null) => void;
  workbench?: boolean;
  fallbackPose?: () => THREE.Vector3[] | null;
}

function nailGeometry() {
  const shape = new THREE.Shape();
  shape.moveTo(-.0038, -.004);
  shape.quadraticCurveTo(-.0045, .003, -.0028, .005);
  shape.quadraticCurveTo(0, .0063, .0028, .005);
  shape.quadraticCurveTo(.0045, .003, .0038, -.004);
  shape.quadraticCurveTo(0, -.0055, -.0038, -.004);
  return new THREE.ExtrudeGeometry(shape, { depth: .00035, bevelEnabled: true, bevelSegments: 2, steps: 1, bevelSize: .00045, bevelThickness: .00035, curveSegments: 8 });
}

function SingleHandMesh({ handStateRef, isLeft, onIndexTipUpdate, workbench, fallbackPose }: {
  handStateRef: MutableRefObject<HandState>;
  isLeft: boolean;
  onIndexTipUpdate?: (info: IndexTipInfo | null) => void;
  workbench: boolean;
  fallbackPose?: () => THREE.Vector3[] | null;
}) {
  const source = useLoader(THREE.BufferGeometryLoader, HAND_SURFACE_URL);
  const geometry = useMemo(() => {
    const result = source.clone();
    (result.getAttribute("position") as THREE.BufferAttribute).setUsage(THREE.DynamicDrawUsage);
    (result.getAttribute("normal") as THREE.BufferAttribute).setUsage(THREE.DynamicDrawUsage);
    return result;
  }, [source]);
  const nails = useMemo(nailGeometry, []);
  const groupRef = useRef<THREE.Group>(null);
  const nailRefs = useRef<(THREE.Mesh | null)[]>([]);
  const deformer = useMemo(() => new HandSurfaceDeformer(), []);
  const points = useRef(Array.from({ length: 21 }, () => new THREE.Vector3()));
  const initialised = useRef(false);
  const basis = useMemo(() => ({ axis: new THREE.Vector3(), side: new THREE.Vector3(), normal: new THREE.Vector3(), matrix: new THREE.Matrix4(), tip: new THREE.Vector3() }), []);

  useEffect(() => () => { geometry.dispose(); nails.dispose(); }, [geometry, nails]);

  useFrame((state, delta) => {
    const hs = handStateRef.current;
    const data: SingleHandData = isLeft ? hs.leftHand : hs.rightHand?.detected ? hs.rightHand : hs.detected && !hs.leftHand?.detected ? hs : hs.rightHand;
    const ownsCursor = !isLeft || !hs.rightHand?.detected;
    if (!groupRef.current) return;
    const rect = state.gl.domElement.getBoundingClientRect();
    const tracked = Boolean(data?.detected && data.landmarks.length === 21);
    const fallback = !tracked && !isLeft && !hs.leftHand?.detected ? fallbackPose?.() : null;
    if (!tracked && !fallback) {
      groupRef.current.visible = false;
      initialised.current = false;
      if (ownsCursor) onIndexTipUpdate?.(null);
      return;
    }

    let targets: THREE.Vector3[];
    if (fallback) {
      targets = fallback;
      if (ownsCursor) onIndexTipUpdate?.(null);
    } else if (workbench) {
      const pose = workbenchHandPose(data.landmarks, state.camera, rect, { width: window.innerWidth, height: window.innerHeight });
      if (!pose) { groupRef.current.visible = false; initialised.current = false; return; }
      targets = pose.points;
    } else {
      const wrist = data.landmarks[0];
      const span = Math.max(.04, Math.hypot(data.landmarks[9].x - wrist.x, data.landmarks[9].y - wrist.y));
      const scale = .095 / span;
      targets = data.landmarks.map(lm => new THREE.Vector3(
        -((wrist.x - .5) / .35) * 1.5 - (lm.x - wrist.x) * scale,
        ((.48 - wrist.y) / .32) * 1.05 - (lm.y - wrist.y) * scale,
        .15 + wrist.z * .45 + (lm.z - wrist.z) * scale,
      ));
    }
    const blend = initialised.current ? 1 - Math.exp(-22 * Math.max(0, delta)) : 1;
    targets.forEach((target, i) => points.current[i].lerp(target, blend));
    if (workbench) keepHandAboveTable(points.current);
    if (!deformer.updatePose(points.current)) { groupRef.current.visible = false; return; }
    deformer.deform(source, geometry);

    // Clamp the actual skin, including the wrist, not only the 21 tracked centres.
    let lift = 0;
    if (workbench) {
      const positions = geometry.getAttribute("position");
      let minimum = Infinity;
      for (let i = 0; i < positions.count; i++) minimum = Math.min(minimum, positions.getY(i));
      lift = Math.max(0, WORKBENCH_SURFACE_Y + .002 - minimum);
    }
    groupRef.current.position.y = lift;
    groupRef.current.visible = true;
    initialised.current = true;
    groupRef.current.updateWorldMatrix(true, false);

    // Nail plates follow the distal phalanx; no coloured joint markers or emissive tips.
    basis.normal.crossVectors(basis.side.subVectors(points.current[17], points.current[5]), basis.axis.subVectors(points.current[9], points.current[0])).normalize();
    HAND_FINGERS.forEach((ids, i) => {
      const nail = nailRefs.current[i];
      if (!nail) return;
      const end = points.current[ids[3]], start = points.current[ids[2]];
      basis.axis.subVectors(end, start).normalize();
      basis.side.crossVectors(basis.axis, basis.normal).normalize();
      const normal = basis.tip.crossVectors(basis.side, basis.axis).normalize();
      nail.position.copy(end).lerp(start, .36).addScaledVector(normal, i === 0 ? .0065 : i === 4 ? .0054 : .0065);
      basis.matrix.makeBasis(basis.side, basis.axis, normal);
      nail.quaternion.setFromRotationMatrix(basis.matrix);
      nail.scale.setScalar(i === 0 ? 1.12 : i === 4 ? .72 : 1);
    });

    if (!fallback && ownsCursor && onIndexTipUpdate) {
      const worldPos = groupRef.current.localToWorld(points.current[8].clone());
      const projected = worldPos.clone().project(state.camera);
      onIndexTipUpdate({ screenX: rect.left + (projected.x + 1) * .5 * rect.width, screenY: rect.top + (1 - projected.y) * .5 * rect.height, ndcX: projected.x, ndcY: projected.y, worldPos, isPointing: !!data.isIndexExtended });
    }
  });

  return <group ref={groupRef} visible={false} dispose={null}>
    <mesh geometry={geometry} frustumCulled={false} castShadow receiveShadow>
      <meshStandardMaterial color="#dcae94" roughness={.7} metalness={0} side={THREE.DoubleSide} />
    </mesh>
    {HAND_FINGERS.map((_, i) => <mesh key={i} ref={mesh => { nailRefs.current[i] = mesh; }} geometry={nails} frustumCulled={false}>
      <meshStandardMaterial color="#e9c9b5" roughness={.4} metalness={0} />
    </mesh>)}
  </group>;
}

export default function Lab3DFullHandModel({ handStateRef, positionOffset = [0, 0, 0], scaleFactor = 1, onIndexTipUpdate, workbench = false, fallbackPose }: Lab3DFullHandModelProps) {
  return <group position={positionOffset} scale={scaleFactor}>
    <SingleHandMesh handStateRef={handStateRef} isLeft={false} workbench={workbench} onIndexTipUpdate={onIndexTipUpdate} fallbackPose={fallbackPose} />
    <SingleHandMesh handStateRef={handStateRef} isLeft workbench={workbench} onIndexTipUpdate={onIndexTipUpdate} />
  </group>;
}
