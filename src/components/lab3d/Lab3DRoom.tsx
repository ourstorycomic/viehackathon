"use client";

import React, { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { dampCabinetAngle } from "@/lib/physicsStudio";
import { RoundedBox } from "@react-three/drei";
import StudioEnvironment from "./StudioEnvironment";
import ResearchGlassware from "./ResearchGlassware";
import { Text } from "./LabLabel";

export interface RoomEquipment {
  id: string;
  name: string;
  purpose: string;
  detail: string;
}
export const ROOM_EQUIPMENT: RoomEquipment[] = [
  {
    id: "balance",
    name: "Cân điện tử",
    purpose: "Xác định khối lượng mẫu trước khi pha dung dịch.",
    detail:
      "Đặt cân trên mặt phẳng ổn định, trừ bì dụng cụ chứa rồi mới thêm mẫu. Trong bàn tự do này, cân là thiết bị tham khảo; lượng chứa trong cốc vẫn được biểu thị theo %.",
  },
  {
    id: "hotplate",
    name: "Máy khuấy từ & gia nhiệt",
    purpose: "Khuấy đều dung dịch bằng cá từ và kiểm soát nhiệt độ.",
    detail:
      "Mặt gốm chịu nhiệt, hai núm điều chỉnh tốc độ và nhiệt độ, đèn báo trạng thái. Đạo cụ tham khảo; phản ứng hiện tại chưa tính động học theo nhiệt độ.",
  },
  {
    id: "burette",
    name: "Giá chuẩn độ",
    purpose: "Giữ buret thẳng đứng để thêm dung dịch từng giọt.",
    detail:
      "Gồm đế gang, trụ thép, kẹp đôi, khóa buret và bình tam giác. Đạo cụ giúp nhận biết bộ dụng cụ chuẩn độ; không dùng vạch trên mô hình để đọc thể tích thật.",
  },
  {
    id: "microscope",
    name: "Kính hiển vi quang học",
    purpose: "Quan sát tiêu bản với vật kính có các độ phóng đại khác nhau.",
    detail:
      "Nhận biết thị kính, mâm vật kính, bàn đặt tiêu bản, núm chỉnh thô/tinh và nguồn sáng. Mở khu Sinh học từ mục Đổi thí nghiệm để quan sát mô hình tế bào.",
  },
  {
    id: "sink",
    name: "Bồn rửa dụng cụ",
    purpose: "Làm sạch dụng cụ và tổ chức khu ướt riêng với khu thực hành.",
    detail:
      "Bồn inox có vòi cổ cao, khay úp dụng cụ và bình rửa. Dùng nút Làm sạch bàn để đặt lại thí nghiệm đang mở.",
  },
  {
    id: "hood",
    name: "Tủ hút khí độc",
    purpose: "Tách khu thao tác có hơi hoặc khí khỏi không gian phòng.",
    detail:
      "Khung kính kéo, khoang thao tác, đèn và cửa hút phía sau. Trong mô phỏng, đây là thiết bị tham khảo để học sinh nhận biết bố trí phòng lab.",
  },
  {
    id: "centrifuge",
    name: "Máy ly tâm để bàn",
    purpose: "Phân tách thành phần mẫu nhờ chuyển động quay.",
    detail:
      "Nắp khóa, rotor đặt ống đối xứng, bảng tốc độ và thời gian. Thiết bị nền trong phòng; không tác động đến phản ứng trong cốc.",
  },
  {
    id: "pipettes",
    name: "Giá micropipette",
    purpose: "Sắp xếp dụng cụ lấy lượng chất lỏng nhỏ.",
    detail:
      "Pipette có nút bấm, vòng chỉnh và đầu côn dùng một lần. Chọn hóa chất và nút Rót để thao tác với hai dụng cụ chính trên bàn.",
  },
];
type V = [number, number, number];
const metal = { color: "#a8b3b6", metalness: 0.82, roughness: 0.26 };
const glass = {
  color: "#e8f4f4",
  transparent: true,
  opacity: 0.22,
  roughness: 0.07,
  depthWrite: false,
};

function Box({
  at,
  size,
  color = "#e9eeeb",
  metalness = 0.05,
  roughness = 0.55,
  radius = 0.008,
}: {
  at: V;
  size: V;
  color?: string;
  metalness?: number;
  roughness?: number;
  radius?: number;
}) {
  return (
    <RoundedBox
      position={at}
      args={size}
      radius={Math.min(radius, Math.min(...size) * 0.35)}
      smoothness={3}
      castShadow
      receiveShadow
    >
      <meshStandardMaterial
        color={color}
        metalness={metalness}
        roughness={roughness}
      />
    </RoundedBox>
  );
}
function Rod({
  from,
  to,
  radius = 0.008,
  color = "#a8b3b6",
}: {
  from: V;
  to: V;
  radius?: number;
  color?: string;
}) {
  const transform = useMemo(() => {
    const a = new THREE.Vector3(...from),
      b = new THREE.Vector3(...to),
      d = b.clone().sub(a);
    return {
      at: a.add(b).multiplyScalar(0.5),
      length: d.length(),
      q: new THREE.Quaternion().setFromUnitVectors(
        new THREE.Vector3(0, 1, 0),
        d.normalize(),
      ),
    };
  }, [from, to]);
  return (
    <mesh position={transform.at} quaternion={transform.q} castShadow>
      <cylinderGeometry args={[radius, radius, transform.length, 16]} />
      <meshStandardMaterial {...metal} color={color} />
    </mesh>
  );
}
function Knob({ at, radius = 0.025 }: { at: V; radius?: number }) {
  return (
    <group position={at}>
      <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[radius, radius, 0.02, 24]} />
        <meshStandardMaterial color="#2c3b40" roughness={0.7} />
      </mesh>
      <mesh position={[0, radius * 0.55, 0.011]}>
        <boxGeometry args={[0.003, radius * 0.45, 0.002]} />
        <meshBasicMaterial color="#e9efea" />
      </mesh>
    </group>
  );
}
function Equipment({
  id,
  at,
  rotate = 0,
  onInspect,
  children,
}: {
  id: string;
  at: V;
  rotate?: number;
  onInspect?: (item: RoomEquipment) => void;
  children: React.ReactNode;
}) {
  return (
    <group
      position={at}
      rotation={[0, rotate, 0]}
      onClick={(e) => {
        e.stopPropagation();
        const item = ROOM_EQUIPMENT.find((item) => item.id === id);
        if (item) onInspect?.(item);
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        document.body.style.cursor = "pointer";
      }}
      onPointerOut={() => {
        document.body.style.cursor = "auto";
      }}
    >
      {children}
    </group>
  );
}
function Bottle({
  at,
  color = "#b39b62",
  label = "NaCl",
  scale = 1,
}: {
  at: V;
  color?: string;
  label?: string;
  scale?: number;
}) {
  return (
    <group position={at} scale={scale}>
      <mesh position={[0, 0.096, 0]} castShadow>
        <cylinderGeometry args={[0.039, 0.041, 0.17, 24]} />
        <meshPhysicalMaterial
          color={color}
          roughness={0.19}
          metalness={0.03}
          clearcoat={0.7}
        />
      </mesh>
      <mesh position={[0, 0.193, 0]}>
        <cylinderGeometry args={[0.021, 0.03, 0.025, 24]} />
        <meshStandardMaterial color={color} roughness={0.24} />
      </mesh>
      <mesh position={[0, 0.215, 0]} castShadow>
        <cylinderGeometry args={[0.027, 0.027, 0.025, 32]} />
        <meshStandardMaterial color="#e2e9e6" roughness={0.55} />
      </mesh>
      <Box
        at={[0, 0.1, 0.04]}
        size={[0.063, 0.075, 0.001]}
        color="#f4f1df"
        radius={0.001}
      />
      <Text position={[0, 0.108, 0.041]} fontSize={0.014} color="#314944">
        {label}
      </Text>
      <Text position={[0, 0.08, 0.041]} fontSize={0.0055} color="#728178">
        SIMLAB · REAGENT
      </Text>
    </group>
  );
}
function Cabinet({
  at,
  width = 1,
  drawers = false,
}: {
  at: V;
  width?: number;
  drawers?: boolean;
}) {
  return (
    <group position={at}>
      <Box at={[0, -0.48, 0]} size={[width, 0.9, 0.68]} color="#dbe4e0" />
      <Box
        at={[0, -0.955, 0.015]}
        size={[width - 0.07, 0.08, 0.56]}
        color="#627d78"
      />
      {(drawers ? [0, 1, 2] : [0, 1]).map((i) => (
        <group key={i}>
          <Box
            at={
              drawers
                ? [0, -0.18 - i * 0.26, 0.35]
                : [((i - 0.5) * width) / 2, -0.47, 0.35]
            }
            size={
              drawers
                ? [width - 0.035, 0.247, 0.026]
                : [width / 2 - 0.023, 0.81, 0.026]
            }
            color="#f2f4ef"
            radius={0.003}
          />
          <Rod
            from={
              drawers
                ? [-0.1, -0.12 - i * 0.26, 0.378]
                : [((i - 0.5) * width) / 2 - 0.07, -0.17, 0.38]
            }
            to={
              drawers
                ? [0.1, -0.12 - i * 0.26, 0.378]
                : [((i - 0.5) * width) / 2 + 0.07, -0.17, 0.38]
            }
            radius={0.006}
          />
        </group>
      ))}
      <Box
        at={[0, 0, 0.015]}
        size={[width + 0.025, 0.038, 0.76]}
        color="#526764"
        roughness={0.35}
      />
    </group>
  );
}
function CabinetDoor({ side, open }: { side: -1 | 1; open: boolean }) {
  const pivot = useRef<THREE.Group>(null);
  useFrame((_, delta) => {
    if (pivot.current)
      pivot.current.rotation.y = dampCabinetAngle(
        pivot.current.rotation.y,
        open ? side * 1.12 : 0,
        delta,
      );
  });
  return (
    <group ref={pivot} position={[side * 0.825, 0, 0.215]}>
      <mesh position={[-side * 0.408, 0, 0]}>
        <boxGeometry args={[0.795, 1.39, 0.008]} />
        <meshPhysicalMaterial {...glass} opacity={0.09} />
      </mesh>
      {[-0.69, 0.69].map((y) => (
        <Box
          key={y}
          at={[-side * 0.408, y, 0]}
          size={[0.815, 0.018, 0.022]}
          color="#58776c"
        />
      ))}
      <Rod
        from={[-side * 0.72, -0.08, 0.025]}
        to={[-side * 0.72, 0.12, 0.025]}
        radius={0.009}
      />
      {[-0.49, 0.49].map((y) => (
        <mesh key={y} position={[0, y, 0]}>
          <cylinderGeometry args={[0.013, 0.013, 0.07, 16]} />
          <meshStandardMaterial {...metal} />
        </mesh>
      ))}
    </group>
  );
}
function ShelfCabinet({
  at,
  onOpen,
  open,
}: {
  at: V;
  onOpen?: () => void;
  open: boolean;
}) {
  return (
    <group
      position={at}
      onClick={(e) => {
        e.stopPropagation();
        onOpen?.();
      }}
      onPointerOver={() => {
        document.body.style.cursor = "pointer";
      }}
      onPointerOut={() => {
        document.body.style.cursor = "auto";
      }}
    >
      <Box at={[0, 0, -0.17]} size={[1.65, 1.42, 0.035]} color="#d3dfdb" />
      {[-0.83, 0.83].map((x) => (
        <Box
          key={x}
          at={[x, 0, 0]}
          size={[0.035, 1.48, 0.39]}
          color="#536f69"
        />
      ))}
      {[-0.73, -0.27, 0.21, 0.73].map((y) => (
        <Box
          key={y}
          at={[0, y, 0]}
          size={[1.68, 0.026, 0.39]}
          color="#648178"
        />
      ))}
      {[-0.68, -0.22, 0.26].map((y, row) =>
        [-0.66, -0.44, -0.22, 0, 0.22, 0.44, 0.66].map((x, i) => (
          <Bottle
            key={`${row}-${i}`}
            at={[x, y, 0.018]}
            label={
              ["NaCl", "CuSO₄", "HCl", "NaOH", "FeCl₃", "KMnO₄", "AgNO₃"][
                (i + row) % 7
              ]
            }
            color={
              [
                "#c2ab71",
                "#68a5b1",
                "#b3a273",
                "#c7d7cf",
                "#aa7c42",
                "#7d7089",
                "#aa9575",
              ][(i + row) % 7]
            }
            scale={0.9}
          />
        )),
      )}
      <CabinetDoor side={-1} open={open} />
      <CabinetDoor side={1} open={open} />
      <Box at={[0, 0.8, 0]} size={[1.7, 0.13, 0.39]} color="#314f49" />
      <Text position={[0, 0.8, 0.202]} color="#ecf2ea" fontSize={0.044}>
        TỦ HÓA CHẤT · REAGENTS
      </Text>
      <Box at={[0, 0.66, 0.1]} size={[1.5, 0.008, 0.018]} color="#e5ebd7" />
    </group>
  );
}
function Microscope() {
  return (
    <group>
      <Box at={[0, 0.025, 0]} size={[0.31, 0.05, 0.31]} color="#e4e8df" />
      <Box at={[0, 0.14, -0.1]} size={[0.12, 0.25, 0.1]} color="#dce5de" />
      <Rod
        from={[0, 0.2, -0.08]}
        to={[0, 0.42, -0.035]}
        radius={0.04}
        color="#b9c9c2"
      />
      <Rod
        from={[0, 0.42, -0.035]}
        to={[0, 0.44, 0.11]}
        radius={0.035}
        color="#e2e7df"
      />
      <Rod
        from={[0, 0.44, 0.08]}
        to={[0, 0.55, 0.025]}
        radius={0.021}
        color="#283a3b"
      />
      <Box at={[0, 0.235, 0.06]} size={[0.22, 0.018, 0.18]} color="#304346" />
      <Box at={[0, 0.249, 0.066]} size={[0.11, 0.003, 0.035]} color="#bed6d3" />
      <mesh position={[0, 0.34, 0.095]} rotation={[0, 0, 0.12]}>
        <cylinderGeometry args={[0.018, 0.018, 0.092, 24]} />
        <meshStandardMaterial {...metal} />
      </mesh>
      <mesh position={[-0.04, 0.34, 0.065]} rotation={[0, 0, 0.38]}>
        <cylinderGeometry args={[0.013, 0.013, 0.075, 24]} />
        <meshStandardMaterial {...metal} />
      </mesh>
      <Knob at={[0.086, 0.2, -0.09]} radius={0.032} />
      <mesh position={[0, 0.07, 0.07]}>
        <cylinderGeometry args={[0.032, 0.042, 0.018, 24]} />
        <meshStandardMaterial color="#bccac3" />
      </mesh>
    </group>
  );
}
function Hotplate() {
  return (
    <group>
      <Box at={[0, 0.065, 0]} size={[0.33, 0.13, 0.32]} color="#c9d9d2" />
      <Box
        at={[0, 0.14, 0]}
        size={[0.32, 0.018, 0.31]}
        color="#f5f2e4"
        roughness={0.25}
      />
      <Knob at={[-0.095, 0.065, 0.168]} />
      <Knob at={[0.095, 0.065, 0.168]} />
      <Box at={[0, 0.07, 0.167]} size={[0.086, 0.034, 0.002]} color="#1f3336" />
      <Text position={[0, 0.071, 0.17]} fontSize={0.017} color="#a5ccb5">
        OFF
      </Text>
      <Text position={[0, 0.023, 0.168]} fontSize={0.009} color="#48675b">
        MAGNETIC STIRRER
      </Text>
      <group position={[0, 0.15, 0]}>
        <ResearchGlassware
          type="erlenmeyer"
          scale={0.9}
          fillLevel={0.28}
          liquidColor="#b5cbb9"
        />
      </group>
    </group>
  );
}
function Balance() {
  return (
    <group>
      <Box at={[0, 0.045, 0]} size={[0.29, 0.09, 0.26]} color="#e5e9e1" />
      <mesh position={[0, 0.099, -0.025]}>
        <cylinderGeometry args={[0.1, 0.1, 0.018, 48]} />
        <meshStandardMaterial {...metal} roughness={0.2} />
      </mesh>
      <Box at={[0, 0.05, 0.134]} size={[0.14, 0.035, 0.004]} color="#24383a" />
      <Text position={[0, 0.052, 0.138]} fontSize={0.021} color="#a9ceb0">
        0.00 g
      </Text>
      {[-0.11, 0.11].map((x) => (
        <Box
          key={x}
          at={[x, 0.045, 0.137]}
          size={[0.022, 0.018, 0.008]}
          color="#799287"
        />
      ))}
      <Text position={[0, 0.018, 0.138]} fontSize={0.007} color="#526a60">
        PRECISION BALANCE
      </Text>
    </group>
  );
}
function Burette() {
  return (
    <group>
      <Box at={[0, 0.012, 0]} size={[0.24, 0.024, 0.22]} color="#46645c" />
      <Rod
        from={[-0.07, 0.02, -0.04]}
        to={[-0.07, 0.74, -0.04]}
        radius={0.009}
      />
      <Rod
        from={[-0.07, 0.59, -0.04]}
        to={[0.075, 0.59, 0.015]}
        radius={0.006}
      />
      <Rod
        from={[-0.07, 0.38, -0.04]}
        to={[0.075, 0.38, 0.015]}
        radius={0.006}
      />
      <mesh position={[0.075, 0.49, 0.015]}>
        <cylinderGeometry args={[0.012, 0.012, 0.54, 24, 1, true]} />
        <meshPhysicalMaterial {...glass} opacity={0.48} />
      </mesh>
      <mesh position={[0.075, 0.35, 0.015]}>
        <cylinderGeometry args={[0.009, 0.009, 0.26, 24]} />
        <meshPhysicalMaterial
          color="#a6bdc3"
          transparent
          opacity={0.4}
          roughness={0.08}
        />
      </mesh>
      <Rod
        from={[0.075, 0.22, 0.015]}
        to={[0.075, 0.16, 0.015]}
        radius={0.003}
      />
      <Rod
        from={[0.05, 0.235, 0.015]}
        to={[0.1, 0.235, 0.015]}
        radius={0.006}
        color="#dfe9e4"
      />
      {Array.from({ length: 20 }, (_, i) => (
        <Box
          key={i}
          at={[0.085, 0.26 + i * 0.022, 0.024]}
          size={[i % 5 === 0 ? 0.013 : 0.007, 0.0008, 0.0008]}
          color="#4d6d67"
          radius={0}
        />
      ))}
      <ResearchGlassware type="erlenmeyer" scale={0.55} fillLevel={0} />
    </group>
  );
}
function TestTubeRack() {
  return (
    <group>
      {[0.01, 0.12].map((y) => (
        <Box
          key={y}
          at={[0, y, 0]}
          size={[0.34, 0.012, 0.12]}
          color="#c8a775"
        />
      ))}
      {[-0.16, 0.16].map((x) => (
        <Box
          key={x}
          at={[x, 0.067, 0]}
          size={[0.012, 0.12, 0.12]}
          color="#ba9566"
        />
      ))}
      {[-0.12, -0.04, 0.04, 0.12].map((x, i) => (
        <group key={x} position={[x, 0.012, 0]}>
          <ResearchGlassware
            type="test-tube"
            scale={0.8}
            fillLevel={i === 3 ? 0 : 0.24}
            liquidColor={["#87b4bf", "#d1b67e", "#bdcfb9"][i % 3]}
          />
        </group>
      ))}
    </group>
  );
}
function Pipettes() {
  return (
    <group>
      <Box at={[0, 0.012, 0]} size={[0.22, 0.025, 0.17]} color="#cad9d0" />
      <Rod from={[0, 0.02, -0.03]} to={[0, 0.3, -0.03]} radius={0.008} />
      <Box at={[0, 0.29, 0]} size={[0.23, 0.015, 0.1]} color="#66887e" />
      {[-0.07, 0, 0.07].map((x, i) => (
        <group key={x} position={[x, 0.16, 0.036]}>
          <mesh>
            <cylinderGeometry args={[0.013, 0.009, 0.17, 20]} />
            <meshStandardMaterial color="#f0f2e9" roughness={0.38} />
          </mesh>
          <mesh position={[0, -0.11, 0]}>
            <coneGeometry args={[0.008, 0.05, 16]} />
            <meshPhysicalMaterial {...glass} opacity={0.5} />
          </mesh>
          <mesh position={[0, 0.1, 0]}>
            <cylinderGeometry args={[0.018, 0.018, 0.022, 20]} />
            <meshStandardMaterial
              color={["#cfad51", "#7da28c", "#839db3"][i]}
            />
          </mesh>
          <Box
            at={[0, 0.014, 0.013]}
            size={[0.016, 0.03, 0.003]}
            color="#304847"
          />
        </group>
      ))}
    </group>
  );
}
function Sink() {
  const curve = useMemo(
    () =>
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0.02, -0.17),
        new THREE.Vector3(0, 0.3, -0.17),
        new THREE.Vector3(0, 0.33, -0.05),
        new THREE.Vector3(0, 0.24, 0.015),
      ]),
    [],
  );
  const geometry = useMemo(
    () => new THREE.TubeGeometry(curve, 32, 0.012, 12, false),
    [curve],
  );
  useEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <group>
      <Box
        at={[0, -0.02, 0]}
        size={[0.68, 0.02, 0.48]}
        color="#97a9a4"
        metalness={0.8}
      />
      <Box
        at={[0, -0.06, 0]}
        size={[0.53, 0.015, 0.34]}
        color="#536c69"
        metalness={0.5}
      />
      {[
        [-0.28, 0, 0],
        [0.28, 0, 0],
      ].map((p, i) => (
        <Box
          key={i}
          at={p as V}
          size={[0.02, 0.05, 0.37]}
          color="#afbfba"
          metalness={0.8}
        />
      ))}
      {[0.18, -0.18].map((z) => (
        <Box
          key={z}
          at={[0, 0, z]}
          size={[0.55, 0.05, 0.02]}
          color="#afbfba"
          metalness={0.8}
        />
      ))}
      <mesh geometry={geometry}>
        <meshStandardMaterial {...metal} />
      </mesh>
      <Knob at={[0.13, 0.035, -0.17]} radius={0.022} />
      <mesh position={[0, -0.049, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.025, 24]} />
        <meshStandardMaterial color="#243b3c" metalness={0.7} />
      </mesh>
    </group>
  );
}
function FumeHood() {
  return (
    <group>
      <Box at={[0, 0.73, -0.34]} size={[1.28, 1.4, 0.05]} color="#d6e1dc" />
      {[-0.65, 0.65].map((x) => (
        <Box
          key={x}
          at={[x, 0.72, 0]}
          size={[0.065, 1.45, 0.75]}
          color="#d8e4df"
        />
      ))}
      <Box at={[0, 1.46, 0]} size={[1.36, 0.18, 0.8]} color="#587c73" />
      <Box at={[0, 0.04, 0]} size={[1.29, 0.045, 0.78]} color="#3b5552" />
      <Box at={[0, 0.12, -0.3]} size={[1.16, 0.025, 0.015]} color="#63796f" />
      <Box at={[0, 1.31, -0.3]} size={[1.1, 0.012, 0.025]} color="#f1f1da" />
      <mesh position={[0, 1.01, 0.36]}>
        <boxGeometry args={[1.21, 0.69, 0.008]} />
        <meshPhysicalMaterial {...glass} opacity={0.1} />
      </mesh>
      <Rod from={[-0.57, 0.66, 0.38]} to={[0.57, 0.66, 0.38]} radius={0.015} />
      <Text position={[-0.23, 1.465, 0.411]} fontSize={0.042} color="#edf5ea">
        TỦ HÚT · FUME HOOD
      </Text>
      <Box
        at={[0.48, 1.46, 0.41]}
        size={[0.14, 0.065, 0.008]}
        color="#273e3d"
      />
      <Text position={[0.48, 1.465, 0.419]} fontSize={0.02} color="#a7d2bb">
        READY
      </Text>
      <mesh position={[0, 1.8, -0.13]}>
        <cylinderGeometry args={[0.16, 0.16, 0.58, 32]} />
        <meshStandardMaterial {...metal} />
      </mesh>
      <group position={[-0.26, 0.065, 0.02]}>
        <ResearchGlassware
          type="erlenmeyer"
          scale={1}
          fillLevel={0.22}
          liquidColor="#b0c9bc"
        />
      </group>
      <Bottle at={[0.23, 0.065, -0.08]} label="H₂O" color="#87a6a0" />
    </group>
  );
}
function Stool({ at }: { at: V }) {
  return (
    <group position={at}>
      <mesh position={[0, 0.58, 0]} castShadow>
        <cylinderGeometry args={[0.19, 0.185, 0.055, 40]} />
        <meshStandardMaterial color="#456e66" roughness={0.68} />
      </mesh>
      <mesh position={[0, 0.24, 0]}>
        <cylinderGeometry args={[0.14, 0.14, 0.016, 32, 1, true]} />
        <meshStandardMaterial {...metal} />
      </mesh>
      {[0, 1, 2, 3].map((i) => {
        const a = (i * Math.PI) / 2 + Math.PI / 4;
        return (
          <Rod
            key={i}
            from={[Math.sin(a) * 0.13, 0.55, Math.cos(a) * 0.13]}
            to={[Math.sin(a) * 0.2, 0.015, Math.cos(a) * 0.2]}
            radius={0.014}
          />
        );
      })}
    </group>
  );
}
function SafetyStation() {
  return (
    <group position={[-3.66, 0, -2.62]} rotation={[0, Math.PI / 2, 0]}>
      <Box at={[0, 0.85, 0]} size={[0.4, 0.36, 0.12]} color="#f1f4eb" />
      <Box at={[0, 0.85, 0.066]} size={[0.21, 0.055, 0.004]} color="#487d60" />
      <Box at={[0, 0.85, 0.068]} size={[0.055, 0.21, 0.004]} color="#487d60" />
      <Text position={[0, 1.1, 0.01]} fontSize={0.035} color="#426757">
        SƠ CỨU
      </Text>
      <group position={[0, -0.35, 0.11]}>
        <mesh castShadow>
          <cylinderGeometry args={[0.09, 0.09, 0.42, 32]} />
          <meshStandardMaterial
            color="#ab4438"
            metalness={0.2}
            roughness={0.4}
          />
        </mesh>
        <Box at={[0, 0, 0.09]} size={[0.11, 0.2, 0.004]} color="#e9e4d3" />
        <Rod
          from={[0, 0.21, 0]}
          to={[0.07, 0.24, 0]}
          radius={0.018}
          color="#303c3a"
        />
        <Rod
          from={[0.08, 0.18, 0]}
          to={[0.13, -0.15, 0.03]}
          radius={0.012}
          color="#303c3a"
        />
      </group>
    </group>
  );
}
function Floor() {
  const map = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 512;
    const x = c.getContext("2d")!;
    x.fillStyle = "#d5ddd8";
    x.fillRect(0, 0, 512, 512);
    x.strokeStyle = "#acbcb5";
    x.lineWidth = 3;
    x.strokeRect(1, 1, 510, 510);
    for (let i = 0; i < 2600; i++) {
      const n = (i * 7919) % 512,
        m = (i * 3571) % 512;
      x.fillStyle = i % 2 ? "#cbd5ce" : "#dce3dd";
      x.fillRect(n, m, 1.3, 1.3);
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(10, 10);
    t.anisotropy = 4;
    return t;
  }, []);
  useEffect(() => () => map.dispose(), [map]);
  return (
    <mesh
      rotation={[-Math.PI / 2, 0, 0]}
      position={[0, -1.055, 0]}
      receiveShadow
    >
      <planeGeometry args={[7.7, 6.4]} />
      <meshStandardMaterial map={map} roughness={0.77} />
    </mesh>
  );
}
function WindowWall() {
  return (
    <group position={[-3.8, 0.6, -0.4]} rotation={[0, Math.PI / 2, 0]}>
      <Box at={[0, 1.35, 0]} size={[4.4, 0.9, 0.15]} color="#f0f2ec" />
      <Box at={[0, -1.2, 0]} size={[4.4, 0.9, 0.15]} color="#e5ece5" />
      {[-2.08, 0, 2.08].map((x) => (
        <Box
          key={x}
          at={[x, 0.05, 0]}
          size={[0.055, 1.9, 0.12]}
          color="#f7f7ef"
        />
      ))}
      {[-0.89, 1].map((y) => (
        <Box key={y} at={[0, y, 0]} size={[4.2, 0.045, 0.15]} color="#f7f7ef" />
      ))}
      <mesh position={[0, 0.05, -0.04]}>
        <planeGeometry args={[4.1, 1.85]} />
        <meshBasicMaterial color="#c5deda" />
      </mesh>
      {[-1.3, -0.6, 0.8, 1.6].map((x, i) => (
        <Box
          key={x}
          at={[x, -0.38 - i * 0.03, -0.02]}
          size={[0.3, 0.65 + i * 0.12, 0.005]}
          color={i % 2 ? "#a6c5b5" : "#b3cdc0"}
        />
      ))}
      <Box at={[0, -0.93, 0.12]} size={[4.3, 0.04, 0.25]} color="#f0f1e8" />
      {Array.from({ length: 8 }, (_, i) => (
        <Box
          key={i}
          at={[0, 0.93 - i * 0.035, 0.09]}
          size={[4.14, 0.018, 0.05]}
          color="#dce4d8"
        />
      ))}
    </group>
  );
}

