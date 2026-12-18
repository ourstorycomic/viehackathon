"use client";
import StudioEnvironment from "./StudioEnvironment";

import React, { useMemo, useRef, type MutableRefObject } from "react";
import { useFrame } from "@react-three/fiber";
import { Line, RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import {
  evaluatePhysics,
  type Parameters,
  type PhysicsId,
  type SimulationState,
} from "@/lib/physicsStudio";

const metal = { color: "#aeb7ba", metalness: 0.85, roughness: 0.27 };
const brass = { color: "#b49a5c", metalness: 0.78, roughness: 0.23 };
const enamel = { color: "#edf0ea", metalness: 0.12, roughness: 0.42 };
type Vec = [number, number, number];
function Block({
  at,
  size,
  color = "#e7ebe5",
  metallic = false,
}: {
  at: Vec;
  size: Vec;
  color?: string;
  metallic?: boolean;
}) {
  return (
    <RoundedBox
      position={at}
      args={size}
      radius={Math.min(...size) * 0.14}
      smoothness={3}
      castShadow
      receiveShadow
    >
      <meshStandardMaterial
        color={color}
        metalness={metallic ? 0.7 : 0.08}
        roughness={metallic ? 0.28 : 0.5}
      />
    </RoundedBox>
  );
}
function Rod({
  from,
  to,
  radius = 0.018,
  color = "#aeb7ba",
}: {
  from: Vec;
  to: Vec;
  radius?: number;
  color?: string;
}) {
  const { mid, length, q } = useMemo(() => {
    const a = new THREE.Vector3(...from),
      b = new THREE.Vector3(...to),
      d = b.clone().sub(a);
    return {
      mid: a.add(b).multiplyScalar(0.5),
      length: d.length(),
      q: new THREE.Quaternion().setFromUnitVectors(
        new THREE.Vector3(0, 1, 0),
        d.normalize(),
      ),
    };
  }, [from, to]);
  return (
    <mesh position={mid} quaternion={q} castShadow>
      <cylinderGeometry args={[radius, radius, length, 24]} />
      <meshStandardMaterial {...metal} color={color} />
    </mesh>
  );
}
function Label({
  at,
  text,
  width = 0.65,
  height = 0.21,
  dark = false,
}: {
  at: Vec;
  text: string;
  width?: number;
  height?: number;
  dark?: boolean;
}) {
  const texture = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 128;
    const x = c.getContext("2d")!;
    x.fillStyle = dark ? "#263a35" : "#f4f5ed";
    x.fillRect(0, 0, 512, 128);
    x.fillStyle = dark ? "#e8efe4" : "#28483c";
    x.font = "500 52px Arial";
    x.textAlign = "center";
    x.textBaseline = "middle";
    x.fillText(text, 256, 66, 490);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, [text, dark]);
  React.useEffect(() => () => texture.dispose(), [texture]);
  return (
    <mesh position={at}>
      <planeGeometry args={[width, height]} />
      <meshBasicMaterial map={texture} toneMapped={false} />
    </mesh>
  );
}
function Ruler({
  length = 4,
  at = [0, 0.06, 0.45],
}: {
  length?: number;
  at?: Vec;
}) {
  return (
    <group position={at}>
      <Block at={[0, 0, 0]} size={[length, 0.025, 0.13]} color="#d9d4b5" />
      {Array.from({ length: 41 }, (_, i) => (
        <mesh
          key={i}
          position={[(i / 40 - 0.5) * length, 0.015, i % 5 === 0 ? 0 : -0.025]}
          rotation={[-Math.PI / 2, 0, 0]}
        >
          <planeGeometry args={[0.006, i % 5 === 0 ? 0.1 : 0.05]} />
          <meshBasicMaterial color="#626d5a" />
        </mesh>
      ))}
    </group>
  );
}
export function StudioLighting() {
  return (
    <>
      <color attach="background" args={["#eef1eb"]} />
      <ambientLight intensity={0.6} />
      <directionalLight
        position={[3, 6, 4]}
        intensity={2.2}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0001}
      />
      <StudioEnvironment />
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -0.12, 0]}
        receiveShadow
      >
        <planeGeometry args={[200, 200]} />
        <meshStandardMaterial color="#eef1eb" roughness={0.9} />
      </mesh>
    </>
  );
}

