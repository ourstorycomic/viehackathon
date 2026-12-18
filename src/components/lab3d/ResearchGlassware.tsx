"use client";
import React, { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import type { GlasswareType } from "./ChemistryRealisticModels";
import { Text as PrintedText } from "./LabLabel";

interface Props {
  type: GlasswareType;
  fillLevel?: number;
  liquidColor?: string;
  scale?: number | [number, number, number];
  renderGlass?: boolean;
  tiltAngle?: number;
  isSolid?: boolean;
  solidColor?: string;
  solidType?: string;
}
/** Lathed borosilicate vessels. The liquid is clipped by a horizontal world plane. */
export default function ResearchGlassware({
  type,
  fillLevel = 0.35,
  liquidColor = "#77b3c5",
  scale = 1,
  renderGlass = true,
  isSolid = false,
  solidColor = "#8a9690",
}: Props) {
  const root = useRef<THREE.Group>(null),
    plane = useMemo(() => new THREE.Plane(new THREE.Vector3(0, -1, 0), 0), []);
  const lastSurface = useRef("");
  const shape = useMemo(() => {
    const H =
      (type === "beaker"
        ? 0.24
        : type === "test-tube"
          ? 0.26
          : type === "reagent-bottle"
            ? 0.28
            : 0.26) / 1.22;
    const R = type === "beaker" ? 0.068 : type === "test-tube" ? 0.025 : 0.073;
    const profile: typeProfile =
      type === "reagent-bottle"
        ? [
            [R * 0.86, 0.004],
            [R * 0.96, 0.007],
            [R, 0.014],
            [R, H * 0.59],
            [R * 0.99, H * 0.64],
            [R * 0.94, H * 0.68],
            [R * 0.83, H * 0.72],
            [R * 0.65, H * 0.76],
            [R * 0.48, H * 0.8],
            [R * 0.4, H * 0.84],
            [R * 0.38, H * 0.88],
            [R * 0.38, H],
          ]
        : type === "erlenmeyer"
          ? [
              [R, 0.004],
              [R, H * 0.12],
              [R * 0.27, H * 0.8],
              [R * 0.27, H],
            ]
          : type === "round-flask"
            ? [
                [R * 0.35, 0.005],
                [R * 0.9, H * 0.18],
                [R, H * 0.4],
                [R * 0.7, H * 0.65],
                [R * 0.28, H * 0.8],
                [R * 0.28, H],
              ]
            : [
                [R * 0.92, 0.004],
                [R, 0.015],
                [R, H],
              ];
    const outer = profile.map(([r, y]) => new THREE.Vector2(r, y));
    const inner = profile.map(
      ([r, y]) =>
        new THREE.Vector2(Math.max(0.004, r - 0.0018), Math.max(0.003, y)),
    );
    const wall = new THREE.LatheGeometry(
      [...outer, ...inner.slice().reverse(), outer[0]],
      128,
    );
    // A real beaker lip has a formed pouring spout, rather than a perfect cylinder.
    const rimPoints: THREE.Vector3[] = [];
    const rimRadius = inner[inner.length - 1].x + 0.001;
    const spout = (a: number) =>
      type === "beaker"
        ? Math.exp(
            -Math.pow(
              Math.atan2(Math.sin(a + 0.65), Math.cos(a + 0.65)) / 0.19,
              2,
            ),
          )
        : 0;
    for (let i = 0; i <= 128; i++) {
      const a = (i / 128) * Math.PI * 2,
        s = spout(a);
      rimPoints.push(
        new THREE.Vector3(
          Math.sin(a) * (rimRadius + s * 0.01),
          H + s * 0.002,
          Math.cos(a) * (rimRadius + s * 0.01),
        ),
      );
    }
    const rim = new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3(rimPoints),
      128,
      0.0016,
      8,
      true,
    );
    if (type === "beaker") {
      const attr = wall.getAttribute("position");
      for (let i = 0; i < attr.count; i++) {
        const y = attr.getY(i),
          x = attr.getX(i),
          z = attr.getZ(i);
        if (y < H * 0.92) continue;
        const f = (y / H - 0.92) / 0.08,
          a = Math.atan2(x, z),
          s = spout(a),
          r = Math.hypot(x, z);
        attr.setXYZ(
          i,
          x * (1 + (f * s * 0.01) / r),
          y + f * s * 0.002,
          z * (1 + (f * s * 0.01) / r),
        );
      }
      wall.computeVertexNormals();
    }
    const fluid = new THREE.LatheGeometry(
      [new THREE.Vector2(0, 0.005), ...inner, new THREE.Vector2(0, H)],
      96,
    );
    const layers = Array.from({ length: 60 }, (_, i) => {
      const y = 0.005 + ((H - 0.005) * (i + 0.5)) / 60;
      let r = inner[inner.length - 1].x;
      for (let j = 1; j < inner.length; j++)
        if (y <= inner[j].y) {
          const a = inner[j - 1],
            b = inner[j];
          r = THREE.MathUtils.lerp(
            a.x,
            b.x,
            (y - a.y) / Math.max(0.00001, b.y - a.y),
          );
          break;
        }
      return { y, r };
    });
    return { wall, fluid, rim, inner, H, R, layers };
  }, [type]);
  type typeProfile = [number, number][];
  const cap = useMemo(() => {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute(
      "position",
      new THREE.BufferAttribute(new Float32Array(72 * 18 * 3), 3),
    );
    return geometry;
  }, []);
  const initialLiquidAppearance = useRef({ color: liquidColor === "transparent" ? "#e6f3f4" : liquidColor, opacity: liquidColor === "#e0f2fe" ? 0.16 : 0.56 });
  const liquid = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: initialLiquidAppearance.current.color,
        roughness: 0.055,
        metalness: 0,
        transparent: true,
        opacity: initialLiquidAppearance.current.opacity,
        clearcoat: 1,
        clearcoatRoughness: 0.04,
        ior: 1.333,
        depthWrite: false,
        clippingPlanes: [plane],
        clipShadows: true,
        side: THREE.DoubleSide,
      }),
    [plane],
  );
  const glass = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: "#ffffff",
        roughness: 0.035,
        metalness: 0,
        ior: 1.47,
        transmission: 0.97,
        thickness: 0.003,
        transparent: true,
        opacity: 0.65,
        clearcoat: 1,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    [],
  );
  const work = useMemo(
    () => ({
      q: new THREE.Quaternion(),
      normal: new THREE.Vector3(),
      position: new THREE.Vector3(),
      scale: new THREE.Vector3(),
    }),
    [],
  );
  useEffect(
    () => () => {
      shape.wall.dispose();
      shape.fluid.dispose();
      shape.rim.dispose();
    },
    [shape],
  );
  useEffect(
    () => () => {
      cap.dispose();
      glass.dispose();
    },
    [cap, glass],
  );
  useEffect(() => () => liquid.dispose(), [liquid]);
  const targetLiquidColor = useMemo(() => new THREE.Color(liquidColor === "transparent" ? "#e6f3f4" : liquidColor), [liquidColor]);
  const capMaterial = useRef<THREE.MeshPhysicalMaterial>(null);
  useFrame((_, delta) => {
    liquid.color.lerp(targetLiquidColor, 1 - Math.exp(-Math.min(delta, .1) * 1.6));
    if (capMaterial.current) capMaterial.current.color.copy(liquid.color);
    if (
      !root.current ||
      fillLevel <= 0.001 ||
      (isSolid && type === "reagent-bottle")
    )
      return;
    root.current.updateWorldMatrix(true, false);
    root.current.matrixWorld.decompose(work.position, work.q, work.scale);
    work.normal.set(0, 1, 0).applyQuaternion(work.q.invert());
    const signature = [
      fillLevel,
      work.position.y,
      work.scale.y,
      work.normal.x,
      work.normal.y,
      work.normal.z,
    ]
      .map((v) => v.toFixed(5))
      .join(",");
    if (signature === lastSurface.current) return;
    lastSurface.current = signature;
    const n = work.normal,
      nr = Math.hypot(n.x, n.z),
      layers = shape.layers,
      total = layers.reduce((sum, l) => sum + l.r * l.r * Math.PI, 0);
    let low = Infinity,
      high = -Infinity;
    for (const l of layers) {
      low = Math.min(low, n.y * l.y - nr * l.r);
      high = Math.max(high, n.y * l.y + nr * l.r);
    }
    const fill = THREE.MathUtils.clamp(fillLevel, 0, 0.97);
    for (let k = 0; k < 17; k++) {
      const h = (low + high) / 2;
      let volume = 0;
      for (const l of layers) {
        const cut = (h - n.y * l.y) / Math.max(1e-9, nr * l.r),
          area =
            cut >= 1
              ? Math.PI
              : cut <= -1
                ? 0
                : Math.acos(-cut) + cut * Math.sqrt(1 - cut * cut);
        volume += l.r * l.r * area;
      }
      if (volume < total * fill) low = h;
      else high = h;
    }
    const h = (low + high) / 2;
    plane.constant = work.position.y + h * work.scale.y;
    const intersections: THREE.Vector3[] = [];
    for (let i = 0; i < 72; i++) {
      const a = (i / 72) * Math.PI * 2;
      for (let j = 1; j < shape.inner.length; j++) {
        const lo = shape.inner[j - 1],
          hi = shape.inner[j],
          A = new THREE.Vector3(lo.x * Math.cos(a), lo.y, lo.x * Math.sin(a)),
          B = new THREE.Vector3(hi.x * Math.cos(a), hi.y, hi.x * Math.sin(a)),
          dA = n.dot(A) - h,
          dB = n.dot(B) - h;
        if (dA * dB <= 0 && Math.abs(dA - dB) > 1e-10)
          intersections.push(A.lerp(B, dA / (dA - dB)));
      }
    }
    if (intersections.length >= 3) {
      const center = intersections
          .reduce((a, b) => a.add(b), new THREE.Vector3())
          .divideScalar(intersections.length),
        u = new THREE.Vector3(0, 0, 1).cross(n).normalize();
      if (u.lengthSq() < 0.01) u.set(1, 0, 0);
      const v = new THREE.Vector3().crossVectors(n, u);
      intersections.sort(
        (a, b) =>
          Math.atan2(
            a.clone().sub(center).dot(v),
            a.clone().sub(center).dot(u),
          ) -
          Math.atan2(
            b.clone().sub(center).dot(v),
            b.clone().sub(center).dot(u),
          ),
      );
      const attr = cap.getAttribute("position") as THREE.BufferAttribute;
      let index = 0;
      for (let j = 0; j < intersections.length; j++) {
        for (const point of [
          center,
          intersections[j],
          intersections[(j + 1) % intersections.length],
        ])
          attr.setXYZ(index++, point.x, point.y, point.z);
      }
      cap.setDrawRange(0, index);
      attr.needsUpdate = true;
      cap.computeVertexNormals();
    } else cap.setDrawRange(0, 0);
  });
  return (
    <group ref={root} scale={scale}>
      {renderGlass && (
        <mesh geometry={shape.wall} material={glass} receiveShadow />
      )}
      {fillLevel > 0.001 &&
        liquidColor !== "transparent" &&
        (!isSolid || type !== "reagent-bottle") && (
          <>
            <mesh geometry={shape.fluid} material={liquid} castShadow />
            <mesh geometry={cap}>
              <meshPhysicalMaterial
                ref={capMaterial}
                color={liquidColor === "transparent" ? "#e6f3f4" : liquidColor}
                roughness={0.035}
                clearcoat={1}
                clearcoatRoughness={0.03}
                transparent
                opacity={liquidColor === "#e0f2fe" ? 0.15 : 0.48}
                depthWrite={false}
                side={THREE.DoubleSide}
              />
            </mesh>
          </>
        )}
      {renderGlass && <mesh geometry={shape.rim} material={glass} />}
      {renderGlass && (
        <mesh position={[0, 0.0035, 0]}>
          <cylinderGeometry
            args={[shape.R * 0.96, shape.R * 0.88, 0.007, 96]}
          />
          <primitive object={glass} attach="material" />
        </mesh>
      )}
      {type === "reagent-bottle" &&
        renderGlass &&
        [0.94, 0.965, 0.99].map((f) => (
          <mesh
            key={f}
            position={[0, shape.H * f, 0]}
            rotation={[Math.PI / 2, 0, 0]}
          >
            <torusGeometry args={[shape.R * 0.39, 0.0015, 10, 64]} />
            <primitive object={glass} attach="material" />
          </mesh>
        ))}
      {isSolid &&
        fillLevel > 0.001 &&
        Array.from({ length: 7 }, (_, i) => (
          <mesh
            key={i}
            position={[
              Math.sin(i * 2.4) * shape.R * 0.45,
              0.014 + (i % 2) * 0.008,
              Math.cos(i * 2.4) * shape.R * 0.45,
            ]}
            rotation={[i * 0.4, i * 0.8, i]}
            castShadow
          >
            <dodecahedronGeometry args={[0.011 + (i % 3) * 0.003, 0]} />
            <meshStandardMaterial
              color={solidColor}
              metalness={0.72}
              roughness={0.38}
            />
          </mesh>
        ))}
      {type === "beaker" &&
        [0.2, 0.4, 0.6, 0.8].map((f, i) => (
          <group
            key={f}
            position={[-shape.R * 0.84, shape.H * f, shape.R * 0.55]}
            rotation={[0, -0.99, 0]}
          >
            <mesh>
              <planeGeometry args={[0.017, 0.0012]} />
              <meshBasicMaterial color="#52675c" />
            </mesh>
            {i % 2 === 1 && (
              <mesh position={[0.016, 0, 0]}>
                <planeGeometry args={[0.006, 0.0012]} />
                <meshBasicMaterial color="#697a70" />
              </mesh>
            )}
            <PrintedText
              position={[0.021, 0, 0.0004]}
              fontSize={0.009}
              color="#52675c"
            >
              {Math.round(f * 100)}
            </PrintedText>
          </group>
        ))}
      {type === "beaker" && (
        <PrintedText
          position={[-shape.R * 0.84, shape.H * 0.92, shape.R * 0.55]}
          rotation={[0, -0.99, 0]}
          fontSize={0.008}
          color="#52675c"
        >
          %
        </PrintedText>
      )}
    </group>
  );
}