/** Enclosed daylight teaching laboratory; front worktop matches manipulation coordinates. */
function Lab3DRoom({
  onInspect,
  onOpenCabinet,
  cabinetOpen = false,
  overview = false,
}: {
  onInspect?: (item: RoomEquipment) => void;
  onOpenCabinet?: () => void;
  cabinetOpen?: boolean;
  overview?: boolean;
}) {
  return (
    <group>
      <StudioEnvironment />
      <ambientLight intensity={0.35} />
      <hemisphereLight args={["#e7f1ec", "#668078", 0.65]} />
      <directionalLight
        position={[-3, 4, 2]}
        intensity={2.3}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-4}
        shadow-camera-right={4}
        shadow-camera-top={4}
        shadow-camera-bottom={-4}
        shadow-normalBias={0.002}
        shadow-bias={-0.0001}
        shadow-radius={3}
      />
      <directionalLight
        position={[3, 2.5, -2]}
        intensity={1.1}
        color="#f3eddd"
      />
      <Floor />
      <WindowWall />
      <Box at={[-3.8, 0.7, -2.9]} size={[0.15, 3.5, 0.6]} color="#edf1e9" />
      <Box at={[-3.8, 0.7, 2.5]} size={[0.15, 3.5, 1.4]} color="#edf1e9" />
      <Box at={[0, 0.7, -3.2]} size={[7.7, 3.5, 0.13]} color="#edf1e9" />
      {!overview && (
        <>
          <Box at={[3.85, 0.7, 0]} size={[0.12, 3.5, 6.4]} color="#e5ece6" />
          <Box at={[0, 2.48, -0.6]} size={[7.7, 0.08, 5.4]} color="#edf1e9" />
        </>
      )}
      <Box at={[0, -0.94, -3.1]} size={[7.6, 0.15, 0.05]} color="#6e8980" />
      <Box at={[3.76, -0.94, 0]} size={[0.04, 0.15, 6.3]} color="#6e8980" />
      {!overview &&
        [-1.9, 1.7].map((x) => (
          <group key={x} position={[x, 2.39, -0.3]}>
            <Box at={[0, 0, 0]} size={[0.75, 0.045, 1.65]} color="#c4d1c7" />
            <mesh position={[0, -0.026, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <planeGeometry args={[0.65, 1.55]} />
              <meshBasicMaterial color="#f5f3dc" side={THREE.DoubleSide} />
            </mesh>
          </group>
        ))}
      {/* Wet and analytical zones run continuously along the back wall. */}
      {[-2.8, -1.8, -0.8, 0.2, 1.2, 2.2, 3.2].map((x, i) => (
        <Cabinet
          key={x}
          at={[x, -0.06, -2.63]}
          width={0.99}
          drawers={i === 2 || i === 4}
        />
      ))}
      <ShelfCabinet
        at={[-0.8, 1.14, -2.79]}
        onOpen={onOpenCabinet}
        open={cabinetOpen}
      />
      <Equipment id="sink" at={[-2.64, -0.035, -2.58]} onInspect={onInspect}>
        <Sink />
      </Equipment>
      <Equipment id="hood" at={[2.56, -0.04, -2.59]} onInspect={onInspect}>
        <FumeHood />
      </Equipment>
      <Equipment
        id="microscope"
        at={[0.55, -0.035, -2.45]}
        onInspect={onInspect}
      >
        <Microscope />
      </Equipment>
      <Equipment
        id="centrifuge"
        at={[1.15, -0.035, -2.51]}
        onInspect={onInspect}
      >
        <Box
          at={[0, 0.13, 0]}
          size={[0.42, 0.26, 0.4]}
          color="#e3e9e0"
          radius={0.04}
        />
        <mesh position={[0, 0.27, 0]}>
          <cylinderGeometry args={[0.17, 0.18, 0.025, 48]} />
          <meshStandardMaterial color="#8aa69a" roughness={0.22} />
        </mesh>
        <Box at={[0, 0.1, 0.204]} size={[0.22, 0.05, 0.008]} color="#243b3a" />
        <Text position={[0, 0.105, 0.21]} fontSize={0.026} color="#b6d1b5">
          0000 rpm
        </Text>
      </Equipment>
      {/* Drying rack and wash bottles by the sink. */}
      <group position={[-3.18, -0.02, -2.62]}>
        <Box at={[0, 0.12, 0]} size={[0.21, 0.24, 0.018]} color="#8caba0" />
        {[-0.06, 0, 0.06].map((x) => (
          <Rod
            key={x}
            from={[x, 0.16, 0]}
            to={[x, 0.21, 0.08]}
            radius={0.004}
          />
        ))}
        <Bottle at={[0.24, 0, 0]} color="#d1ded4" label="H₂O" scale={0.8} />
      </group>
      <SafetyStation />
      {/* Right wall: glazed storage with spare flasks and measuring cylinders. */}
      <group position={[3.62, 0.07, -0.8]} rotation={[0, -Math.PI / 2, 0]}>
        <Box at={[0, 0.4, -0.18]} size={[1.75, 1.35, 0.035]} color="#d2dfd6" />
        {[-0.27, 0.21, 0.69, 1.1].map((y) => (
          <Box
            key={y}
            at={[0, y, 0]}
            size={[1.8, 0.026, 0.42]}
            color="#5c7d71"
          />
        ))}
        {[-0.86, 0.86].map((x) => (
          <Box
            key={x}
            at={[x, 0.4, 0]}
            size={[0.035, 1.4, 0.42]}
            color="#6b8b7d"
          />
        ))}
        {[-0.64, -0.3, 0.08, 0.49].map((x, i) => (
          <group key={x} position={[x, 0.23, 0]}>
            <ResearchGlassware
              type={i % 2 ? "erlenmeyer" : "beaker"}
              fillLevel={0}
              scale={1.15}
            />
          </group>
        ))}
        {[-0.6, -0.3, 0, 0.3, 0.6].map((x) => (
          <Bottle
            key={x}
            at={[x, 0.71, 0]}
            label="H₂O"
            color="#c4d4c9"
            scale={0.9}
          />
        ))}
        <Text position={[0, 1.18, 0.02]} fontSize={0.05} color="#3e6151">
          DỤNG CỤ THỦY TINH
        </Text>
      </group>
      {/* The central station remains clear for two-hand manipulation. */}
      <Box
        at={[0, -0.081, 0.06]}
        size={[2.55, 0.05, 1.27]}
        color="#566f6b"
        metalness={0.12}
        roughness={0.31}
        radius={0.012}
      />
      <Box
        at={[0, -0.119, 0.06]}
        size={[2.57, 0.018, 1.28]}
        color="#95aaa0"
        metalness={0.5}
      />
      <Cabinet at={[-0.7, -0.14, 0.06]} width={1.05} drawers />
      <Cabinet at={[0.7, -0.14, 0.06]} width={1.05} />
      <Box at={[0, -0.11, 0.06]} size={[2.45, 0.055, 1.2]} color="#556e67" />
      {/* Porcelain tray holds the two active vessels. */}
      <Box
        at={[0, -0.058, 0.36]}
        size={[1.08, 0.008, 0.5]}
        color="#e7eade"
        roughness={0.56}
        radius={0.003}
      />
      {[-0.544, 0.544].map((x) => (
        <Box
          key={x}
          at={[x, -0.052, 0.36]}
          size={[0.006, 0.014, 0.5]}
          color="#d2dbd0"
          radius={0.002}
        />
      ))}
      {[0.108, 0.612].map((z) => (
        <Box
          key={z}
          at={[0, -0.052, z]}
          size={[1.09, 0.014, 0.006]}
          color="#d2dbd0"
          radius={0.002}
        />
      ))}
      <Text
        position={[0, -0.043, 0.59]}
        rotation={[-Math.PI / 2, 0, 0]}
        fontSize={0.012}
        color="#6a8070"
      >
        SIMLAB / REACTION STATION 01
      </Text>
      <Equipment
        id="balance"
        at={[-0.88, -0.05, 0.31]}
        rotate={0.15}
        onInspect={onInspect}
      >
        <Balance />
      </Equipment>
      <Equipment
        id="hotplate"
        at={[0.91, -0.05, 0.25]}
        rotate={-0.08}
        onInspect={onInspect}
      >
        <Hotplate />
      </Equipment>
      <Equipment
        id="burette"
        at={[-0.82, -0.05, -0.27]}
        rotate={0.2}
        onInspect={onInspect}
      >
        <Burette />
      </Equipment>
      <group position={[0.31, -0.05, -0.26]}>
        <TestTubeRack />
      </group>
      <Equipment id="pipettes" at={[0.87, -0.05, -0.28]} onInspect={onInspect}>
        <Pipettes />
      </Equipment>
      <group position={[-0.25, -0.05, -0.29]}>
        <Bottle at={[-0.1, 0, 0]} label="H₂O" color="#aec8c1" scale={0.76} />
        <Bottle at={[0.08, 0, 0]} label="NaCl" color="#b0a17c" scale={0.76} />
      </group>
      {/* Removed cap, glass stirring rod and watch glass. */}
      <mesh position={[-0.47, -0.036, 0.04]}>
        <cylinderGeometry args={[0.033, 0.033, 0.026, 40]} />
        <meshStandardMaterial color="#d5d9cc" roughness={0.5} />
      </mesh>
      <Rod
        from={[-0.2, -0.045, 0.04]}
        to={[0.18, -0.045, -0.01]}
        radius={0.003}
        color="#b9d3cb"
      />
      <mesh position={[0.62, -0.045, 0.06]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.068, 48]} />
        <meshPhysicalMaterial {...glass} opacity={0.4} />
      </mesh>
      <Stool at={[-1.62, -1.03, 0.92]} />
      <Stool at={[1.67, -1.03, 0.85]} />
      <Text position={[0.78, 2.02, -3.12]} fontSize={0.1} color="#31594d">
        PHÒNG THỰC HÀNH HÓA HỌC
      </Text>
      <Text position={[0.78, 1.84, -3.12]} fontSize={0.045} color="#779082">
        SIMLAB · OBSERVE / EXPERIMENT / UNDERSTAND
      </Text>
    </group>
  );
}

export default React.memo(Lab3DRoom);
