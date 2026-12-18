"use client";

import React, { Component, Suspense, useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import {
  ContactShadows,
  Environment,
  Lightformer,
  Line,
  OrbitControls,
  RoundedBox,
} from "@react-three/drei";
import * as THREE from "three";
import { lensImage } from "@/lib/physics";
import { showcaseBottlePose, showcaseChemistry } from "@/lib/homeExperiment";

export type LabTab = "chemistry" | "physics" | "biology" | "3d";
export type Organelle = "nucleus" | "chloroplast" | "mitochondria" | "vacuole";
interface StageProps {
  subject: LabTab;
  progress: number;
  concentration: number;
  distance: number;
  selected: Organelle;
  onSelect: (value: Organelle) => void;
  phoneTilt: number;
  motion: boolean;
  onReady?: () => void;
}

const glass = {
  color: "#e4f0ec",
  roughness: 0.08,
  transmission: 0.96,
  thickness: 0.14,
  ior: 1.46,
  clearcoat: 1,
};

function Vessel({
  bottle = false,
  fill,
  color,
  sediment = 0,
}: {
  bottle?: boolean;
  fill: number;
  color: string;
  sediment?: number;
}) {
  const profile = useMemo(
    () =>
      (bottle
        ? [
            [0.01, 0],
            [0.54, 0],
            [0.59, 0.08],
            [0.59, 1.28],
            [0.57, 1.4],
            [0.23, 1.7],
            [0.23, 2.05],
            [0.28, 2.08],
            [0.28, 2.15],
            [0.2, 2.15],
            [0.2, 1.73],
            [0.52, 1.38],
            [0.53, 0.1],
            [0.01, 0.1],
          ]
        : [
            [0.01, 0],
            [0.78, 0],
            [0.83, 0.07],
            [0.83, 1.65],
            [0.89, 1.7],
            [0.89, 1.74],
            [0.78, 1.7],
            [0.77, 0.1],
            [0.01, 0.1],
          ]
      ).map(([x, y]) => new THREE.Vector2(x, y)),
    [bottle],
  );
  const level = Math.max(0.02, fill) * (bottle ? 1.3 : 1.4);
  return (
    <group>
      <mesh>
        <latheGeometry args={[profile, 64]} />
        <meshPhysicalMaterial {...glass} />
      </mesh>
      <mesh position={[0, 0.11 + level / 2, 0]}>
        <cylinderGeometry
          args={[bottle ? 0.51 : 0.75, bottle ? 0.51 : 0.75, level, 48]}
        />
        <meshPhysicalMaterial
          color={color}
          roughness={0.12}
          transmission={0.3}
          thickness={0.6}
          transparent
          opacity={bottle ? 0.84 : 0.58}
        />
      </mesh>
      {sediment > 0 && (
        <mesh position={[0, 0.13 + sediment * 0.12, 0]}>
          <cylinderGeometry
            args={[0.745, 0.745, Math.max(0.01, sediment * 0.24), 48]}
          />
          <meshStandardMaterial color="#347bb0" roughness={0.85} />
        </mesh>
      )}
      {!bottle &&
        Array.from({ length: 5 }, (_, index) => (
          <mesh
            key={index}
            position={[0.38, 0.38 + index * 0.24, 0.72]}
            rotation={[0, 0.47, 0]}
          >
            <boxGeometry args={[index % 2 === 0 ? 0.22 : 0.12, 0.012, 0.014]} />
            <meshBasicMaterial color="#8b9d9a" />
          </mesh>
        ))}
      {bottle && (
        <group position={[0, 0.87, 0.575]}>
          <mesh>
            <planeGeometry args={[0.85, 0.63]} />
            <meshStandardMaterial
              color="#f9f6ed"
              roughness={0.8}
              side={THREE.DoubleSide}
            />
          </mesh>
          <mesh position={[0, 0.12, 0.005]}>
            <planeGeometry args={[0.66, 0.045]} />
            <meshBasicMaterial color="#1d4e5d" />
          </mesh>
          <mesh position={[-0.13, -0.06, 0.005]}>
            <planeGeometry args={[0.4, 0.025]} />
            <meshBasicMaterial color="#71868a" />
          </mesh>
          <mesh position={[-0.2, -0.17, 0.005]}>
            <planeGeometry args={[0.25, 0.025]} />
            <meshBasicMaterial color="#71868a" />
          </mesh>
        </group>
      )}
    </group>
  );
}

function Chemistry({
  progress,
  concentration,
  phoneTilt = 0,
  phone = false,
}: {
  progress: number;
  concentration: number;
  phoneTilt?: number;
  phone?: boolean;
}) {
  const bottle = useRef<THREE.Group>(null);
  const stream = useRef<THREE.Mesh>(null);
  const mouth = useMemo(() => new THREE.Vector3(), []);
  const direction = useMemo(() => new THREE.Vector3(), []);
  const surface = useMemo(() => new THREE.Vector3(), []);
  const axis = useMemo(() => new THREE.Vector3(0, 1, 0), []);
  const { transferred, pouring } = showcaseChemistry(progress, concentration);
  useFrame(() => {
    if (!bottle.current || !stream.current) return;
    const pose = showcaseBottlePose(progress);
    bottle.current.position.set(pose.x, pose.y, 0);
    bottle.current.rotation.z = pose.tilt;
    bottle.current.updateWorldMatrix(true, false);
    mouth.set(0, 2.15, 0).applyMatrix4(bottle.current.matrix);
    surface.set(mouth.x, 0.15 + (0.37 + transferred * 0.28) * 1.4, 0);
    direction.subVectors(mouth, surface);
    stream.current.position.copy(mouth).add(surface).multiplyScalar(0.5);
    stream.current.quaternion.setFromUnitVectors(
      axis,
      direction.clone().normalize(),
    );
    stream.current.scale.set(1, direction.length(), 1);
    stream.current.visible = pouring;
  });
  return (
    <group position={[phone ? 0.45 : 0, 0.02, 0]}>
      <group ref={bottle} position={[-2.1, 0.06, 0]}>
        <Vessel bottle fill={0.65 * (1 - transferred)} color="#218bab" />
      </group>
      <group position={[1, 0.03, 0]}>
        <Vessel
          fill={0.37 + transferred * 0.28}
          color="#d4e8e4"
          sediment={transferred * concentration}
        />
      </group>
      <mesh ref={stream} visible={false}>
        <cylinderGeometry args={[0.035, 0.045, 1, 12]} />
        <meshPhysicalMaterial
          color="#3198ba"
          roughness={0.08}
          transparent
          opacity={0.85}
        />
      </mesh>
      <group position={[2.75, 0.12, -0.65]} rotation={[0, -0.3, -0.09]}>
        {[0, 1, 2].map((i) => (
          <group key={i} position={[i * 0.25, 0, 0]}>
            <mesh position={[0, 0.42, 0]}>
              <cylinderGeometry args={[0.08, 0.08, 0.8, 20]} />
              <meshPhysicalMaterial {...glass} />
            </mesh>
            <mesh position={[0, 0.2, 0]}>
              <cylinderGeometry args={[0.065, 0.065, 0.35, 16]} />
              <meshStandardMaterial
                color={["#cea96b", "#79956c", "#bd7558"][i]}
              />
            </mesh>
          </group>
        ))}
      </group>
      {phone && (
        <group
          position={[-3.15, 1.5, 1.0]}
          rotation={[0.1, 0.2, (-phoneTilt * Math.PI) / 180]}
        >
          <RoundedBox args={[1.05, 2.1, 0.12]} radius={0.12}>
            <meshStandardMaterial
              color="#283c39"
              roughness={0.4}
              metalness={0.6}
            />
          </RoundedBox>
          <mesh position={[0, 0, 0.069]}>
            <planeGeometry args={[0.91, 1.9]} />
            <meshBasicMaterial color="#d8e7db" />
          </mesh>
          <mesh position={[0, -0.5, 0.08]}>
            <planeGeometry args={[0.68, 0.55]} />
            <meshBasicMaterial color={phoneTilt > 20 ? "#c46a42" : "#839c87"} />
          </mesh>
          <mesh position={[0, 0.85, 0.09]}>
            <boxGeometry args={[0.24, 0.03, 0.01]} />
            <meshBasicMaterial color="#40564d" />
          </mesh>
        </group>
      )}
    </group>
  );
}

function Arrow({
  x,
  height,
  color,
}: {
  x: number;
  height: number;
  color: string;
}) {
  const sign = Math.sign(height) || 1;
  return (
    <group position={[x, 1, 0]}>
      <mesh position={[0, height / 2, 0]}>
        <cylinderGeometry args={[0.035, 0.035, Math.abs(height), 12]} />
        <meshStandardMaterial color={color} />
      </mesh>
      <mesh position={[0, height, 0]} rotation={[0, 0, sign < 0 ? Math.PI : 0]}>
        <coneGeometry args={[0.13, 0.25, 16]} />
        <meshStandardMaterial color={color} />
      </mesh>
    </group>
  );
}

function Optics({ distance, motion }: { distance: number; motion: boolean }) {
  const result = lensImage(12, distance, 5);
  const objectX = -distance / 9;
  const imageX = result.distance / 9;
  const imageY = result.height / 9;
  const imageInView =
    !result.atFocus && Math.abs(imageX) < 5.2 && Math.abs(imageY) < 2.5;
  return (
    <group position={[0, 0, 0]}>
      <mesh position={[0, 0.12, 0]}>
        <boxGeometry args={[9, 0.13, 0.22]} />
        <meshStandardMaterial
          color="#becac3"
          metalness={0.5}
          roughness={0.35}
        />
      </mesh>
      <Line
        points={[
          [-5.4, 1, 0],
          [5.4, 1, 0],
        ]}
        color="#9ea79b"
        dashed
        dashSize={0.08}
        gapSize={0.08}
        lineWidth={1}
      />
      <mesh position={[0, 1, 0]} scale={[0.11, 0.9, 0.75]}>
        <sphereGeometry args={[1, 48, 32]} />
        <meshPhysicalMaterial {...glass} color="#afd8e2" />
      </mesh>
      <mesh position={[0, 0.6, 0]}>
        <cylinderGeometry args={[0.05, 0.05, 1, 16]} />
        <meshStandardMaterial color="#69877c" />
      </mesh>
      <Arrow x={objectX} height={5 / 9} color="#b7653f" />
      {imageInView && <Arrow x={imageX} height={imageY} color="#4f8c86" />}
      {[-12 / 9, 12 / 9].map((x) => (
        <mesh key={x} position={[x, 1, 0]}>
          <sphereGeometry args={[0.055, 16, 16]} />
          <meshBasicMaterial color="#b38d49" />
        </mesh>
      ))}
      <Line
        points={[
          [objectX, 1 + 5 / 9, 0],
          [0, 1 + 5 / 9, 0],
          [5.2, 1 + 5 / 9 - 5.2 * (5 / 12), 0],
        ]}
        color="#c49446"
        lineWidth={2}
      />
      <Line
        points={[
          [objectX, 1 + 5 / 9, 0],
          [0, 1, 0],
          [5.2, 1 - 5.2 * (5 / distance), 0],
        ]}
        color="#598f9d"
        lineWidth={2}
      />
      {result.virtual && imageInView && (
        <Line
          points={[
            [imageX, 1 + imageY, 0],
            [0, 1 + 5 / 9, 0],
          ]}
          color="#c49446"
          dashed
          dashSize={0.1}
          gapSize={0.1}
          lineWidth={1.5}
        />
      )}
      <group position={[0, 0, -1.2]}>
        <mesh position={[0, 0.02, 0]}>
          <boxGeometry args={[6, 0.04, 0.12]} />
          <meshStandardMaterial color="#c6cec4" />
        </mesh>
      </group>
      <MovingPhoton
        start={[objectX, 1 + 5 / 9, 0]}
        end={[0, 1 + 5 / 9, 0]}
        motion={motion}
      />
    </group>
  );
}

function MovingPhoton({
  start,
  end,
  motion,
}: {
  start: [number, number, number];
  end: [number, number, number];
  motion: boolean;
}) {
  const ref = useRef<THREE.Mesh>(null);
  const elapsed = useRef(0);
  useFrame((_, delta) => {
    if (!ref.current || !motion) return;
    elapsed.current += Math.min(delta, 0.05);
    ref.current.position.lerpVectors(
      new THREE.Vector3(...start),
      new THREE.Vector3(...end),
      (elapsed.current * 0.65) % 1,
    );
  });
  return (
    <mesh ref={ref} position={start}>
      <sphereGeometry args={[0.07, 12, 12]} />
      <meshBasicMaterial color="#e8bd53" />
    </mesh>
  );
}

const ORGANELLE_COLORS = {
  nucleus: "#a5727d",
  chloroplast: "#63804e",
  mitochondria: "#c78152",
  vacuole: "#9bbfbc",
};
function Cell({
  selected,
  onSelect,
  motion,
}: Pick<StageProps, "selected" | "onSelect" | "motion">) {
  const ref = useRef<THREE.Group>(null);
  useFrame((_, delta) => {
    if (ref.current && motion)
      ref.current.rotation.y += Math.min(delta, 0.05) * 0.09;
  });
  const choose =
    (key: Organelle) => (event: { stopPropagation: () => void }) => {
      event.stopPropagation();
      onSelect(key);
    };
  return (
    <group ref={ref} position={[0, 1.45, 0]} rotation={[0.1, 0.15, -0.1]}>
      <mesh scale={[2.7, 1.4, 1.65]}>
        <sphereGeometry args={[1, 48, 32]} />
        <meshPhysicalMaterial
          color="#b8c59d"
          transparent
          opacity={0.2}
          roughness={0.3}
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>
      <mesh scale={[2.74, 1.44, 1.69]}>
        <sphereGeometry args={[1, 24, 16]} />
        <meshBasicMaterial
          color="#9caf85"
          wireframe
          transparent
          opacity={0.12}
        />
      </mesh>
      <mesh
        position={[-0.65, 0, 0]}
        scale={[1.2, 0.86, 0.95]}
        onClick={choose("vacuole")}
      >
        <sphereGeometry args={[1, 40, 32]} />
        <meshPhysicalMaterial
          color={ORGANELLE_COLORS.vacuole}
          roughness={0.3}
          transparent
          opacity={selected === "vacuole" ? 0.9 : 0.65}
        />
      </mesh>
      <group position={[0.9, 0.12, 0.38]} onClick={choose("nucleus")}>
        <mesh>
          <sphereGeometry args={[0.7, 40, 32]} />
          <meshStandardMaterial
            color={ORGANELLE_COLORS.nucleus}
            roughness={0.45}
            transparent
            opacity={0.82}
          />
        </mesh>
        <mesh position={[0.15, 0.1, 0.35]}>
          <sphereGeometry args={[0.23, 24, 24]} />
          <meshStandardMaterial color="#795266" roughness={0.6} />
        </mesh>
        {selected === "nucleus" && (
          <mesh>
            <sphereGeometry args={[0.76, 24, 16]} />
            <meshBasicMaterial
              color="#7a485d"
              wireframe
              transparent
              opacity={0.3}
            />
          </mesh>
        )}
      </group>
      {Array.from({ length: 7 }, (_, i) => {
        const angle = (i / 7) * Math.PI * 2;
        return (
          <group
            key={i}
            position={[
              Math.cos(angle) * 2.1,
              Math.sin(angle) * 0.75,
              Math.sin(angle * 1.5) * 0.95,
            ]}
            rotation={[0.2, angle, 0.35]}
            onClick={choose("chloroplast")}
          >
            <mesh scale={[0.4, 0.19, 0.25]}>
              <sphereGeometry args={[1, 24, 16]} />
              <meshStandardMaterial
                color={selected === "chloroplast" ? "#4b753c" : "#839c65"}
                roughness={0.45}
              />
            </mesh>
            {[-0.15, 0, 0.15].map((x) => (
              <mesh key={x} position={[x, 0.12, 0]} rotation={[0, 0, 0.15]}>
                <cylinderGeometry args={[0.1, 0.1, 0.03, 16]} />
                <meshStandardMaterial color="#abbf8c" />
              </mesh>
            ))}
          </group>
        );
      })}
      {[-1, 1].map((side) => (
        <group
          key={side}
          position={[side * 1.4, 0.6, 0.7]}
          rotation={[0.4, side, -0.4]}
          onClick={choose("mitochondria")}
        >
          <mesh scale={[0.48, 0.22, 0.23]}>
            <sphereGeometry args={[1, 24, 16]} />
            <meshStandardMaterial
              color={ORGANELLE_COLORS.mitochondria}
              roughness={0.4}
            />
          </mesh>
          <Line
            points={[
              [-0.3, 0.15, 0.12],
              [-0.16, 0.22, 0.15],
              [0, 0.12, 0.2],
              [0.13, 0.2, 0.15],
              [0.3, 0.12, 0.12],
            ]}
            color="#edc49d"
            lineWidth={2}
          />
        </group>
      ))}
    </group>
  );
}

function Rig() {
  const { camera, size } = useThree();
  useEffect(() => {
    if (camera instanceof THREE.OrthographicCamera) {
      camera.zoom = Math.min(74, size.width / 9.3);
      camera.updateProjectionMatrix();
    }
  }, [camera, size.width]);
  return null;
}
function World(props: StageProps) {
  const { onReady } = props;
  useEffect(() => {
    onReady?.();
  }, [onReady]);
  return (
    <>
      <color attach="background" args={["#eeede6"]} />
      <ambientLight intensity={0.9} />
      <directionalLight position={[-5, 8, 4]} intensity={2.4} color="#fff8e9" />
      <directionalLight position={[6, 5, -3]} intensity={1.4} color="#e7f2f0" />
      <Environment resolution={128} frames={1}>
        <Lightformer
          position={[-4, 5, 1]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={[7, 7, 1]}
          intensity={2}
        />
        <Lightformer
          position={[4, 3, 3]}
          rotation={[0, -Math.PI / 3, 0]}
          scale={[3, 6, 1]}
          intensity={3}
        />
      </Environment>
      <group position={[0, -0.9, 0]}>
        <RoundedBox
          position={[0, -0.16, 0]}
          args={[8.8, 0.26, 5.3]}
          radius={0.13}
        >
          <meshStandardMaterial color="#e0dfd4" roughness={0.7} />
        </RoundedBox>
        <mesh position={[0, -0.3, 0]}>
          <boxGeometry args={[8.3, 0.06, 4.8]} />
          <meshStandardMaterial color="#c9caba" roughness={0.8} />
        </mesh>
        {props.subject === "biology" ? (
          <Cell {...props} />
        ) : props.subject === "physics" ? (
          <Optics distance={props.distance} motion={props.motion} />
        ) : (
          <Chemistry
            progress={props.progress}
            concentration={props.concentration}
            phone={props.subject === "3d"}
            phoneTilt={props.phoneTilt}
          />
        )}
        <ContactShadows
          position={[0, -0.015, 0]}
          opacity={0.27}
          scale={12}
          blur={2.5}
          far={7}
          resolution={256}
        />
      </group>
      <OrbitControls
        makeDefault
        enableZoom={false}
        enablePan={false}
        minPolarAngle={0.5}
        maxPolarAngle={1.3}
        target={[0, 0.65, 0]}
      />
      <Rig />
    </>
  );
}
class StageBoundary extends Component<
  { children: React.ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? (
      <div className="stage-fallback">
        <strong>Trình duyệt chưa mở được mô hình 3D.</strong>
        <a href="/lab">Tiếp tục ở phòng thí nghiệm 2D →</a>
      </div>
    ) : (
      this.props.children
    );
  }
}
export default function LabStage(props: StageProps) {
  return (
    <StageBoundary>
      <Canvas
        frameloop={props.motion ? "always" : "demand"}
        orthographic
        camera={{ position: [7, 5.6, 9], zoom: 55, near: 0.1, far: 100 }}
        dpr={[1, 1.5]}
        gl={{ antialias: true, powerPreference: "low-power" }}
        fallback={
          <div className="stage-fallback">
            Thiết bị chưa hỗ trợ WebGL. <a href="/lab">Mở lab 2D →</a>
          </div>
        }
      >
        <Suspense fallback={null}>
          <World {...props} />
        </Suspense>
      </Canvas>
    </StageBoundary>
  );
}