function Stand({ height = 2.4 }: { height?: number }) {
  return (
    <>
      <Block at={[-0.9, 0.06, 0]} size={[0.75, 0.12, 0.65]} color="#56665e" />
      <Rod from={[-0.9, 0.1, 0]} to={[-0.9, height, 0]} radius={0.028} />
      <Rod from={[-0.9, height, 0]} to={[0.15, height, 0]} radius={0.025} />
      <mesh position={[-0.9, height - 0.08, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.065, 0.065, 0.08, 24]} />
        <meshStandardMaterial {...brass} />
      </mesh>
    </>
  );
}

function Pendulum({
  p,
  state,
}: {
  p: Parameters;
  state: MutableRefObject<SimulationState>;
}) {
  const pivot = useRef<THREE.Group>(null);
  const height = 2.45,
    L = p.length;
  useFrame(() => {
    if (pivot.current) pivot.current.rotation.z = state.current.angle;
  });
  return (
    <group>
      <Stand height={height} />
      <group position={[0.12, height, 0]} ref={pivot}>
        <Rod from={[0, 0, 0]} to={[0, -L, 0]} radius={0.006} color="#4c5551" />
        <mesh position={[0, -L, 0]} castShadow>
          <sphereGeometry args={[0.095 + Math.cbrt(p.mass) * 0.045, 48, 32]} />
          <meshStandardMaterial {...brass} />
        </mesh>
      </group>
      <Ruler length={2.3} at={[0.15, 0.015, 0.52]} />
      <Label
        at={[-0.9, 0.14, 0.334]}
        text="RETORT STAND"
        width={0.58}
        height={0.08}
      />
    </group>
  );
}
function Spring({
  p,
  state,
}: {
  p: Parameters;
  state: MutableRefObject<SimulationState>;
}) {
  const mass = useRef<THREE.Group>(null),
    coil = useRef<THREE.Mesh>(null);
  const geometry = useMemo(() => {
    const pts = Array.from({ length: 321 }, (_, i) => {
      const t = i / 320;
      return new THREE.Vector3(
        t,
        Math.sin(t * 24 * Math.PI) * 0.075,
        Math.cos(t * 24 * Math.PI) * 0.075,
      );
    });
    return new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3(pts),
      320,
      0.011,
      8,
      false,
    );
  }, []);
  React.useEffect(() => () => geometry.dispose(), [geometry]);
  useFrame(() => {
    const x = evaluatePhysics("spring", p, state.current).pose.x;
    const center = 0.15 + x * 3;
    if (mass.current) mass.current.position.x = center;
    if (coil.current) coil.current.scale.x = center + 1.5;
  });
  return (
    <>
      <Block at={[0, 0.12, 0]} size={[3.5, 0.18, 0.8]} color="#d9dfd6" />
      <Block
        at={[-1.55, 0.43, 0]}
        size={[0.13, 0.65, 0.7]}
        color="#67796b"
        metallic
      />
      <mesh ref={coil} geometry={geometry} position={[-1.5, 0.44, 0]}>
        <meshStandardMaterial {...metal} />
      </mesh>
      <group ref={mass} position={[0.15, 0, 0]}>
        <Block
          at={[0.28, 0.44, 0]}
          size={[0.55, 0.4, 0.5]}
          color="#7f9981"
          metallic
        />
        <Label
          at={[0.28, 0.46, 0.255]}
          text={`${p.mass.toFixed(1)} kg`}
          width={0.4}
          height={0.14}
        />
        {[-0.1, 0.4].map((x) => (
          <mesh
            key={x}
            position={[x + 0.15, 0.24, 0]}
            rotation={[Math.PI / 2, 0, 0]}
          >
            <cylinderGeometry args={[0.07, 0.07, 0.58, 24]} />
            <meshStandardMaterial color="#3e4f45" roughness={0.65} />
          </mesh>
        ))}
      </group>
      <Ruler length={3.5} at={[0, 0.23, 0.48]} />
    </>
  );
}
function Projectile({
  p,
  state,
}: {
  p: Parameters;
  state: MutableRefObject<SimulationState>;
}) {
  const ball = useRef<THREE.Mesh>(null);
  const a = (p.angle * Math.PI) / 180,
    range = (p.speed ** 2 * Math.sin(2 * a)) / p.gravity,
    scale = 3.8 / Math.max(range, 2),
    flight = (2 * p.speed * Math.sin(a)) / p.gravity;
  const points = useMemo(
    () =>
      Array.from({ length: 81 }, (_, i) => {
        const t = (i / 80) * flight;
        return [
          -1.9 + p.speed * Math.cos(a) * t * scale,
          0.14 +
            Math.max(0, p.speed * Math.sin(a) * t - 0.5 * p.gravity * t * t) *
              scale,
          0,
        ] as Vec;
      }),
    [p.speed, a, p.gravity, flight, scale],
  );
  useFrame(() => {
    const pose = evaluatePhysics("projectile", p, state.current).pose;
    ball.current?.position.set(-1.9 + pose.x * scale, 0.14 + pose.y * scale, 0);
  });
  return (
    <>
      <Block at={[0, 0.035, 0]} size={[4.6, 0.07, 1.1]} color="#d5dccf" />
      <group position={[-1.9, 0.13, 0]} rotation={[0, 0, a]}>
        <mesh
          rotation={[0, 0, Math.PI / 2]}
          position={[-0.15, 0, 0]}
          castShadow
        >
          <cylinderGeometry args={[0.085, 0.085, 0.48, 32]} />
          <meshStandardMaterial {...metal} />
        </mesh>
      </group>
      <Line
        points={points}
        color="#92a48b"
        lineWidth={1}
        dashed
        dashSize={0.035}
        gapSize={0.025}
      />
      <mesh ref={ball} position={points[0]} castShadow>
        <sphereGeometry args={[0.09, 32, 24]} />
        <meshStandardMaterial {...brass} />
      </mesh>
      <Ruler length={4.3} at={[0, 0.085, 0.58]} />
    </>
  );
}
function Incline({
  p,
  state,
}: {
  p: Parameters;
  state: MutableRefObject<SimulationState>;
}) {
  const block = useRef<THREE.Group>(null),
    angle = (p.angle * Math.PI) / 180,
    L = 3;
  useFrame(() => {
    const d = evaluatePhysics("incline", p, state.current).pose.distance;
    if (block.current) block.current.position.x = -1.3 + d * (2.6 / 3);
  });
  return (
    <>
      <Block at={[0, 0.04, 0]} size={[3.7, 0.08, 1.15]} color="#d7ddd2" />
      <group
        position={[0, 0.18 + (L * Math.sin(angle)) / 2, 0]}
        rotation={[0, 0, -angle]}
      >
        <Block at={[0, 0, 0]} size={[L, 0.1, 0.75]} color="#c0b494" />
        <Ruler length={L} at={[0, 0.065, 0.43]} />
        <group ref={block} position={[-1.3, 0, 0]}>
          <Block at={[0, 0.22, 0]} size={[0.38, 0.34, 0.43]} color="#b0a078" />
          <Label
            at={[0, 0.22, 0.219]}
            text={`${p.mass.toFixed(1)} kg`}
            width={0.32}
            height={0.13}
          />
        </group>
      </group>
      <Rod
        from={[-1.25, 0.1, -0.2]}
        to={[
          -1.25,
          0.18 + 2.75 * Math.sin(angle) - 0.05 * Math.cos(angle),
          -0.2,
        ]}
        radius={0.035}
      />
    </>
  );
}
function Collision({
  p,
  state,
}: {
  p: Parameters;
  state: MutableRefObject<SimulationState>;
}) {
  const cart1 = useRef<THREE.Group>(null),
    cart2 = useRef<THREE.Group>(null);
  useFrame(() => {
    const pose = evaluatePhysics("collision", p, state.current).pose;
    if (cart1.current) cart1.current.position.x = pose.x1;
    if (cart2.current) cart2.current.position.x = pose.x2;
  });
  return (
    <>
      <Block
        at={[0, 0.12, 0]}
        size={[6, 0.18, 0.62]}
        color="#9da9a0"
        metallic
      />
      {[-0.2, 0.2].map((z) => (
        <Rod key={z} from={[-3, 0.24, z]} to={[3, 0.24, z]} radius={0.025} />
      ))}
      <Ruler length={5.8} at={[0, 0.24, 0.43]} />
      {[cart1, cart2].map((ref, i) => (
        <group key={i} ref={ref} position={[i === 0 ? -1.7 : 0.3, 0, 0]}>
          <Block
            at={[0, 0.41, 0]}
            size={[0.6, 0.28, 0.5]}
            color={i ? "#ac9773" : "#668777"}
            metallic
          />
          <Block
            at={[0, 0.6, 0]}
            size={[0.4, 0.1, 0.35]}
            color="#b8c1b8"
            metallic
          />
          <Label
            at={[0, 0.42, 0.255]}
            text={`${(i ? p.mass2 : p.mass1).toFixed(1)} kg`}
            width={0.45}
            height={0.14}
          />
          {[-0.2, 0.2].map((x) => (
            <mesh
              key={x}
              position={[x, 0.27, 0]}
              rotation={[Math.PI / 2, 0, 0]}
            >
              <cylinderGeometry args={[0.055, 0.055, 0.57, 24]} />
              <meshStandardMaterial color="#34463c" />
            </mesh>
          ))}
        </group>
      ))}
    </>
  );
}
function Terminal({ at, color = "#ae392e" }: { at: Vec; color?: string }) {
  return (
    <group position={at}>
      <mesh>
        <cylinderGeometry args={[0.05, 0.065, 0.07, 24]} />
        <meshStandardMaterial color={color} roughness={0.4} />
      </mesh>
      <mesh position={[0, 0.055, 0]}>
        <cylinderGeometry args={[0.022, 0.025, 0.06, 20]} />
        <meshStandardMaterial {...metal} />
      </mesh>
    </group>
  );
}
function Circuit({ p }: { p: Parameters }) {
  const measured = evaluatePhysics("circuit", p, {
    time: 0,
    angle: 0,
    angularVelocity: 0,
  });
  const wires: Vec[][] = p.parallel
    ? [
        [
          [-1.35, 0.35, 0.2],
          [-0.8, 0.25, 0.2],
          [-0.8, 0.25, 0.65],
          [-0.4, 0.25, 0.65],
        ],
        [
          [-0.8, 0.25, 0.2],
          [-0.8, 0.25, -0.65],
          [-0.4, 0.25, -0.65],
        ],
        [
          [0.4, 0.25, 0.65],
          [0.8, 0.25, 0.65],
          [0.8, 0.25, -0.65],
          [0.4, 0.25, -0.65],
        ],
        [
          [0.8, 0.25, 0],
          [1.25, 0.39, 0.22],
        ],
        [
          [-1.35, 0.35, -0.2],
          [-1.35, 0.25, -0.95],
          [1.25, 0.25, -0.95],
          [1.25, 0.39, -0.22],
        ],
      ]
    : [
        [
          [-1.35, 0.35, 0.2],
          [-1.35, 0.25, 0.65],
          [-0.8, 0.25, 0.65],
        ],
        [
          [0.8, 0.25, 0.65],
          [1.25, 0.25, 0.65],
          [1.25, 0.39, 0.22],
        ],
        [
          [-1.35, 0.35, -0.2],
          [-1.35, 0.25, -0.65],
          [-0.25, 0.25, -0.65],
        ],
        [
          [0.65, 0.25, -0.65],
          [1.25, 0.25, -0.65],
          [1.25, 0.39, -0.22],
        ],
      ];
  return (
    <>
      <Block at={[0, 0.05, 0]} size={[3.8, 0.1, 2.3]} color="#e4dfc8" />
      <Block at={[-1.35, 0.32, 0]} size={[0.75, 0.5, 0.75]} color="#5c6c62" />
      <Label
        at={[-1.35, 0.33, 0.383]}
        text={`${p.voltage.toFixed(1)} V`}
        width={0.55}
        dark
      />
      {[0.2, -0.2].map((z, i) => (
        <Terminal
          key={z}
          at={[-1.35, 0.6, z]}
          color={i ? "#303c35" : "#a34132"}
        />
      ))}
      {[-0.4, 0.4].map((x, i) => (
        <group
          key={i}
          position={[
            p.parallel ? 0 : x,
            0.25,
            p.parallel ? (i ? -0.65 : 0.65) : 0.65,
          ]}
        >
          <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.09, 0.09, 0.36, 32]} />
            <meshStandardMaterial color="#b89d6e" roughness={0.55} />
          </mesh>
          {[-0.1, 0, 0.1].map((v, j) => (
            <mesh key={j} position={[v, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
              <torusGeometry args={[0.092, 0.014, 8, 32]} />
              <meshStandardMaterial
                color={["#86543d", "#343c32", "#a48e4e"][j]}
              />
            </mesh>
          ))}
          <Rod from={[-0.4, 0, 0]} to={[-0.18, 0, 0]} radius={0.014} />
          <Rod from={[0.18, 0, 0]} to={[0.4, 0, 0]} radius={0.014} />
          <Label
            at={[0, 0.2, 0.04]}
            text={`R${i + 1}: ${i ? p.resistance2 : p.resistance1} Ω`}
            width={0.65}
            height={0.13}
          />
        </group>
      ))}
      {wires.map((pts, i) => (
        <Line
          key={i}
          points={pts}
          color={i % 2 ? "#354e44" : "#a9513e"}
          lineWidth={3}
        />
      ))}
      <Block at={[1.25, 0.24, 0]} size={[0.55, 0.22, 0.6]} color="#637468" />
      {[-0.22, 0.22].map((z) => (
        <Terminal key={z} at={[1.25, 0.36, z]} color="#6a7767" />
      ))}
      <Rod
        from={[1.25, 0.42, -0.22]}
        to={[1.25, p.closed ? 0.42 : 0.72, p.closed ? 0.22 : -0.04]}
        radius={0.025}
        color="#a58a4b"
      />
      {!p.parallel && (
        <>
          <Block
            at={[0.2, 0.27, -0.65]}
            size={[0.8, 0.32, 0.4]}
            color="#536959"
          />
          <Label
            at={[0.2, 0.3, -0.443]}
            text={`${measured.readings[1].value.toFixed(3)} A`}
            width={0.66}
            height={0.17}
            dark
          />
        </>
      )}
    </>
  );
}
function ArrowObject({
  at,
  height,
  color = "#b68b50",
  virtual = false,
}: {
  at: Vec;
  height: number;
  color?: string;
  virtual?: boolean;
}) {
  return (
    <group position={at}>
      <Rod from={[0, 0, 0]} to={[0, height, 0]} radius={0.02} color={color} />
      <mesh
        position={[0, height, 0]}
        rotation={[0, 0, height < 0 ? Math.PI : 0]}
      >
        <coneGeometry args={[0.06, 0.13, 24]} />
        <meshStandardMaterial
          color={color}
          transparent
          opacity={virtual ? 0.45 : 1}
        />
      </mesh>
    </group>
  );
}
function Optics({ p }: { p: Parameters }) {
  const image = evaluatePhysics("optics", p, {
      time: 0,
      angle: 0,
      angularVelocity: 0,
    }).pose,
    scale = 0.048,
    d = p.distance * scale,
    f = p.focal * scale,
    h = 0.4,
    within =
      Number.isFinite(image.image) &&
      Math.abs(image.image * scale) < 3 &&
      Math.abs((image.height / 5) * 0.4) < 1.1,
    ix = image.image * scale;
  const end1 =
    within && ix > 0 ? ix : Math.min(2.8, (f * (0.65 + h - 0.16)) / h);
  const end2 = within && ix > 0 ? ix : Math.min(2.8, (d * (0.65 - 0.16)) / h);
  const ray1: Vec[] = [
      [-d, 0.65 + h, 0],
      [0, 0.65 + h, 0],
      [end1, 0.65 + h - (end1 * h) / f, 0],
    ],
    ray2: Vec[] = [
      [-d, 0.65 + h, 0],
      [0, 0.65, 0],
      [end2, 0.65 - (end2 * h) / d, 0],
    ];
  return (
    <>
      <Block
        at={[0, 0.06, 0]}
        size={[6.3, 0.12, 0.75]}
        color="#a3afa6"
        metallic
      />
      <Ruler length={6} at={[0, 0.14, 0.48]} />
      <Rod from={[0, 0.15, 0]} to={[0, 0.65, 0]} radius={0.025} />
      <mesh position={[0, 0.65, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.63, 0.63, 0.065, 64]} />
        <meshPhysicalMaterial
          color="#c2d9d6"
          transmission={0.8}
          roughness={0.08}
          thickness={0.1}
          ior={1.5}
          transparent
          opacity={0.55}
        />
      </mesh>
      <mesh position={[0, 0.65, 0]} rotation={[0, Math.PI / 2, 0]}>
        <torusGeometry args={[0.65, 0.025, 12, 64]} />
        <meshStandardMaterial {...metal} />
      </mesh>
      <ArrowObject at={[-d, 0.65, 0]} height={h} />
      <Line points={ray1} color="#b58e4e" lineWidth={1.5} />
      <Line points={ray2} color="#648f83" lineWidth={1.5} />
      <Line
        points={[
          [-3, 0.65, 0],
          [3, 0.65, 0],
        ]}
        color="#a5aea2"
        dashed
        dashSize={0.05}
        gapSize={0.04}
      />
      {[-f, f].map((x) => (
        <group key={x}>
          <mesh position={[x, 0.65, 0]}>
            <sphereGeometry args={[0.025, 16, 12]} />
            <meshBasicMaterial color="#547d6a" />
          </mesh>
          <Label at={[x, 0.52, 0.03]} text="F" width={0.13} height={0.12} />
        </group>
      ))}
      {within && (
        <>
          <ArrowObject
            at={[ix, 0.65, 0]}
            height={(image.height / 5) * h}
            color="#598473"
            virtual={!!image.virtual}
          />
          {image.virtual ? (
            <Line
              points={[
                [0, 0.65 + h, 0],
                [ix, 0.65 + (image.height / 5) * h, 0],
                [0, 0.65, 0],
              ]}
              color="#849d90"
              dashed
              dashSize={0.04}
              gapSize={0.03}
            />
          ) : (
            <Block
              at={[ix, 0.65, -0.15]}
              size={[0.045, 1.25, 0.55]}
              color="#f1f0df"
            />
          )}
        </>
      )}
    </>
  );
}
function Refraction({ p }: { p: Parameters }) {
  const pose = evaluatePhysics("refraction", p, {
      time: 0,
      angle: 0,
      angularVelocity: 0,
    }).pose,
    a = pose.incidence,
    b = pose.refraction;
  return (
    <group position={[0, 1.25, 0]}>
      <Block at={[0, -0.63, 0]} size={[3.3, 1.25, 0.5]} color="#c3d7d4" />
      <mesh position={[0, -0.63, 0.28]}>
        <boxGeometry args={[3.3, 1.25, 0.02]} />
        <meshPhysicalMaterial
          color="#a9c9c5"
          transparent
          opacity={0.3}
          roughness={0.08}
          transmission={0.55}
          thickness={0.1}
        />
      </mesh>
      <Line
        points={[
          [0, -1.3, 0.3],
          [0, 1.5, 0.3],
        ]}
        color="#7b8f7c"
        dashed
        dashSize={0.05}
        gapSize={0.035}
      />
      <Line
        points={[
          [-1.2 * Math.sin(a), 1.2 * Math.cos(a), 0.32],
          [0, 0, 0.32],
          [1.2 * Math.sin(a), 1.2 * Math.cos(a), 0.32],
        ]}
        color="#ba8450"
        lineWidth={2.4}
      />
      {!pose.tir && (
        <Line
          points={[
            [0, 0, 0.33],
            [1.2 * Math.sin(b), -1.2 * Math.cos(b), 0.33],
          ]}
          color="#4f8279"
          lineWidth={2.4}
        />
      )}
      <Label
        at={[-1, 0.83, 0.3]}
        text={`n1 = ${p.n1.toFixed(2)}`}
        width={0.8}
        height={0.16}
      />
      <Label
        at={[-1, -0.88, 0.31]}
        text={`n2 = ${p.n2.toFixed(2)}`}
        width={0.8}
        height={0.16}
      />
    </group>
  );
}
function Waves({
  p,
  state,
}: {
  p: Parameters;
  state: MutableRefObject<SimulationState>;
}) {
  const geometry = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute(
      "position",
      new THREE.BufferAttribute(new Float32Array(121 * 3), 3),
    );
    return g;
  }, []);
  const curve = useMemo(
    () =>
      new THREE.Line(
        geometry,
        new THREE.LineBasicMaterial({ color: "#546e59" }),
      ),
    [geometry],
  );
  React.useEffect(
    () => () => {
      geometry.dispose();
      curve.material.dispose();
    },
    [geometry, curve],
  );
  useFrame(() => {
    const pos = geometry.attributes.position as THREE.BufferAttribute,
      phase = evaluatePhysics("waves", p, state.current).pose.phase;
    for (let i = 0; i <= 120; i++) {
      const x = i / 120;
      pos.setXYZ(
        i,
        -1.8 + x * 3.6,
        1 + 0.24 * Math.sin(p.mode * Math.PI * x) * Math.cos(phase),
        0,
      );
    }
    pos.needsUpdate = true;
    geometry.computeBoundingSphere();
  });
  return (
    <>
      <Block at={[0, 0.04, 0]} size={[4.3, 0.08, 0.9]} color="#d9dfd3" />
      {[-1.8, 1.8].map((x) => (
        <group key={x}>
          <Block at={[x, 0.12, 0]} size={[0.4, 0.2, 0.5]} color="#617265" />
          <Rod from={[x, 0.1, 0]} to={[x, 1.15, 0]} radius={0.028} />
          <mesh position={[x, 1, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.06, 0.06, 0.08, 24]} />
            <meshStandardMaterial {...brass} />
          </mesh>
        </group>
      ))}
      <primitive object={curve} />
      <Ruler length={3.6} at={[0, 0.1, 0.5]} />
    </>
  );
}
function Buoyancy({ p }: { p: Parameters }) {
  const f = p.immersion / 100,
    bottom = 0.8 - f * 0.7;
  return (
    <>
      <Stand height={2.45} />
      <Rod from={[0.15, 2.45, 0]} to={[0.35, 2.45, 0]} radius={0.025} />
      <mesh position={[0.35, 0.6, 0]} castShadow>
        <cylinderGeometry args={[0.62, 0.62, 1.15, 64, 1, true]} />
        <meshPhysicalMaterial
          color="#d1e0dd"
          transparent
          opacity={0.22}
          roughness={0.06}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>
      <mesh position={[0.35, 0.425, 0]}>
        <cylinderGeometry args={[0.6, 0.6, 0.75, 64]} />
        <meshPhysicalMaterial
          color="#8dbbb8"
          transparent
          opacity={0.4}
          roughness={0.1}
        />
      </mesh>
      <mesh position={[0.35, 1.175, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.61, 0.014, 8, 64]} />
        <meshStandardMaterial color="#b3d4d0" />
      </mesh>
      <Block
        at={[0.35, bottom + 0.35, 0]}
        size={[0.3, 0.7, 0.3]}
        color="#aeb5ae"
        metallic
      />
      <Rod from={[0.35, bottom + 0.7, 0]} to={[0.35, 1.85, 0]} radius={0.006} />
      <Block at={[0.35, 2.02, 0]} size={[0.23, 0.5, 0.2]} color="#657c6f" />
      <Label
        at={[0.35, 2.02, 0.103]}
        text={`${evaluatePhysics("buoyancy", p, { time: 0, angle: 0, angularVelocity: 0 }).readings[2].value.toFixed(2)} N`}
        width={0.22}
        height={0.16}
        dark
      />
      <Rod from={[0.35, 2.27, 0]} to={[0.35, 2.45, 0]} radius={0.01} />
      <Label
        at={[0.35, 0.22, 0.631]}
        text={`${p.density} kg/m3`}
        width={0.8}
        height={0.15}
      />
    </>
  );
}
export default function StudioApparatus({
  id,
  parameters,
  state,
}: {
  id: PhysicsId;
  parameters: Parameters;
  state: MutableRefObject<SimulationState>;
}) {
  return (
    <group>
      {id === "pendulum" ? (
        <Pendulum p={parameters} state={state} />
      ) : id === "spring" ? (
        <Spring p={parameters} state={state} />
      ) : id === "projectile" ? (
        <Projectile p={parameters} state={state} />
      ) : id === "incline" ? (
        <Incline p={parameters} state={state} />
      ) : id === "collision" ? (
        <Collision p={parameters} state={state} />
      ) : id === "circuit" ? (
        <Circuit p={parameters} />
      ) : id === "optics" ? (
        <Optics p={parameters} />
      ) : id === "refraction" ? (
        <Refraction p={parameters} />
      ) : id === "waves" ? (
        <Waves p={parameters} state={state} />
      ) : (
        <Buoyancy p={parameters} />
      )}
    </group>
  );
}
