"use client";

/** Chemistry workspace: room navigation, vessel manipulation and an optional inspector. */

import React, {
  useRef,
  useState,
  useCallback,
  useMemo,
  MutableRefObject,
  useEffect,
  useLayoutEffect,
} from "react";
import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { constrainDesktopPose, desktopLabCommand, stepDesktopPose, type DesktopPose, type DesktopVesselCommand } from "@/lib/desktopLabControls";
import DesktopVesselControls from "./DesktopVesselControls";
import DesktopCameraControls from "./DesktopCameraControls";
import { OrbitControls } from "@react-three/drei";
import { phoneMarkerTracker } from "@/lib/phoneTracking";
import * as THREE from "three";

import { HandState, createHandState, SingleHandData } from "@/lib/handTracking";
import {
  Chemical,
  getChemicalById,
  chemicals as allChemicals,
  labChemicals,
} from "@/lib/chemicals";
import { normalizeChemicalFormula } from "@/components/ChemicalSelector";
import {
  getReaction,
  unverifiedReaction,
  ReactionResult,
  type ReactionConditions,
} from "@/lib/reactions";
import {
  ExperimentVideoLibrary,
  ReactionFloatingNote,
} from "@/components/ExperimentMedia";
import ReactionInfo from "@/components/ReactionInfo";
import { deviceSensors } from "@/lib/deviceSensors";
import {
  keepVesselAboveTable,
  WORKBENCH_SURFACE_Y,
  workbenchHandPose,
} from "@/lib/handWorkbench";
import {
  phoneBottlePose,
  phoneMotionFresh,
  controlledPourGate,
  controlledTransferAmount,
} from "@/lib/phoneControl";
import { useDeviceSensors } from "@/hooks/useDeviceSensors";

import Lab3DRoom, { ROOM_EQUIPMENT, type RoomEquipment } from "./Lab3DRoom";
import {
  chemistryCameraPreset,
  constrainChemistryCamera,
} from "@/lib/chemistryCamera";
import ResearchGlassware from "./ResearchGlassware";
import {
  vesselPourPose,
  POUR_DURATION,
  type PourMotion,
} from "@/lib/vesselMotion";
import Lab3DFullHandModel from "./Lab3DFullHandModel";
import { simulatorRestHandPoints } from "@/lib/simulatorHand";
import Lab3DAITeacher from "./Lab3DAITeacher";
import Lab3DAITutorVoice from "./Lab3DAITutorVoice";
import Lab3DReactionEffects from "./Lab3DReactionEffects";
import Lab3DHoldingHand from "./Lab3DHoldingHand";
import RealisticWaterStream from "./RealisticWaterStream";
import WebGLErrorBoundary from "./WebGLErrorBoundary";
import SceneLifecycle from "./SceneLifecycle";
import type { SceneStatus } from "@/lib/sceneHealth";
import Lab3DChemicalCabinetModal from "./Lab3DChemicalCabinetModal";
import { remoteSyncService } from "@/lib/remoteSyncService";
import {
  BookOpen,
  ArrowUpRight,
  FlaskConical,
  FlaskRound,
  TestTube,
  Lock,
  Layers,
  GraduationCap,
  X,
  DoorOpen,
  DoorClosed,
  ArrowDown,
  Hand,
  Droplets,
  RotateCcw,
  ZoomIn,
  Maximize2,
  Smartphone,
  Zap,
} from "lucide-react";
import {
  RealisticGlasswareMesh,
  GlasswareType,
  playLabSound,
  stopLabSound,
} from "./ChemistryRealisticModels";

interface Lab3DSceneProps {
  handStateRef: MutableRefObject<HandState>;
  chemicals?: Chemical[];
  subject?: string;
}

export interface InteractiveWorkbenchItem {
  id: string;
  type: GlasswareType;
  label: string;
  chemical: Chemical | null;
  liquidColor: string;
  fillLevel: number; // 0.0 to 1.0
  position: [number, number, number];
  defaultPosition: [number, number, number];
  heldBy: "left" | "right" | "user" | "phone" | null;
  tiltAngle: number;
  pitchAngle?: number;
  solidChemical?: Chemical | null; // Chất rắn dạng cục / thỏi kim loại / tinh thể nếu có
  reacted?: boolean;
  reactedKey?: string; // Khóa cặp chất đã phản ứng (tránh kích hoạt lặp khi rót liên tục)
}

// ─── Tìm phản ứng giữa chất mới thêm vào và các chất đang có trong cốc (cả lỏng lẫn rắn) ───
export function findReactionAgainst(
  incoming: Chemical,
  existing: Array<Chemical | null | undefined>,
  conditions: ReactionConditions = {},
): { reaction: ReactionResult; partner: Chemical } | null {
  let fallback: { reaction: ReactionResult; partner: Chemical } | null = null;
  for (const e of existing) {
    if (!e || e.id === incoming.id) continue;
    const rx =
      getReaction(incoming, e, conditions) ||
      getReaction(e, incoming, conditions);
    if (!rx) continue;
    if (rx.type !== "none") return { reaction: rx, partner: e };
    if (!fallback) fallback = { reaction: rx, partner: e };
  }
  return fallback;
}

// ─── Lấy màu hiển thị thực tế chuẩn xác ngoài đời thực trong phòng thí nghiệm ───
export function getDisplayLiquidColor(
  chem: Chemical | null | undefined,
  fallback: string = "#e0f2fe",
): string {
  if (!chem) return fallback;

  const id = chem.id.toLowerCase();

  // 1. Các hóa chất có MÀU ĐẶC TRƯNG NGOÀI ĐỜI THỰC:
  // Dung dịch Đồng(II) Sunfat / ion Cu2+: Xanh lam đậm đặc trưng
  if (id === "cuso4") return "#1686b5";
  if (id.includes("cucl2")) return "#4f9f88";
  // Thuốc tím KMnO4: Tím thẫm rất đậm đặc trưng
  if (id.includes("kmno4")) return "#581c87";
  // Dung dịch muối Sắt(III) (FeCl3, Fe(NO3)3): Vàng nâu / hổ phách
  if (
    id.includes("fecl3") ||
    id.includes("fe2(so4)3") ||
    id.includes("fe(no3)3")
  )
    return "#b45309";
  // Dung dịch muối Sắt(II) (FeSO4, FeCl2): Xanh lục nhạt
  if (id.includes("feso4") || id === "fecl2") return "#6ee7b7";
  // Kali Đicromat (K2Cr2O7): Da cam rực rỡ
  if (id.includes("k2cr2o7")) return "#ea580c";
  // Kali Cromat (K2CrO4): Vàng tươi
  if (id.includes("k2cro4")) return "#eab308";
  // Nước Brom (Br2): Nâu đỏ đậm
  if (id === "br2" || id.includes("bromine")) return "#991b1b";
  // Dung dịch Iot (I2): Tím / nâu sẫm
  if (id === "i2" || id.includes("iodine")) return "#7e22ce";
  // Chỉ thị quỳ tím trong nước: Tím hoa cà
  if (id.includes("quy_tim") || id.includes("litmus")) return "#7c3aed";
  // Chỉ thị Metyl da cam: Cam rực
  if (id.includes("metyl") || id.includes("methyl")) return "#ea580c";
  // Chỉ thị Phenolphthalein: Trong môi trường thường là DUNG DỊCH KHÔNG MÀU TRONG SUỐT!
  if (id.includes("phenol")) return "#e0f2fe";

  // 2. Kim loại rắn nguyên chất: Giữ màu kim loại
  if (id === "fe") return "#64748b"; // Xám ánh thép
  if (id === "cu") return "#c2410c"; // Đỏ cam ánh đồng
  if (id === "zn") return "#94a3b8"; // Xám bạc kẽm
  if (id === "al") return "#cbd5e1"; // Trắng bạc nhôm
  if (id === "mg") return "#e2e8f0"; // Trắng bạc magie

  // 3. Nếu là hóa chất có màu đặc thù khác khai báo trong database (không phải trắng/trong suốt)
  if (id === "cuso4") return "#1686b5";

  const rawColor = chem.liquidColor || chem.color || "";
  const isWhiteOrClear =
    !rawColor ||
    rawColor === "transparent" ||
    rawColor === "#ffffff" ||
    rawColor.includes("255,255,255") ||
    rawColor.includes("255, 255, 255");

  if (!isWhiteOrClear) {
    return rawColor;
  }

  // 4. TOÀN BỘ CÁC DUNG DỊCH KHÔNG MÀU NGOÀI ĐỜI THỰC:
  // Axit (HCl, H2SO4, HNO3, CH3COOH...), Bazơ (NaOH, KOH, Ba(OH)2, Ca(OH)2...), Muối tan (NaCl, BaCl2, AgNO3...)
  // Trong suốt như nước cất, phản chiếu ánh sáng pha lê phòng lab tự nhiên:
  return "#e0f2fe";
}

// ─── Chiều cao miệng bình theo từng loại ───
export function getVesselMouthHeight(type: GlasswareType): number {
  switch (type) {
    case "beaker":
      return 0.24;
    case "test-tube":
      return 0.26;
    case "round-flask":
      return 0.24;
    case "erlenmeyer":
      return 0.26;
    case "reagent-bottle":
      return 0.28;
    default:
      return 0.25;
  }
}

// ─── Biểu tượng dụng cụ trực quan ───
export function getVesselIcon(type: GlasswareType): React.ReactNode {
  switch (type) {
    case "reagent-bottle":
      return <FlaskConical className="w-3.5 h-3.5 text-sky-700" />;
    case "beaker":
      return <FlaskRound className="w-3.5 h-3.5 text-emerald-700" />;
    case "test-tube":
      return <TestTube className="w-3.5 h-3.5 text-indigo-700" />;
    case "round-flask":
      return <FlaskRound className="w-3.5 h-3.5 text-amber-700" />;
    case "erlenmeyer":
      return <FlaskConical className="w-3.5 h-3.5 text-teal-700" />;
    default:
      return <FlaskConical className="w-3.5 h-3.5 text-sky-700" />;
  }
}

// ─── Tạo Canvas Texture Độ Phân Giải Cao (1024x640) cho Tem Nhãn Lọ Hóa Chất ───
function labelTexture(
  title: string,
  name: string,
  detail: string,
  accent: string,
) {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 640;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#f8f8f0";
  ctx.fillRect(0, 0, 1024, 640);
  ctx.fillStyle = accent;
  ctx.fillRect(0, 0, 26, 640);
  ctx.strokeStyle = "#b4beb5";
  ctx.lineWidth = 3;
  ctx.strokeRect(42, 20, 960, 600);
  ctx.fillStyle = "#647368";
  ctx.font = "500 27px Arial";
  ctx.fillText("SIMLAB  /  RESEARCH & PRACTICE", 76, 78);
  ctx.fillStyle = "#243a32";
  ctx.font = title.length > 10 ? "bold 105px Arial" : "bold 172px Arial";
  ctx.fillText(title, 74, 267, 855);
  ctx.fillStyle = "#405c4f";
  ctx.font = "bold 50px Arial";
  ctx.fillText(name, 78, 328, 850);
  ctx.strokeStyle = "#c7cfc6";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(78, 378);
  ctx.lineTo(940, 378);
  ctx.stroke();
  ctx.fillStyle = "#67776c";
  ctx.font = "32px Arial";
  ctx.fillText(detail, 78, 444, 850);
  ctx.font = "24px Arial";
  ctx.fillText("MÔ PHỎNG GIÁO DỤC  ·  SIMLAB.EDU", 78, 552);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}
function createReagentLabelTexture(
  chemical: Chemical | null | undefined,
  fillLevel = 0,
) {
  return labelTexture(
    chemical ? normalizeChemicalFormula(chemical.formula) : "LỌ RỖNG",
    chemical?.name || "Lọ hóa chất",
    chemical
      ? `${chemical.state === "solid" ? "Chất rắn" : "Dung dịch"} · Mức chứa ${Math.round(fillLevel * 100)}%`
      : "Chọn hóa chất trong tủ",
    "#517461",
  );
}
function createBeakerLabelTexture(
  chemical: Chemical | null | undefined,
  fillLevel = 0,
  reacted = false,
) {
  return labelTexture(
    reacted
      ? "SAU PHẢN ỨNG"
      : chemical
        ? normalizeChemicalFormula(chemical.formula)
        : "CỐC RỖNG",
    reacted ? "Hỗn hợp trong cốc" : chemical?.name || "Cốc phản ứng",
    `Mức chứa ${Math.round(fillLevel * 100)}% · Xem quan sát trong bảng kết quả`,
    "#738681",
  );
}

// ─── 1. Dụng Cụ Thí Nghiệm Đồ Họa 3D Thuần Túy Kèm Hiệu Ứng Định Vị Hover / Grip Của Bàn Tay ───
function InteractiveVessel({
  item,
  isSelected,
  isTarget,
  isHovered,
  isCabinetModalOpen = false,
  isPhoneActive = false,
  dragMode = "move",
  onSelect,
  onDesktopStart,
  onDesktopPose,
  onDesktopEnd,
}: {
  item: InteractiveWorkbenchItem;
  isSelected: boolean;
  isTarget: boolean;
  isHovered: boolean;
  isCabinetModalOpen?: boolean;
  isPhoneActive?: boolean;
  dragMode?: "move" | "lift" | "tilt";
  onSelect: () => void;
  onDesktopStart: (id: string) => boolean;
  onDesktopPose: (id: string, pose: DesktopPose) => void;
  onDesktopEnd: () => void;
}) {
  const { camera, size, gl } = useThree();
  const drag = useRef<{id:number;x:number;y:number;pose:DesktopPose;plane:THREE.Plane;offset:THREE.Vector3;mode:"move"|"lift"|"tilt";scale:number}|null>(null);
  const finishDrag = () => { drag.current=null; gl.domElement.style.cursor="grab"; onDesktopEnd(); };
  useEffect(() => () => onDesktopEnd(), [onDesktopEnd]);
  useEffect(() => {
    const cancel = () => { if (drag.current) { drag.current=null; gl.domElement.style.cursor="default"; onDesktopEnd(); } };
    const canvas=gl.domElement;
    canvas.addEventListener("lostpointercapture",cancel);
    canvas.addEventListener("pointercancel",cancel);
    window.addEventListener("blur",cancel);
    return () => { canvas.removeEventListener("lostpointercapture",cancel); canvas.removeEventListener("pointercancel",cancel); window.removeEventListener("blur",cancel); };
  },[gl,onDesktopEnd]);
  const groupRef = useRef<THREE.Group>(null);
  const shadowRef = useRef<THREE.Mesh>(null);
  const contactTexture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext("2d")!;
    const gradient = ctx.createRadialGradient(64, 64, 10, 64, 64, 64);
    gradient.addColorStop(0, "rgba(31,49,40,0.45)");
    gradient.addColorStop(0.55, "rgba(31,49,40,0.19)");
    gradient.addColorStop(1, "rgba(31,49,40,0)");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(canvas);
  }, []);
  useEffect(() => () => contactTexture.dispose(), [contactTexture]);
  const isReagent = item.type === "reagent-bottle";
  const mouthH = getVesselMouthHeight(item.type);
  const gripY = 0.1; // Tâm eo bình (nơi bàn tay cầm nắm chuẩn ngoài đời)

  // Tem nhãn canvas độ phân giải cao (1024x640) dán trực tiếp trên thân vỏ bình (Không bay lơ lửng, không che chắn tầm nhìn)
  const labelFill = Math.round(item.fillLevel * 100) / 100;
  const labelTexture = useMemo(
    () =>
      isReagent
        ? createReagentLabelTexture(item.chemical, labelFill)
        : createBeakerLabelTexture(
            item.chemical || item.solidChemical,
            labelFill,
            item.reacted,
          ),
    [item.chemical, item.solidChemical, item.reacted, labelFill, isReagent],
  );
  useEffect(() => () => labelTexture.dispose(), [labelTexture]);

  // Cập nhật vị trí và góc quay trực tiếp lên Three.js Object3D mỗi frame (60fps mượt mà)
  useFrame(() => {
    if (groupRef.current) {
      // Khi quay quanh tâm eo bình [x, y + gripY, z], bình xoay chuẩn xác ngay trong lòng bàn tay
      groupRef.current.position.set(
        item.position[0],
        item.position[1] + gripY,
        item.position[2],
      );
      groupRef.current.rotation.set(item.pitchAngle || 0, 0, item.tiltAngle);
    }
    if (shadowRef.current) {
      // Bóng đổ tiếp xúc luôn nằm phẳng ngay ngắn trên mặt bàn (-0.058)
      shadowRef.current.position.set(
        item.position[0],
        item.defaultPosition[1] + 0.0003,
        item.position[2],
      );
      const height = Math.max(0, item.position[1] - item.defaultPosition[1]);
      (shadowRef.current.material as THREE.MeshBasicMaterial).opacity =
        Math.exp(-height * 12) * 0.8;
    }
  });

  return (
    <>
      <mesh ref={shadowRef} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.24, 0.24]} />
        <meshBasicMaterial
          map={contactTexture}
          transparent
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
      <group
        ref={groupRef}
        onPointerDown={(event: ThreeEvent<PointerEvent>) => {
          if (event.button !== 0 || isCabinetModalOpen || !onDesktopStart(item.id)) return;
          event.stopPropagation(); onSelect();
          gl.domElement.style.cursor="grabbing";
          const plane = new THREE.Plane(new THREE.Vector3(0,1,0),-item.position[1]);
          const point = event.ray.intersectPlane(plane,new THREE.Vector3()) || new THREE.Vector3(...item.position);
          const distance = camera.position.distanceTo(event.point);
          drag.current={id:event.pointerId,x:event.clientX,y:event.clientY,pose:{position:[...item.position],tilt:item.tiltAngle,pitch:item.pitchAngle||0},plane,offset:new THREE.Vector3(...item.position).sub(point),mode:event.shiftKey?"lift":event.altKey?"tilt":dragMode,scale:2*distance*Math.tan(48*Math.PI/360)/Math.max(1,size.height)};
          (event.target as Element & {setPointerCapture:(id:number)=>void}).setPointerCapture(event.pointerId);
        }}
        onPointerMove={(event: ThreeEvent<PointerEvent>) => {
          const active=drag.current;
          if(!active||active.id!==event.pointerId)return;
          event.stopPropagation();
          const pose:DesktopPose={position:[...active.pose.position],tilt:active.pose.tilt,pitch:active.pose.pitch};
          if(active.mode==="move"){
            const point=event.ray.intersectPlane(active.plane,new THREE.Vector3());
            if(!point)return;
            point.add(active.offset);pose.position[0]=point.x;pose.position[2]=point.z;
          } else if(active.mode==="lift") pose.position[1]-=(event.clientY-active.y)*active.scale;
          else pose.tilt-=(event.clientX-active.x)*.009;
          onDesktopPose(item.id,pose);
        }}
        onPointerUp={(event: ThreeEvent<PointerEvent>) => {
          if(!drag.current)return;
          event.stopPropagation();
          (event.target as Element & {releasePointerCapture:(id:number)=>void}).releasePointerCapture(event.pointerId);
          finishDrag();
        }}
        onPointerCancel={finishDrag}
        onPointerOver={() => { if (!drag.current) gl.domElement.style.cursor="grab"; }}
        onPointerOut={() => { if (!drag.current) gl.domElement.style.cursor="default"; }}
        onClick={(e) => {
          e.stopPropagation();
          onSelect();
        }}
      >
        {/* Toàn bộ mô hình được dịch xuống -gripY để đáy bình nằm đúng item.position[1] */}
        <group position={[0, -gripY, 0]}>
          {/* 1. Model 3D thủy tinh & chất lỏng/rắn chuẩn vật lý với mặt nước cân bằng trọng lực */}
          <ResearchGlassware
            type={item.type}
            fillLevel={item.fillLevel}
            liquidColor={item.liquidColor}
            tiltAngle={item.tiltAngle || 0}
            scale={1.22}
            isSolid={item.chemical?.state === "solid" || !!item.solidChemical}
            solidColor={
              item.chemical?.solidColor ||
              item.solidChemical?.solidColor ||
              (item.chemical?.id === "fe" || item.solidChemical?.id === "fe"
                ? "#64748b"
                : item.chemical?.id === "cu" || item.solidChemical?.id === "cu"
                  ? "#b45309"
                  : item.chemical?.id === "zn" ||
                      item.solidChemical?.id === "zn"
                    ? "#94a3b8"
                    : "#94a3b8")
            }
            solidType={
              item.chemical?.solidType ||
              item.solidChemical?.solidType ||
              "metal"
            }
          />

          {/* 2. Vòng tròn chỉ thị khi là đích rót dung dịch vào */}
          {isTarget && (
            <mesh
              position={[0, mouthH + 0.03, 0]}
              rotation={[-Math.PI / 2, 0, 0]}
            >
              <ringGeometry args={[0.086, 0.09, 64]} />
              <meshBasicMaterial
                color="#718d60"
                transparent
                opacity={0.7}
                side={THREE.DoubleSide}
              />
            </mesh>
          )}

          {/* 3. Chỉ báo trực quan Hover Target: Tay đang đưa tới gần bình */}
          {isHovered && !item.heldBy && (
            <mesh
              position={[0, mouthH + 0.04, 0]}
              rotation={[-Math.PI / 2, 0, 0]}
            >
              <ringGeometry args={[0.07, 0.1, 24]} />
              <meshBasicMaterial
                color="#38bdf8"
                transparent
                opacity={0.85}
                side={THREE.DoubleSide}
              />
            </mesh>
          )}

          {/* 4. Vòng hào quang phát sáng ở đế khi đang được chọn, đang cầm hoặc đang hover */}
          {(isSelected || item.heldBy || isHovered) && (
            <mesh position={[0, -0.008, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[0.09, 0.095, 64]} />
              <meshBasicMaterial
                color={
                  item.heldBy ? "#ac915b" : isHovered ? "#5f8a68" : "#789768"
                }
                transparent
                opacity={0.45}
                side={THREE.DoubleSide}
              />
            </mesh>
          )}

          {/* 5. Tem nhãn dán hóa chất chuẩn thực tế dán trực tiếp trên thân lọ (Sắc nét 1024x640, Đậm đà, Rõ ràng) */}
          {isReagent && (
            <mesh position={[0, 0.095, 0]}>
              <cylinderGeometry
                args={[0.0898, 0.0898, 0.08, 48, 1, true, -0.85, 1.7]}
              />
              <meshBasicMaterial map={labelTexture} toneMapped={false} />
            </mesh>
          )}

          {/* Nhãn in trên thân cốc trộn (Beaker Graduation & Frosted Spot) */}
          {item.type === "beaker" && (
            <mesh position={[0, 0.075, 0]}>
              <cylinderGeometry
                args={[0.0835, 0.0835, 0.07, 48, 1, true, -0.8, 1.6]}
              />
              <meshBasicMaterial
                map={labelTexture}
                toneMapped={false}
                transparent={true}
                opacity={0.96}
              />
            </mesh>
          )}

          {(item.heldBy === "phone" || item.heldBy === "user") && (
            <group position={[0, gripY, 0]}>
              <Lab3DHoldingHand showSleeve={false} scale={1} />
            </group>
          )}
        </group>
      </group>
    </>
  );
}

// ─── 2. Main 3D Canvas Content Orchestrator ───
interface SceneContentProps {
  dragMode: "move" | "lift" | "tilt";
  desktopMode: boolean;
  desktopDragging: boolean;
  onDesktopStart: (id: string) => boolean;
  onDesktopPose: (id: string, pose: DesktopPose) => void;
  onDesktopEnd: () => void;
  automaticPourRef: MutableRefObject<PourMotion | null>;
  handStateRef: MutableRefObject<HandState>;
  activeChemical: Chemical;
  setActiveChemical: (c: Chemical) => void;
  teacherMessage: string;
  setTeacherMessage: (msg: string) => void;
  teacherMode: "idle" | "speaking" | "warning" | "success" | "listening";
  setTeacherMode: (
    mode: "idle" | "speaking" | "warning" | "success" | "listening",
  ) => void;
  items: InteractiveWorkbenchItem[];
  setItems: React.Dispatch<React.SetStateAction<InteractiveWorkbenchItem[]>>;
  itemsRef: MutableRefObject<InteractiveWorkbenchItem[]>;
  selectedItemId: string;
  setSelectedItemId: (id: string) => void;
  pourState: {
    active: boolean;
    sourceId: string;
    targetId: string;
    from: [number, number, number];
    to: [number, number, number];
    color: string;
  } | null;
  setPourState: React.Dispatch<React.SetStateAction<any>>;
  reactionConditions: ReactionConditions;
  activeReaction: ReactionResult | null;
  setActiveReaction: (r: ReactionResult | null) => void;
  handleExecutePour: (sourceId: string, targetId?: string) => void;
  show3DTeacher?: boolean;
  isFixedCamera: boolean;
  isCabinetOpen: boolean;
  setIsCabinetOpen: React.Dispatch<React.SetStateAction<boolean>>;
  isCabinetModalOpen: boolean;
  setIsCabinetModalOpen: React.Dispatch<React.SetStateAction<boolean>>;
  onOpenCabinetGui: () => void;
  onSelectCabinetChemical: (chem: Chemical) => void;
  releaseCooldownRef: MutableRefObject<{
    itemId: string | null;
    until: number;
  }>;
  cabinetCooldownRef: MutableRefObject<number>;
  refChemical?: Chemical | null;
  reactionPosition: [number, number, number];
  setReactionPosition: React.Dispatch<
    React.SetStateAction<[number, number, number]>
  >;
  cameraPreset?: "closeup" | "pour" | "overview";
  cameraReset: number;
  onInspectEquipment: (equipment: RoomEquipment) => void;
  onHandHint?: (hint: { label: string; progress: number } | null) => void;
}

function SceneContent({
  dragMode,
  desktopMode,
  desktopDragging,
  onDesktopStart,
  onDesktopPose,
  onDesktopEnd,
  automaticPourRef,
  handStateRef,
  activeChemical,
  setActiveChemical,
  teacherMessage,
  setTeacherMessage,
  teacherMode,
  setTeacherMode,
  items,
  setItems,
  itemsRef,
  selectedItemId,
  setSelectedItemId,
  pourState,
  setPourState,
  reactionConditions,
  activeReaction,
  setActiveReaction,
  handleExecutePour,
  show3DTeacher = false,
  isFixedCamera = true,
  isCabinetOpen,
  setIsCabinetOpen,
  isCabinetModalOpen,
  setIsCabinetModalOpen,
  onOpenCabinetGui,
  onSelectCabinetChemical,
  releaseCooldownRef,
  cabinetCooldownRef,
  refChemical,
  reactionPosition,
  setReactionPosition,
  cameraPreset = "closeup",
  cameraReset,
  onInspectEquipment,
  onHandHint,
}: SceneContentProps) {
  const lastHintRef = useRef("");
  const { camera, gl, size } = useThree();
  const handPourHold = useRef<number | null>(null);
  const controlsRef = useRef<any>(null);
  const [hoveredItemId, setHoveredItemId] = useState<string | null>(null);
  const ungrabStartTimeRef = useRef<number | null>(null);
  const pinkyCabinetToggleRef = useRef<number>(0);
  const pinkyWasActiveRef = useRef<boolean>(false);
  const lastShakeTimeRef = useRef<number>(0);
  const phoneFeedbackRef = useRef(0);
  const lastItemsPublish = useRef(0);

  const cameraSettings = useMemo(
    () => chemistryCameraPreset(cameraPreset, size.width / size.height),
    [cameraPreset, size.width, size.height],
  );
  const cameraInitialized = useRef(false);
  const cameraMotion = useRef<{
    started: number;
    from: THREE.Vector3;
    targetFrom: THREE.Vector3;
    to: THREE.Vector3;
    targetTo: THREE.Vector3;
  } | null>(null);
  useLayoutEffect(() => {
    (camera as THREE.PerspectiveCamera).fov = cameraSettings.fov;
    camera.updateProjectionMatrix();
    const destination = new THREE.Vector3(...cameraSettings.position);
    const target = new THREE.Vector3(...cameraSettings.target);
    if (
      cameraInitialized.current &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      cameraMotion.current = {
        started: performance.now(),
        from: camera.position.clone(),
        to: destination,
        targetFrom: controlsRef.current?.target.clone() ?? target.clone(),
        targetTo: target,
      };
    } else {
      camera.position.copy(destination);
      camera.lookAt(target);
      controlsRef.current?.target.copy(target);
      controlsRef.current?.update();
    }
    cameraInitialized.current = true;
  }, [camera, cameraSettings, cameraReset]);

  // ─── Frame Update: Cầm Nắm Chuẩn Xác, Đặt Xuống & Rót Của 2 Bàn Tay (Camera Cố Định) ───
  useFrame((_, delta) => {
    if (cameraMotion.current) {
      const motion = cameraMotion.current;
      const t = Math.min(1, (performance.now() - motion.started) / 650);
      const eased = t * t * (3 - 2 * t);
      camera.position.lerpVectors(motion.from, motion.to, eased);
      controlsRef.current?.target.lerpVectors(
        motion.targetFrom,
        motion.targetTo,
        eased,
      );
      camera.lookAt(controlsRef.current?.target ?? motion.targetTo);
      if (t === 1) cameraMotion.current = null;
    }
    if (cameraPreset !== "overview")
      camera.position.set(
        ...constrainChemistryCamera(
          camera.position.toArray() as [number, number, number],
        ),
      );
    if (isCabinetModalOpen) {
      if (pourState && !automaticPourRef.current) setPourState(null);
      // Khi đang mở Tủ Hóa Chất VR: Dành trọn vẹn cử chỉ bàn tay cho GUI Thực Tế Ảo (Chỉ ngón, Ấn ngón, Phẩy tay cuộn)
      return;
    }

    const automatic = automaticPourRef.current;
    if (automatic) {
      const source = itemsRef.current.find((i) => i.id === automatic.sourceId),
        target = itemsRef.current.find((i) => i.id === automatic.targetId);
      if (source && target) {
        const pose = vesselPourPose(
          (performance.now() - automatic.started) / POUR_DURATION,
          automatic,
          target.position,
        );
        source.position = pose.position;
        source.tiltAngle = pose.tilt;
        source.fillLevel = automatic.sourceFill * (1 - pose.transferred);
        target.fillLevel = Math.min(
          0.9,
          automatic.targetFill +
            (automatic.targetFill > 0 ? 0.3 : 0.6) * pose.transferred,
        );
        if (pose.transferred > 0 && source.chemical?.state !== "solid")
          target.liquidColor =
            automatic.targetFill > 0
              ? automatic.targetColor
              : automatic.sourceColor;
        if (pourState) {
          pourState.from = pose.mouth;
          pourState.to = [
            target.position[0],
            target.position[1] + automatic.targetMouth,
            target.position[2],
          ];
          if (pourState.active !== pose.pouring)
            setPourState({ ...pourState, active: pose.pouring });
        }
        if (performance.now() - lastItemsPublish.current >= 50) {
          lastItemsPublish.current = performance.now();
          setItems([...itemsRef.current]);
        }
      }
      return;
    }
    const hs = handStateRef.current;
    const handsToCheck: { side: "right" | "left"; data: SingleHandData }[] = [];

    if (hs.rightHand?.detected)
      handsToCheck.push({ side: "right", data: hs.rightHand });
    if (hs.leftHand?.detected)
      handsToCheck.push({ side: "left", data: hs.leftHand });
    if (handsToCheck.length === 0 && hs.detected) {
      handsToCheck.push({ side: "right", data: hs });
    }

    const currentList = [...itemsRef.current];
    let stateChanged = false;
    let closestHoverItem: string | null = null;
    let minHoverDist = 0.2; // Tầm nhận diện hover rộng và mượt trên màn hình

    // 1. KIỂM TRA ĐIỆN THOẠI DI ĐỘNG CẢM BIẾN CON QUAY HỒI CHUYỂN
    const sensorData = deviceSensors.getData();
    const opticalPose =
      sensorData.trackingMode === "camera"
        ? phoneMarkerTracker.pose(
            currentList.find((it) => it.id === "bottle-reagent")
              ?.defaultPosition || [0, 0, 0.36],
            sensorData.trackingEpoch || "default",
          )
        : null;
    const isPhoneActive = Boolean(
      !desktopMode && sensorData.calibrated &&
        (sensorData.source === "remote" || sensorData.source === "local") &&
        phoneMotionFresh(sensorData.lastUpdated, Date.now()),
    );

    const bottle = currentList.find((it) => it.id === "bottle-reagent");
    const beaker = currentList.find((it) => it.id === "beaker-1");

    let controlledStreamActive = false;
    const transferControlled = (
      source: InteractiveWorkbenchItem,
      target: InteractiveWorkbenchItem,
      intensity: number,
      mouth: [number, number, number],
    ) => {
      const chemical = source.chemical;
      if (!chemical) return;
      const amount = controlledTransferAmount(
        source.fillLevel,
        target.fillLevel,
        delta,
        intensity,
      );
      if (amount <= 0) return;
      // Evaluate before replacing either chemical: otherwise the incoming reagent can mask its partner.
      const found = findReactionAgainst(
        chemical,
        [target.chemical, target.solidChemical],
        reactionConditions,
      );
      const unknownPartner = [target.chemical, target.solidChemical].find(
        (item) => item && item.id !== chemical.id,
      );
      if (!found && unknownPartner) {
        const unknownKey =
          "unknown:" + [chemical.id, unknownPartner.id].sort().join("+");
        if (target.reactedKey !== unknownKey) {
          target.reactedKey = unknownKey;
          setActiveReaction(unverifiedReaction(chemical, unknownPartner));
          setReactionPosition([...target.position]);
        }
      }
      const key = found
        ? [chemical.id, found.partner.id].sort().join("+") +
          ":" +
          JSON.stringify(reactionConditions)
        : undefined;
      const realReaction =
        found?.reaction.type !== "none" ? found?.reaction : null;
      const wasEmpty = !target.chemical && !target.solidChemical;
      if (chemical.state === "solid") target.solidChemical = chemical;
      else target.chemical = chemical;
      if (wasEmpty) {
        target.liquidColor = source.liquidColor;
        target.label = chemical.name;
      }
      if (found && key !== target.reactedKey) {
        target.reactedKey = key;
        setActiveReaction(found.reaction);
        setReactionPosition([...target.position]);
        if (realReaction) {
          const color = realReaction.effects.find(
            (effect) => effect.type === "color_change" && effect.targetColor,
          )?.targetColor;
          if (color) target.liquidColor = color;
          target.reacted = true;
          target.label = "Hỗn hợp sau phản ứng";
          setTeacherMode("success");
          setTeacherMessage(
            `${realReaction.equation}\n${realReaction.description}`,
          );
        }
      }
      source.fillLevel = Math.max(0, source.fillLevel - amount);
      target.fillLevel = Math.min(0.9, target.fillLevel + amount);
      const streamTo: [number, number, number] = [
        target.position[0],
        target.position[1] + getVesselMouthHeight(target.type),
        target.position[2],
      ];
      controlledStreamActive = true;
      if (!pourState?.active || pourState.sourceId !== source.id) {
        setPourState({
          active: true,
          sourceId: source.id,
          targetId: target.id,
          from: mouth,
          to: streamTo,
          color: source.liquidColor,
        });
      } else {
        pourState.from = mouth;
        pourState.to = streamTo;
      }
      if (source.fillLevel <= 0.001) {
        source.fillLevel = 0;
        source.chemical = null;
        source.label = "Lọ rỗng";
      }
      stateChanged = true;
    };
    let controlHint =
      desktopMode ? "Bàn thực hành đang dùng chuột & bàn phím · bấm Điều khiển bằng điện thoại trên điện thoại để nhận quyền"
      : !phoneMotionFresh(sensorData.lastUpdated, Date.now()) ? "Chưa có tín hiệu chuyển động mới · kiểm tra điện thoại đang mở bộ điều khiển"
      : !sensorData.calibrated ? "Đã ghép nối · chọn cách điều khiển và bật cảm biến trên điện thoại"
      : sensorData.trackingMode === "camera" && !opticalPose
        ? "Chưa thấy dấu trên điện thoại · bật webcam và hướng màn hình về camera"
        : "Chạm và kéo để đưa lọ lên phía trên cốc";
    let pourStage = desktopMode ? "desktop" : !isPhoneActive ? "calibrate" : "tracking";
    if (bottle && beaker) {
      if (
        isPhoneActive &&
        (sensorData.trackingMode !== "camera" || opticalPose)
      ) {
        bottle.heldBy = "phone";
        const pose = opticalPose
          ? {
              ...opticalPose,
              ...(sensorData.orientationTracked
                ? {
                    tilt: phoneBottlePose(sensorData, bottle.defaultPosition)
                      .tilt,
                    pitch: phoneBottlePose(sensorData, bottle.defaultPosition)
                      .pitch,
                  }
                : {}),
            }
          : phoneBottlePose(sensorData, bottle.defaultPosition);
        const blend = 1 - Math.exp(-18 * Math.max(0, delta));
        for (let axis = 0; axis < 3; axis++)
          bottle.position[axis] +=
            (pose.position[axis] - bottle.position[axis]) * blend;
        bottle.tiltAngle += (pose.tilt - bottle.tiltAngle) * blend;
        bottle.pitchAngle =
          (bottle.pitchAngle || 0) +
          (pose.pitch - (bottle.pitchAngle || 0)) * blend;
        bottle.position = keepVesselAboveTable(
          bottle.position,
          bottle.tiltAngle,
          bottle.pitchAngle,
          getVesselMouthHeight(bottle.type),
        );
        const gate = controlledPourGate({
          armed: sensorData.pourArmed,
          calibrated: sensorData.calibrated,
          fresh: true,
          shaking: sensorData.isShaking,
          position: bottle.position,
          tilt: bottle.tiltAngle,
          pitch: bottle.pitchAngle,
          receiver: beaker.position,
          sourceFill: bottle.fillLevel,
          targetFill: beaker.fillLevel,
        });
        controlHint = gate.hint;
        pourStage = gate.stage;
        if (gate.active)
          transferControlled(bottle, beaker, gate.intensity, gate.mouth);
        stateChanged = true;
      } else if (bottle.heldBy === "phone") {
        bottle.heldBy = null;
        bottle.position = keepVesselAboveTable(
          [bottle.position[0], WORKBENCH_SURFACE_Y + 0.002, bottle.position[2]],
          0,
          0,
          getVesselMouthHeight(bottle.type),
        );
        bottle.tiltAngle = 0;
        bottle.pitchAngle = 0;
        controlHint = "Mất tín hiệu · đã đặt lọ xuống và dừng rót";
        stateChanged = true;
      }
      if (
        remoteSyncService.getActiveRoomId() &&
        performance.now() - phoneFeedbackRef.current > 250
      ) {
        phoneFeedbackRef.current = performance.now();
        remoteSyncService.sendActionToPhone({
          type: "state",
          timestamp: Date.now(),
          bottleFill: bottle.fillLevel,
          beakerFill: beaker.fillLevel,
          chemicalFormula: bottle.chemical?.formula || "",
          chemicalName: bottle.chemical?.name || "Lọ rỗng",
          liquidColor: bottle.liquidColor,
          controlHint,
          cameraTracked: Boolean(opticalPose),
          inputMode: desktopMode ? "desktop" : "phone",
          pourStage,
        });
      }
    }

    // 2. CAMERA HAND AI:
    // Chuyên trách cử chỉ điều khiển phòng Lab:
    // - Dơ 3 ngón tay: Bật mic nói chuyện với Cô giáo Mai AI
    // - Dơ ngón út: Đóng / mở Tủ hóa chất
    // - Chỉ ngón trỏ: Chiếu tia laser trỏ chọn hóa chất
    const pinkyOnly = handsToCheck.some(
      ({ data }) =>
        data.isPinkyExtended &&
        !data.isMiddleExtended &&
        !data.isIndexExtended &&
        !data.isRingExtended,
    );
    if (pinkyOnly && !pinkyWasActiveRef.current) {
      if (!pinkyCabinetToggleRef.current)
        pinkyCabinetToggleRef.current = performance.now();
      if (performance.now() - pinkyCabinetToggleRef.current >= 700) {
        pinkyWasActiveRef.current = true;
        if (
          !isCabinetModalOpen &&
          !document.querySelector('[role="dialog"][aria-modal="true"]')
        )
          onOpenCabinetGui();
      }
    } else if (!pinkyOnly) {
      pinkyWasActiveRef.current = false;
      pinkyCabinetToggleRef.current = 0;
    }

    // Camera recognition has command authority only. Apparatus pose belongs to the paired phone.
    for (const data of [hs, hs.leftHand, hs.rightHand]) {
      if (data) {
        data.isHolding = false;
        data.heldObjectId = null;
      }
    }

    // Only mouse actions or the paired phone can pour; camera signs never acquire a vessel.
    if (!controlledStreamActive && pourState) setPourState(null);

    currentList.forEach((item) => {
      if (item.heldBy === "left" || item.heldBy === "right") {
        item.heldBy = null;
        item.position = [...item.defaultPosition];
        item.tiltAngle = 0;
        item.pitchAngle = 0;
        stateChanged = true;
      }
    });

    const hint = isPhoneActive
      ? controlHint
      : handsToCheck.length
        ? "Ngón út: mở tủ · Ngón trỏ: chọn mục · Dùng chuột/phím hoặc điện thoại để cầm bình"
        : "";
    if (hint !== lastHintRef.current) {
      lastHintRef.current = hint;
      onHandHint?.(
        hint ? { label: hint, progress: controlledStreamActive ? 1 : 0 } : null,
      );
    }

    if (hoveredItemId !== closestHoverItem) {
      setHoveredItemId(closestHoverItem);
    }

    if (stateChanged && performance.now() - lastItemsPublish.current >= 50) {
      lastItemsPublish.current = performance.now();
      setItems([...currentList]);
    }
  });

  return (
    <>
      <OrbitControls
        ref={controlsRef}
        makeDefault
        enabled={!desktopDragging && !isCabinetModalOpen}
        enablePan={false}
        enableZoom={cameraPreset !== "overview"}
        enableRotate={!isFixedCamera && cameraPreset !== "overview"}
        enableDamping
        dampingFactor={0.08}
        minDistance={cameraSettings.minDistance}
        maxDistance={cameraSettings.maxDistance}
        minPolarAngle={cameraSettings.minPolarAngle}
        maxPolarAngle={cameraSettings.maxPolarAngle}
        minAzimuthAngle={cameraSettings.minAzimuthAngle}
        maxAzimuthAngle={cameraSettings.maxAzimuthAngle}
        zoomSpeed={0.65}
        rotateSpeed={0.55}
      />
      <DesktopCameraControls enabled={!desktopDragging && !isCabinetModalOpen} allowRotate={!isFixedCamera} onStart={() => { cameraMotion.current = null; }} />
      <Lab3DRoom
        onInspect={onInspectEquipment}
        onOpenCabinet={onOpenCabinetGui}
        cabinetOpen={isCabinetOpen}
        overview={cameraPreset === "overview"}
      />

      {/* 5 Dụng cụ thí nghiệm trên bàn: Kèm hiệu ứng Hover & Proximity Guidance */}
      {items.map((it) => (
        <InteractiveVessel
          key={it.id}
          item={it}
          isSelected={selectedItemId === it.id}
          isTarget={pourState?.targetId === it.id}
          isHovered={hoveredItemId === it.id}
          isCabinetModalOpen={isCabinetModalOpen}
          isPhoneActive={it.heldBy === "phone"}
          dragMode={dragMode}
          onSelect={() => setSelectedItemId(it.id)}
          onDesktopStart={onDesktopStart}
          onDesktopPose={onDesktopPose}
          onDesktopEnd={onDesktopEnd}
        />
      ))}

      {/* Dòng nước chảy thực tế cong trọng lực từ miệng bình này sang bình khác */}
      {pourState && (
        <RealisticWaterStream
          from={pourState.from}
          to={pourState.to}
          color={pourState.color}
          active={pourState.active}
        />
      )}

      {/* Bàn tay 3D được hiển thị toàn cục ở page.tsx trên layer z-[60] (ở phía trước thanh Tab) */}
      <React.Suspense fallback={null}>
        <TrackedWorkbenchHands hand={handStateRef} items={itemsRef} />
      </React.Suspense>

      {/* Nhân vật Cô Giáo AI Đồng Hành 3D (Đứng bên phải bàn thí nghiệm Y = -0.48 trên sàn, đối diện học sinh) */}
      {show3DTeacher && (
        <Lab3DAITeacher
          position={[2.35, -0.48, 0.35]}
          rotation={[0, -0.62, 0]}
          scale={1.15}
          mode={teacherMode}
          message={teacherMessage}
        />
      )}

      {/* Hiệu ứng khói, tia lửa, kết tủa khi có phản ứng */}
      <Lab3DReactionEffects
        reaction={activeReaction}
        key={activeReaction?.equation}
        position={[
          items.find((it) => it.id === "beaker-1")?.position[0] ??
            reactionPosition[0],
          (items.find((it) => it.id === "beaker-1")?.position[1] ??
            reactionPosition[1]) + 0.002,
          items.find((it) => it.id === "beaker-1")?.position[2] ??
            reactionPosition[2],
        ]}
        vesselRadius={0.074}
        liquidHeight={
          0.01 + 0.225 * (items.find((it) => it.id === "beaker-1")?.fillLevel ?? 0.6)
        }
        active={!!activeReaction}
      />
    </>
  );
}

function TrackedWorkbenchHands({
  hand,
  items,
}: {
  hand: MutableRefObject<HandState>;
  items: MutableRefObject<InteractiveWorkbenchItem[]>;
}) {
  const idlePose = useMemo(simulatorRestHandPoints, []);
  const fallbackPose = useCallback(() =>
    items.current.some(item => item.heldBy === "phone" || item.heldBy === "user") ? null : idlePose,
  [items, idlePose]);
  return <Lab3DFullHandModel handStateRef={hand} workbench fallbackPose={fallbackPose} />;
}

// ─── Bảng cử chỉ tay (hiển thị trong hướng dẫn) ───
const GESTURE_GUIDE: { icon: string; name: string; action: string }[] = [
  {
    icon: "☝️",
    name: "Chỉ ngón trỏ",
    action: "Di chuyển con trỏ, trỏ vào nút / hóa chất để chọn",
  },
  {
    icon: "✌️",
    name: "Hai ngón hình chữ V",
    action: "Cuộn danh sách hóa chất; đưa tay lên hoặc xuống trong khung camera.",
  },
  { icon: "🤙", name: "Chỉ giơ ngón út", action: "Mở / đóng tủ hóa chất" },
  {
    icon: "📱",
    name: "Cầm và nghiêng dụng cụ",
    action: "Dùng điện thoại đã ghép hoặc chuột & bàn phím. Ký hiệu tay không cầm hay rót dụng cụ.",
  },
  {
    icon: "⌨️",
    name: "Tay mô phỏng khi tắt webcam",
    action: "Tay 3D vẫn hiện. Kéo chuột hoặc dùng phím mũi tên để di chuyển bình, Page Up để nâng, Q/E để nghiêng.",
  },
  {
    icon: "🤟",
    name: "Giơ 3 ngón tay",
    action: "Giữ để hỏi Cô giáo AI, hạ tay để gửi câu hỏi",
  },
  {
    icon: "👋",
    name: "Vẫy tay ngang (bật 'Phất tay')",
    action: "Chuyển môn Hóa / Lý / Sinh",
  },
];

// ─── Danh mục hóa chất ───
const CATEGORY_NAMES: Record<string, string> = {
  all: "Tất cả",
  acid: "Axit",
  base: "Bazơ",
  salt: "Muối",
  metal: "Kim loại",
  indicator: "Chỉ thị",
  organic: "Hữu cơ",
};

// ─── Exported Default Scene ───
export default function Lab3DScene({
  handStateRef,
  chemicals = [],
}: Lab3DSceneProps) {
  const fallbackRef = useRef<HandState>(createHandState());
  const actualHandRef = handStateRef || fallbackRef;
  // Canvas owns its renderer. Manually disposing it in an effect also destroys a live
  // renderer during React's effect replay or a hot refresh.
  const [sceneStatus, setSceneStatus] = useState<SceneStatus>("loading");
  const [sceneKey, setSceneKey] = useState(0);
  const sceneFailure = useCallback(() => setSceneStatus("error"), []);
  const retryScene = () => {
    setSceneStatus("loading");
    setSceneKey((value) => value + 1);
  };

  const initialChem = useMemo(() => {
    return getChemicalById("cuso4") || allChemicals[0];
  }, []);

  const [activeChemical, setActiveChemical] = useState<Chemical>(() => {
    return getChemicalById("cuso4") || allChemicals[0];
  });

  const [teacherMode, setTeacherMode] = useState<
    "idle" | "speaking" | "warning" | "success" | "listening"
  >("speaking");
  const [teacherMessage, setTeacherMessage] = useState(
    "Bàn thực hành có một lọ CuSO₄ và cốc phản ứng rỗng. Dùng chuột kéo bình hoặc các nút điều khiển bên dưới. Bấm Rót để thêm chất vào cốc, rồi mở tủ chọn chất thứ hai. Camera và điện thoại là tùy chọn.",
  );
  const [isTeacherGuideOpen, setIsTeacherGuideOpen] = useState(false);
  const [show3DTeacher, setShow3DTeacher] = useState(false);
  const [isFixedCamera, setIsFixedCamera] = useState(false);
  const [desktopMode, setDesktopMode] = useState(true);
  const [dragMode,setDragMode] = useState<"move"|"lift"|"tilt">("move");
  const [desktopDragging, setDesktopDragging] = useState(false);
  const viewportRef = useRef<HTMLDivElement>(null);
  const [inspectorOpen, setInspectorOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [cameraReset, setCameraReset] = useState(0);
  const [inspectedEquipment, setInspectedEquipment] =
    useState<RoomEquipment | null>(null);
  const inspectEquipment = useCallback((equipment: RoomEquipment) => {
    setInspectedEquipment(equipment);
    setChemPanel("controls");
    setInspectorOpen(true);
  }, []);
  const resetCamera = () => {
    setCameraPreset("closeup");
    setCameraReset((v) => v + 1);
  };
  const [cameraPreset, setCameraPreset] = useState<
    "closeup" | "pour" | "overview"
  >("closeup");

  const [chemPanel, setChemPanel] = useState<"controls" | "guide" | "result">(
    "controls",
  );
  const [showReactionDetail, setShowReactionDetail] = useState(false);
  const [conditionMode, setConditionMode] = useState("room");
  const reactionConditions = useMemo<ReactionConditions>(
    () => ({
      heated: conditionMode.includes("heat"),
      concentrated: conditionMode.includes("concentrated"),
      ignited: conditionMode === "ignited",
    }),
    [conditionMode],
  );
  const reactionDialogRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!showReactionDetail) return;
    const previous = document.activeElement as HTMLElement | null;
    reactionDialogRef.current
      ?.querySelector<HTMLButtonElement>("button")
      ?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setShowReactionDetail(false);
      }
      if (e.key !== "Tab") return;
      const nodes = reactionDialogRef.current?.querySelectorAll<HTMLElement>(
        'button:not(:disabled), a[href], input:not(:disabled), [tabindex="0"]',
      );
      if (!nodes?.length) return;
      const first = nodes[0],
        last = nodes[nodes.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      previous?.focus();
    };
  }, [showReactionDetail]);

  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [showGestureGuide, setShowGestureGuide] = useState(false);
  const [handHint, setHandHint] = useState<{
    label: string;
    progress: number;
  } | null>(null);
  const [isCabinetOpen, setIsCabinetOpen] = useState(false);
  const [isCabinetModalOpen, setIsCabinetModalOpen] = useState(false);
  const openCabinet = useCallback(() => {
    setIsCabinetOpen(true);
    setIsCabinetModalOpen(true);
  }, []);
  useEffect(() => {
    if (!expanded) return;
    const exit = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !document.querySelector('dialog[open],[role="dialog"][aria-modal="true"]')) setExpanded(false);
    };
    window.addEventListener("keydown", exit);
    return () => window.removeEventListener("keydown", exit);
  }, [expanded]);

  const releaseCooldownRef = useRef<{ itemId: string | null; until: number }>({
    itemId: null,
    until: 0,
  });
  const cabinetCooldownRef = useRef<number>(0);

  const [selectedItemId, setSelectedItemId] =
    useState<string>("bottle-reagent");

  const { lastUpdated: phoneLastUpdated } = useDeviceSensors(150);
  const isPhoneConnected = Boolean(
    phoneLastUpdated && Date.now() - phoneLastUpdated < 4000,
  );

  const naoh = useMemo(() => getChemicalById("naoh"), []);
  const fe = useMemo(() => getChemicalById("fe"), []);
  const baoh2 = useMemo(() => getChemicalById("ba(oh)2"), []);
  const hcl = useMemo(() => getChemicalById("hcl"), []);

  // ─── Đúng 2 dụng cụ trên bàn: 1 lọ/dụng cụ lấy từ tủ ra (trái) + 1 cốc trộn phản ứng rỗng (phải) ───
  const [items, setItems] = useState<InteractiveWorkbenchItem[]>([
    {
      id: "bottle-reagent",
      type: "reagent-bottle",
      label: `${initialChem.name} (${initialChem.formula})`,
      chemical: initialChem,
      liquidColor: getDisplayLiquidColor(initialChem),
      fillLevel: 0.65,
      position: [-0.32, -0.0533, 0.36],
      defaultPosition: [-0.32, -0.0533, 0.36],
      heldBy: null,
      tiltAngle: 0,
    },
    {
      id: "beaker-1",
      type: "beaker",
      label: "Cốc Trộn Phản Ứng (Rỗng)",
      chemical: null, // Ban đầu LUÔN RỖNG 100% để sẵn sàng nhận chất hòa trộn
      solidChemical: null,
      liquidColor: "transparent",
      fillLevel: 0, // 0% rỗng hoàn toàn
      position: [0.32, -0.0533, 0.36],
      defaultPosition: [0.32, -0.0533, 0.36],
      heldBy: null,
      tiltAngle: 0,
    },
  ]);

  const itemsRef = useRef<InteractiveWorkbenchItem[]>(items);
  itemsRef.current = items;

  // ─── Xác định hóa chất tham chiếu (CHỈ KHI ĐÃ ĐƯỢC RÓT VÀO CỐC TRỘN PHẢN ỨNG beaker-1) ───
  const refChemical = useMemo(() => {
    // Chỉ kích hoạt gợi ý phản ứng khi Cốc phản ứng (beaker-1) thực sự ĐÃ ĐƯỢC RÓT HÓA CHẤT VÀO (fillLevel > 0.05)
    // Khi người dùng chỉ mới lấy hóa chất ra lọ mà CHƯA ĐỔ VÀO CỐC, TUYỆT ĐỐI KHÔNG kích hoạt gợi ý phản ứng!
    const beaker = items.find((it) => it.id === "beaker-1");
    if (
      beaker &&
      (beaker.chemical || beaker.solidChemical) &&
      (beaker.fillLevel || 0) > 0.05
    ) {
      return beaker.chemical || beaker.solidChemical;
    }
    return null;
  }, [items]);

  // Handler chọn hóa chất từ Tủ Hóa Chất (GUI hoặc kệ 3D) -> Đặt ngay lên bàn thí nghiệm
  const handleSelectChemicalFromCabinet = useCallback((chem: Chemical) => {
    if (pourActiveRef.current) return;
    cabinetCooldownRef.current = performance.now() + 3500;
    playLabSound("pick");
    setActiveChemical(chem);

    // Đồng bộ 2 chiều sang điện thoại di động
    remoteSyncService.sendActionToPhone({
      type: "select_chemical",
      chemicalId: chem.id,
      chemicalName: chem.name,
      chemicalFormula: chem.formula,
      liquidColor: getDisplayLiquidColor(chem, "#2563eb"),
      timestamp: Date.now(),
    });

    // Hóa chất lấy từ tủ LUÔN nạp vào bình bên trái (bottle-reagent), KHÔNG bao giờ nạp vào cốc trộn (beaker-1)
    const targetId = "bottle-reagent";

    setSelectedItemId(targetId);
    setTeacherMode("speaking");
    setTeacherMessage(
      `Đã nạp ${chem.name} (${chem.formula}) vào lọ. Dùng chuột hoặc bàn phím để di chuyển, nâng và nghiêng; bấm Rót hoặc phím P để rót vào cốc. Điện thoại là cách điều khiển bổ sung.`,
    );
    setItems((prev) =>
      prev.map((it) =>
        it.id === targetId
          ? {
              ...it,
              chemical: chem,
              liquidColor: getDisplayLiquidColor(chem, "#2563eb"),
              label: chem.name,
              fillLevel: chem.state === "solid" ? 0.35 : 0.65,
              position: [...it.defaultPosition] as [number, number, number],
              heldBy: null,
              tiltAngle: 0,
              pitchAngle: 0,
            }
          : it,
      ),
    );
  }, []);

  // Đồng bộ chọn hóa chất từ màn hình điều khiển điện thoại di động
  useEffect(() => {
    const handleRemoteSelect = (e: Event) => {
      const detail = (
        e as CustomEvent<{ chemicalId?: string; chemicalName?: string }>
      ).detail;
      if (!detail?.chemicalId) return;
      const chem =
        allChemicals.find((c) => c.id === detail.chemicalId) ||
        getChemicalById(detail.chemicalId);
      if (chem) {
        handleSelectChemicalFromCabinet(chem);
      }
    };
    window.addEventListener("remote-select-chemical", handleRemoteSelect);
    return () =>
      window.removeEventListener("remote-select-chemical", handleRemoteSelect);
  }, [handleSelectChemicalFromCabinet]);

  // Trạng thái dòng chảy rót nước (Realistic Water Stream)
  const [pourState, setPourState] = useState<{
    active: boolean;
    sourceId: string;
    targetId: string;
    from: [number, number, number];
    to: [number, number, number];
    color: string;
  } | null>(null);

  // Bật/tắt âm thanh rót nước
  useEffect(() => {
    if (pourState?.active) {
      playLabSound("bubbles", true);
    } else {
      stopLabSound("bubbles");
    }
  }, [pourState?.active]);

  const pourActiveRef = useRef(false);
  const automaticPourRef = useRef<PourMotion | null>(null);
  const pourTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cancelAutomaticPour = useCallback(() => {
    if (pourTimerRef.current) clearTimeout(pourTimerRef.current);
    pourTimerRef.current = null;
    automaticPourRef.current = null;
    pourActiveRef.current = false;
  }, []);
  useEffect(() => () => cancelAutomaticPour(), [cancelAutomaticPour]);
  const [activeReaction, setActiveReaction] = useState<ReactionResult | null>(
    null,
  );
  const [reactionPosition, setReactionPosition] = useState<
    [number, number, number]
  >([0.0, -0.06, 0.25]);

  // ─── Thao tác Rót từ nguồn sang đích (Tự động di chuyển & nghiêng rót như thật) ───
  const handleExecutePour = useCallback(
    (sourceId: string, targetId?: string) => {
      const currentList = itemsRef.current;
      const source = currentList.find((it) => it.id === sourceId);
      if (!source || source.fillLevel <= 0.05 || !source.chemical) return;
      if (pourActiveRef.current) return;
      pourActiveRef.current = true;

      let target = targetId
        ? currentList.find((it) => it.id === targetId)
        : null;
      if (!target) {
        const others = currentList.filter((it) => it.id !== sourceId);
        let minDist = Infinity;
        others.forEach((o) => {
          const d = Math.hypot(
            source.position[0] - o.position[0],
            source.position[2] - o.position[2],
          );
          if (d < minDist) {
            minDist = d;
            target = o;
          }
        });
      }

      if (!target || target.id === source.id || target.fillLevel >= 0.9) {
        pourActiveRef.current = false;
        return;
      }

      const mouthHSource = getVesselMouthHeight(source.type);
      const mouthHTarget = getVesselMouthHeight(target.type);

      const streamFrom: [number, number, number] = [
        source.position[0],
        source.position[1] + mouthHSource,
        source.position[2],
      ];
      const streamTo: [number, number, number] = [
        target.position[0],
        target.position[1] + mouthHTarget,
        target.position[2],
      ];
      const targetInitialFill = target.fillLevel;
      automaticPourRef.current = {
        started: performance.now(),
        sourceId: source.id,
        targetId: target.id,
        start: [...source.position],
        sourceFill: source.fillLevel,
        targetFill: targetInitialFill,
        sourceMouth: mouthHSource,
        targetMouth: mouthHTarget,
        sourceColor: source.liquidColor,
        targetColor: target.liquidColor,
      };
      setItems((prev) =>
        prev.map((it) =>
          it.id === source.id ? { ...it, heldBy: "user" } : it,
        ),
      );
      const streamColor =
        source.liquidColor || source.chemical?.color || "#94a3b8";
      setPourState({
        active: false,
        sourceId: source.id,
        targetId: target.id,
        from: streamFrom,
        to: streamTo,
        color: streamColor,
      });

      // 3. Sau 1.4s: Thực thi phản ứng hóa học hoặc trộn dung dịch, sau đó trả bình về bàn
      pourTimerRef.current = setTimeout(() => {
        const sChem = source.chemical;
        if (!sChem) {
          cancelAutomaticPour();
          setPourState(null);
          return;
        }
        const latest =
          itemsRef.current.find((it) => it.id === target!.id) || target!;
        const tLiquid = latest.chemical;
        const tSolid = latest.solidChemical;
        const sIsSolid = sChem.state === "solid";
        const wasEmpty = !tLiquid && !tSolid;

        // Phản ứng được xét với TẤT CẢ chất đang có trong cốc (cả lỏng lẫn rắn)
        const found = findReactionAgainst(
          sChem,
          [tLiquid, tSolid],
          reactionConditions,
        );
        const unknownPartner = [tLiquid, tSolid].find(
          (item) => item && item.id !== sChem.id,
        );
        if (!found && unknownPartner)
          setActiveReaction(unverifiedReaction(sChem, unknownPartner));
        const reactionResult = found?.reaction ?? null;
        const realReaction =
          reactionResult && reactionResult.type !== "none"
            ? reactionResult
            : null;
        const effectColor = realReaction?.effects.find(
          (e) => e.type === "color_change" && e.targetColor,
        )?.targetColor;
        const consumesSolid = Boolean(
          realReaction?.effects.some((e) => e.type === "dissolve"),
        );
        const pairKey = found
          ? [sChem.id, found.partner.id].sort().join("+")
          : undefined;

        if (reactionResult) {
          setActiveReaction(reactionResult);
          setReactionPosition([
            latest.position[0],
            latest.position[1],
            latest.position[2],
          ]);
          if (realReaction) {
            setTeacherMode(
              realReaction.type === "combustion" ? "warning" : "success",
            );
            setTeacherMessage(
              `Phản ứng hóa học xảy ra!\n${realReaction.equation}\nHiện tượng: ${realReaction.description}`,
            );

          } else {
            setTeacherMode("speaking");
            setTeacherMessage(
              `${sChem.name} và ${found!.partner.name} không phản ứng ở điều kiện thường.\n${reactionResult.description}`,
            );
          }
        } else if (wasEmpty) {
          setTeacherMode("speaking");
          setTeacherMessage(
            sIsSolid
              ? `Đã cho chất rắn ${sChem.name} vào ${latest.label}. Lọ đã rỗng — mở Tủ Hóa Chất, chọn chất thứ hai rồi bấm "Rót vào cốc" để tạo phản ứng nhé!`
              : `Đã rót dung dịch ${sChem.name} vào ${latest.label}. Lọ đã rỗng — mở Tủ Hóa Chất, chọn chất thứ hai rồi bấm "Rót vào cốc" để tạo phản ứng nhé!`,
          );
        } else {
          setTeacherMode("speaking");
          setTeacherMessage(
            `Đã thêm ${sChem.name} vào ${latest.label}. Hai chất này không có phản ứng đáng kể trong điều kiện thường.`,
          );
        }

        setItems((prev) =>
          prev.map((it) => {
            if (it.id === target!.id) {
              const nextSolid = consumesSolid
                ? null
                : sIsSolid
                  ? sChem
                  : (it.solidChemical ?? null);
              const nextLiquid = sIsSolid ? it.chemical : sChem;
              return {
                ...it,
                chemical: nextLiquid,
                solidChemical: nextSolid,
                fillLevel: wasEmpty
                  ? sIsSolid
                    ? 0.35
                    : 0.6
                  : Math.min(0.9, targetInitialFill + (sIsSolid ? 0.1 : 0.3)),
                liquidColor:
                  effectColor ||
                  (wasEmpty && !sIsSolid
                    ? source.liquidColor || getDisplayLiquidColor(sChem)
                    : it.liquidColor),
                label: realReaction
                  ? `Sản phẩm: ${realReaction.equation}`
                  : wasEmpty
                    ? sChem.name
                    : `${it.label}`,
                reacted: !!realReaction || it.reacted,
                reactedKey: pairKey ?? it.reactedKey,
              };
            }
            if (it.id === source.id) {
              return {
                ...it,
                chemical: null,
                solidChemical: null,
                fillLevel: 0,
                liquidColor: "transparent",
                label: "Lọ rỗng (Đã đổ hết)",
                position: [...it.defaultPosition] as [number, number, number],
                tiltAngle: 0,
                heldBy: null,
              };
            }
            return it;
          }),
        );

        cancelAutomaticPour();
        setPourState(null);
      }, POUR_DURATION);
    },
    [
      setTeacherMessage,
      setTeacherMode,
      cancelAutomaticPour,
      reactionConditions,
    ],
  );

  // ─── Tích hợp Cảm biến Con quay hồi chuyển & Cảm biến Gia tốc Điện thoại ───
  // ─── Lắng nghe phản hồi rung & âm thanh nền từ cảm biến điện thoại ───
  useEffect(() => {
    let lastShakeTime = 0;

    const unsubscribe = deviceSensors.subscribe((sensor) => {
      const now = Date.now();
      if (sensor.isShaking && now - lastShakeTime > 2000) {
        lastShakeTime = now;
        playLabSound("bubbles");
        deviceSensors.triggerHaptic([40, 60, 40]);
      }
    });

    return () => unsubscribe();
  }, []);

  // Rửa sạch hoặc Nạp đầy lại 1 dụng cụ
  const handleCleanItem = useCallback(
    (id: string) => {
      playLabSound("place");
      if (id === "bottle-reagent") {
        remoteSyncService.sendActionToPhone({
          type: "refill",
          timestamp: Date.now(),
        });
        setItems((prev) =>
          prev.map((it) => {
            if (it.id !== id) return it;
            const chem = it.chemical || activeChemical;
            return {
              ...it,
              fillLevel: chem ? (chem.state === "solid" ? 0.35 : 0.65) : 0.65,
              chemical: chem,
              label: chem ? chem.name : "Lọ hóa chất",
              tiltAngle: 0,
              pitchAngle: 0,
            };
          }),
        );
      } else {
        remoteSyncService.sendActionToPhone({
          type: "clean",
          timestamp: Date.now(),
        });
        setItems((prev) =>
          prev.map((it) =>
            it.id === id
              ? {
                  ...it,
                  fillLevel: 0,
                  chemical: null,
                  solidChemical: null,
                  reacted: false,
                  reactedKey: undefined,
                  liquidColor: "transparent",
                  label: "Cốc Trộn Phản Ứng (Rỗng)",
                  tiltAngle: 0,
                  pitchAngle: 0,
                }
              : it,
          ),
        );
      }
      setActiveReaction(null);
    },
    [activeChemical],
  );

  // Rửa sạch toàn bộ cốc phản ứng & làm mới trộn lại từ đầu
  const handleResetWorkbench = useCallback(() => {
    cancelAutomaticPour();
    playLabSound("place");
    setActiveReaction(null);
    setPourState(null);
    setSelectedItemId("bottle-reagent");

    // Đồng bộ 2 chiều sang điện thoại di động
    remoteSyncService.sendActionToPhone({
      type: "clean",
      timestamp: Date.now(),
    });

    setItems((prev) =>
      prev.map((it) => {
        if (it.id === "beaker-1") {
          return {
            ...it,
            chemical: null,
            solidChemical: null,
            reacted: false,
            reactedKey: undefined,
            fillLevel: 0,
            liquidColor: "transparent",
            label: "Cốc Trộn Phản Ứng (Rỗng)",
            heldBy: null,
            tiltAngle: 0,
            pitchAngle: 0,
            position: [...it.defaultPosition] as [number, number, number],
          };
        }
        if (it.id === "bottle-reagent") {
          const chem = it.chemical || activeChemical;
          return {
            ...it,
            chemical: chem,
            label: chem ? chem.name : "Lọ hóa chất",
            fillLevel: chem ? (chem.state === "solid" ? 0.35 : 0.65) : 0.65,
            heldBy: null,
            tiltAngle: 0,
            pitchAngle: 0,
            position: [...it.defaultPosition] as [number, number, number],
          };
        }
        return {
          ...it,
          heldBy: null,
          tiltAngle: 0,
          pitchAngle: 0,
          position: [...it.defaultPosition] as [number, number, number],
        };
      }),
    );
    setTeacherMode("speaking");
    setTeacherMessage(
      "Đã rửa sạch cốc phản ứng và nạp đầy lại bình hóa chất! Em có thể tiếp tục thực hiện thí nghiệm.",
    );
  }, [activeChemical, setTeacherMessage, setTeacherMode, cancelAutomaticPour]);

  // Lắng nghe sự kiện toàn cục reset bàn thí nghiệm
  useEffect(() => {
    const handleCleanEvent = () => handleResetWorkbench();
    window.addEventListener("clean-workbench", handleCleanEvent);
    return () =>
      window.removeEventListener("clean-workbench", handleCleanEvent);
  }, [handleResetWorkbench]);

  // Đặt 1 dụng cụ xuống mặt bàn
  const handleReleaseItem = useCallback((id: string) => {
    playLabSound("place");
    releaseCooldownRef.current = { itemId: id, until: performance.now() + 800 };
    setItems((prev) =>
      prev.map((it) =>
        it.id === id
          ? {
              ...it,
              heldBy: null,
              position: [...it.defaultPosition] as [number, number, number],
              tiltAngle: 0,
              pitchAngle: 0,
            }
          : it,
      ),
    );
    setPourState(null);
  }, []);

  // Đặt lại vị trí ban đầu
  const handleResetPosition = useCallback((id: string) => {
    playLabSound("place");
    setItems((prev) =>
      prev.map((it) =>
        it.id === id
          ? {
              ...it,
              heldBy: null,
              position: [...it.defaultPosition] as [number, number, number],
              tiltAngle: 0,
            }
          : it,
      ),
    );
  }, []);

  const validChemicals = labChemicals;

  const displayedChemicals = useMemo(() => {
    let list = validChemicals;
    if (selectedCategory !== "all") {
      list = list.filter((c) => c.category === selectedCategory);
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      list = list.filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          c.formula.toLowerCase().includes(q),
      );
    }
    return list;
  }, [validChemicals, selectedCategory, searchQuery]);

  const bottleItem = items.find((it) => it.id === "bottle-reagent");
  const beakerItem = items.find((it) => it.id === "beaker-1");
  const canPour = Boolean(
    bottleItem?.chemical &&
      (bottleItem?.fillLevel ?? 0) > 0.05 &&
      !pourState &&
      (beakerItem?.fillLevel ?? 0) < 0.9,
  );
  const canMix = Boolean(beakerItem?.chemical && beakerItem?.solidChemical);

  const handleMixBeaker = useCallback(() => {
    const bk = itemsRef.current.find((it) => it.id === "beaker-1");
    if (!bk?.chemical || !bk.solidChemical) return;
    const rx =
      getReaction(bk.chemical, bk.solidChemical, reactionConditions) ||
      getReaction(bk.solidChemical, bk.chemical, reactionConditions);
    playLabSound("bubbles");
    if (rx) {
      setActiveReaction(rx);
      setReactionPosition([bk.position[0], bk.position[1], bk.position[2]]);
      setTeacherMode(
        rx.type === "combustion"
          ? "warning"
          : rx.type === "none"
            ? "speaking"
            : "success",
      );
      setTeacherMessage(`${rx.equation}\n${rx.description}`);
    }
  }, [itemsRef, reactionConditions]);

  const handleDesktopStart = useCallback((id: string) => {
    if (pourActiveRef.current || isCabinetModalOpen || showReactionDetail) return false;
    setDesktopMode(true); setSelectedItemId(id); setDesktopDragging(true);
    itemsRef.current = itemsRef.current.map((item) => item.id === id ? {...item, heldBy: "user" as const} : item);
    setItems([...itemsRef.current]);
    return true;
  }, [isCabinetModalOpen, showReactionDetail]);
  const handleDesktopEnd = useCallback(() => setDesktopDragging(false), []);
  const handleDesktopPose = useCallback((id: string, pose: DesktopPose) => {
    if (pourActiveRef.current || isCabinetModalOpen || showReactionDetail) return;
    const current = itemsRef.current.find((item) => item.id === id);
    if (!current) return;
    const obstacles = itemsRef.current.filter((item) => item.id !== id).map((item) => ({position:item.position,height:getVesselMouthHeight(item.type)}));
    const next = constrainDesktopPose(pose, getVesselMouthHeight(current.type), obstacles);
    setDesktopMode(true);
    itemsRef.current = itemsRef.current.map((item) => item.id === id ? {...item,position:next.position,tiltAngle:next.tilt,pitchAngle:next.pitch,heldBy:"user" as const} : item);
    setItems([...itemsRef.current]);
  }, [isCabinetModalOpen, showReactionDetail]);
  const desktopStep = useCallback((action: DesktopVesselCommand, fine=false) => {
    if (pourActiveRef.current || isCabinetModalOpen || showReactionDetail) return;
    const item = itemsRef.current.find((entry) => entry.id === selectedItemId);
    if (!item) return;
    const obstacles = itemsRef.current.filter((entry) => entry.id !== item.id).map((entry) => ({position:entry.position,height:getVesselMouthHeight(entry.type)}));
    const pose = stepDesktopPose({position:item.position,tilt:item.tiltAngle,pitch:item.pitchAngle||0},action,getVesselMouthHeight(item.type),obstacles,fine);
    handleDesktopPose(item.id,pose);
    if (action === "place") {
      itemsRef.current = itemsRef.current.map(entry => entry.id === item.id ? { ...entry, heldBy: null } : entry);
      setItems([...itemsRef.current]);
    }
  }, [selectedItemId,handleDesktopPose,isCabinetModalOpen,showReactionDetail]);
  const takeDesktopControl = useCallback(() => {
    setDesktopMode(true);
    itemsRef.current = itemsRef.current.map((item) => item.heldBy === "phone" ? {...item,heldBy:"user" as const} : item);
    setItems([...itemsRef.current]);
  }, []);
  useEffect(() => {
    const phone = () => {
      setDesktopMode(false); setDesktopDragging(false);
      itemsRef.current = itemsRef.current.map((item) => item.heldBy === "user" ? {...item,heldBy:null} : item);
      setItems([...itemsRef.current]);
    };
    window.addEventListener("open-remote-pairing",phone);
    window.addEventListener("open-phone-tracking-camera",phone);
    const mode = (event: Event) => { if ((event as CustomEvent<{mode:string}>).detail?.mode === "phone") phone(); };
    window.addEventListener("lab-input-mode",mode);
    return () => {
      window.removeEventListener("open-remote-pairing",phone);
      window.removeEventListener("open-phone-tracking-camera",phone);
      window.removeEventListener("lab-input-mode",mode);
    };
  }, []);
  const desktopKey = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const target=event.target as HTMLElement;
    if(target !== event.currentTarget && target.tagName !== "CANVAS")return;
    const command=desktopLabCommand(event,{modalOpen:Boolean(document.querySelector('dialog[open],[role="dialog"][aria-modal="true"]'))});
    if(!command||command.type==="camera")return;
    if(pourActiveRef.current&&command.type!=="home")return;
    event.preventDefault();event.stopPropagation();
    if(command.type==="vessel")desktopStep(command.action,event.shiftKey);
    if(command.type==="select")setSelectedItemId(command.index===0?"bottle-reagent":"beaker-1");
    if(command.type==="cabinet")openCabinet();
    if(command.type==="home")resetCamera();
    if(command.type==="pour"&&!event.repeat){takeDesktopControl();handleExecutePour("bottle-reagent","beaker-1");}
  };
  const selectedVessel=items.find((item)=>item.id===selectedItemId)||items[0];

  return (
    <div
      className={`studio-bench chemistry-bench chemistry-room-workspace ${inspectorOpen ? "is-inspector-open" : ""} ${expanded ? "is-expanded" : ""}`}
    >
      <section
        className="studio-stage-column"
        aria-label="Bàn thực hành Hóa học"
      >
        <div className="studio-stage-topline room-toolbar">
          <div className="room-toolbar-title">
            <span
              className={`studio-status-dot ${pourState ? "is-running" : ""}`}
            />
            <h1>Phòng thí nghiệm Hóa học</h1>
            <span>{pourState ? "Đang rót…" : "Bàn thực hành 01"}</span>
          </div>
          <div
            className="room-view-switch"
            role="group"
            aria-label="Góc nhìn phòng lab"
          >
            {(
              [
                { id: "closeup", label: "Bàn thực hành" },
                { id: "pour", label: "Cận cảnh" },
                { id: "overview", label: "Toàn phòng" },
              ] as const
            ).map((view) => (
              <button
                key={view.id}
                aria-pressed={cameraPreset === view.id}
                onClick={() => {
                  setCameraPreset(view.id);
                  setCameraReset((v) => v + 1);
                }}
              >
                {view.label}
              </button>
            ))}
          </div>
          <div className="room-toolbar-actions">
            <ExperimentVideoLibrary />
            <select
              aria-label="Điều kiện phản ứng"
              value={conditionMode}
              onChange={(event) => {
                setConditionMode(event.target.value);
                setActiveReaction(null);
              }}
            >
              <option value="room">Nhiệt độ phòng · axit loãng</option>
              <option value="heated">Đun nóng</option>
              <option value="concentrated">Axit đặc</option>
              <option value="concentrated-heated">Axit đặc, đun nóng</option>
              <option value="ignited">Có mồi phản ứng</option>
            </select>
            <button
              onClick={resetCamera}
              title="Trở về bàn thực hành"
              aria-label="Đặt lại góc nhìn"
            >
              <RotateCcw size={16} />
            </button>
            <button
              onClick={() => setExpanded((v) => !v)}
              aria-pressed={expanded}
              title={expanded ? "Thoát mở rộng (Esc)" : "Mở rộng vùng 3D"}
              aria-label={expanded ? "Thoát mở rộng" : "Mở rộng vùng 3D"}
            >
              <Maximize2 size={16} />
            </button>
            <button
              className="room-inspector-toggle"
              aria-label="Dụng cụ và hướng dẫn"
              aria-expanded={inspectorOpen}
              aria-controls="room-inspector"
              onClick={() => setInspectorOpen((v) => !v)}
            >
              <BookOpen size={16} />
              <span>Dụng cụ & hướng dẫn</span>
            </button>
          </div>
        </div>
        <div className="studio-canvas" ref={viewportRef} tabIndex={0} role="region" aria-label="Không gian thí nghiệm 3D" data-keyboard-workspace="chemistry"
          onKeyDown={desktopKey}
          onPointerDownCapture={(event) => { if ((event.target as HTMLElement).tagName === "CANVAS") event.currentTarget.focus({preventScroll:true}); }}
        >
          <WebGLErrorBoundary
            key={sceneKey}
            onError={sceneFailure}
            fallback={<></>}
          >
            <Canvas
              camera={{
                position: [0.58, 0.7, 1.73],
                fov: 48,
                near: 0.015,
                far: 40,
              }}
              shadows={{ type: THREE.PCFShadowMap }}
              dpr={[1, 1.5]}
              gl={{
                antialias: true,
                alpha: false,
                powerPreference: "default",
                localClippingEnabled: true,
                toneMapping: THREE.ACESFilmicToneMapping,
                toneMappingExposure: 0.95,
              }}
            >
              <color attach="background" args={["#eef1e8"]} />
              <SceneLifecycle onStatus={setSceneStatus} />
              <React.Suspense fallback={null}>
                <SceneContent
                  desktopMode={desktopMode}
                  dragMode={dragMode}
                  desktopDragging={desktopDragging}
                  onDesktopStart={handleDesktopStart}
                  onDesktopPose={handleDesktopPose}
                  onDesktopEnd={handleDesktopEnd}
                  automaticPourRef={automaticPourRef}
                  handStateRef={actualHandRef}
                  activeChemical={activeChemical}
                  setActiveChemical={setActiveChemical}
                  teacherMessage={teacherMessage}
                  setTeacherMessage={setTeacherMessage}
                  teacherMode={teacherMode}
                  setTeacherMode={setTeacherMode}
                  items={items}
                  setItems={setItems}
                  itemsRef={itemsRef}
                  selectedItemId={selectedItemId}
                  setSelectedItemId={setSelectedItemId}
                  pourState={pourState}
                  setPourState={setPourState}
                  reactionConditions={reactionConditions}
                  activeReaction={activeReaction}
                  setActiveReaction={setActiveReaction}
                  handleExecutePour={handleExecutePour}
                  show3DTeacher={show3DTeacher}
                  isFixedCamera={isFixedCamera}
                  isCabinetOpen={isCabinetOpen}
                  setIsCabinetOpen={setIsCabinetOpen}
                  isCabinetModalOpen={isCabinetModalOpen}
                  setIsCabinetModalOpen={setIsCabinetModalOpen}
                  onOpenCabinetGui={openCabinet}
                  onSelectCabinetChemical={handleSelectChemicalFromCabinet}
                  releaseCooldownRef={releaseCooldownRef}
                  cabinetCooldownRef={cabinetCooldownRef}
                  refChemical={refChemical}
                  reactionPosition={reactionPosition}
                  setReactionPosition={setReactionPosition}
                  cameraPreset={cameraPreset}
                  cameraReset={cameraReset}
                  onInspectEquipment={inspectEquipment}
                  onHandHint={setHandHint}
                />
              </React.Suspense>
            </Canvas>
          </WebGLErrorBoundary>
          {sceneStatus !== "ready" && (
            <div
              className="studio-scene-state"
              role={sceneStatus === "error" ? "alert" : "status"}
            >
              {sceneStatus === "loading" ? (
                <>
                  <span className="studio-scene-spinner" />
                  <strong>Đang mở phòng thí nghiệm…</strong>
                  <p>Chuẩn bị không gian và dụng cụ 3D.</p>
                </>
              ) : (
                <>
                  <FlaskConical size={27} />
                  <strong>Chưa hiển thị được phòng 3D</strong>
                  <p>
                    Hãy thử tải lại vùng thực hành. Hóa chất và kết quả đang có
                    được giữ trong phiên này.
                  </p>
                  <button onClick={retryScene}>
                    <RotateCcw size={16} /> Tải lại phòng 3D
                  </button>
                </>
              )}
            </div>
          )}
          {activeReaction && (
            <ReactionFloatingNote
              key={activeReaction.equation}
              reaction={activeReaction}
              onDetails={() => setShowReactionDetail(true)}
            />
          )}
          <div className="studio-canvas-caption">
            {handHint
              ? handHint.label
              : cameraPreset === "overview"
                ? "Toàn bộ bố trí phòng · Chọn Bàn thực hành hoặc Cận cảnh để thao tác"
                : "Kéo để nhìn quanh · Cuộn để thu phóng · Nhấp thiết bị để tìm hiểu"}
          </div>
        </div>
        <DesktopVesselControls selectedId={selectedItemId} onSelect={setSelectedItemId} onCommand={(action)=>desktopStep(action)} disabled={!!automaticPourRef.current} phoneMode={!desktopMode} onDesktop={takeDesktopControl} onPhone={()=>window.dispatchEvent(new CustomEvent("open-remote-pairing"))} position={selectedVessel.position} tilt={selectedVessel.tiltAngle} dragMode={dragMode} onDragMode={setDragMode}/>
        <div className="studio-transport">
          <button
            className="studio-primary"
            onClick={() => {
              takeDesktopControl();
              setCameraPreset("pour");
              handleExecutePour("bottle-reagent", "beaker-1");
            }}
            disabled={!canPour}
          >
            <Droplets size={16} />
            {pourState
              ? "Đang rót…"
              : `Rót ${bottleItem?.chemical?.formula || "vào cốc"}`}
          </button>
          <button disabled={!!pourState} onClick={openCabinet}>
            <Layers size={16} />
            Chọn hóa chất
          </button>
          <button onClick={handleResetWorkbench}>
            <RotateCcw size={16} />
            Làm sạch bàn
          </button>
        </div>
        <div className="studio-readings">
          {[bottleItem, beakerItem].map((it, i) => (
            <div key={i}>
              <span>{i === 0 ? "Lọ hóa chất" : "Cốc phản ứng"}</span>
              <strong style={{ fontSize: 18 }}>
                {it?.reacted
                  ? "Hỗn hợp sau phản ứng"
                  : it?.chemical?.formula || "Trống"}
                {it?.solidChemical ? ` + ${it.solidChemical.formula}` : ""}
              </strong>
              <span>
                {Math.round((it?.fillLevel || 0) * 100)}% dung tích mô hình
              </span>
            </div>
          ))}
          <div>
            <span>Kết quả quan sát</span>
            <strong style={{ fontSize: 17 }}>
              {activeReaction?.unverified
                ? "Chưa có dữ liệu"
                : activeReaction?.pendingConditions
                  ? "Chưa đủ điều kiện"
                  : activeReaction
                    ? "Có kết quả"
                    : "Chưa phản ứng"}
            </strong>
            {activeReaction && (
              <button
                className="chemistry-result-link"
                onClick={() => {
                  setChemPanel("result");
                  setInspectorOpen(true);
                }}
              >
                Xem phân tích →
              </button>
            )}
          </div>
        </div>
        {activeReaction && (
          <p className="studio-result-status" role="status">
            {activeReaction.equation}
          </p>
        )}
      </section>
      <aside
        id="room-inspector"
        className="studio-panel chemistry-controls"
        hidden={!inspectorOpen}
      >
        <header className="room-inspector-header">
          <strong>Góc thực hành</strong>
          <button
            aria-label="Thu gọn bảng dụng cụ"
            onClick={() => setInspectorOpen(false)}
          >
            <X size={17} />
          </button>
        </header>
        <div
          className="studio-panel-tabs"
          role="tablist"
          aria-label="Nội dung thực hành Hóa học"
        >
          {(
            [
              { id: "controls", label: "Dụng cụ" },
              { id: "guide", label: "Hướng dẫn" },
              { id: "result", label: "Kết quả" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              role="tab"
              id={`chem-tab-${tab.id}`}
              aria-controls="chem-inspector"
              aria-selected={chemPanel === tab.id}
              tabIndex={chemPanel === tab.id ? 0 : -1}
              onKeyDown={(e) => {
                if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key))
                  return;
                e.preventDefault();
                const tabs = ["controls", "guide", "result"] as const;
                const current = tabs.indexOf(chemPanel);
                const next =
                  e.key === "Home"
                    ? 0
                    : e.key === "End"
                      ? 2
                      : (current + (e.key === "ArrowRight" ? 1 : 2)) % 3;
                setChemPanel(tabs[next]);
                document.getElementById(`chem-tab-${tabs[next]}`)?.focus();
              }}
              onClick={() => setChemPanel(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <div
          className="studio-panel-content"
          id="chem-inspector"
          role="tabpanel"
          aria-labelledby={`chem-tab-${chemPanel}`}
        >
          {chemPanel === "controls" && (
            <>
              {inspectedEquipment ? (
                <div className="room-equipment-detail">
                  <span className="studio-kicker">THIẾT BỊ TRONG PHÒNG</span>
                  <h2>{inspectedEquipment.name}</h2>
                  <p>{inspectedEquipment.purpose}</p>
                  <small>{inspectedEquipment.detail}</small>
                  <button onClick={() => setInspectedEquipment(null)}>
                    Về dụng cụ đang dùng
                  </button>
                </div>
              ) : (
                <>
                  <p className="studio-kicker">HAI DỤNG CỤ ĐANG DÙNG</p>
                  <h2>Chọn chất. Rót. Quan sát.</h2>
                  <p>
                    Giữ chất trong cốc khi thay lọ để thử phản ứng tiếp theo.
                  </p>
                </>
              )}
              {[bottleItem, beakerItem].map((it, i) => (
                <div className="chemistry-stock" key={i}>
                  <span>
                    {i === 0 ? "01 · LỌ HÓA CHẤT" : "02 · CỐC PHẢN ỨNG"}
                  </span>
                  <strong>
                    {it?.reacted
                      ? "Hỗn hợp sau phản ứng"
                      : it?.chemical?.name || "Chưa có hóa chất"}
                  </strong>
                  <small>
                    {it?.solidChemical
                      ? `Chất thứ hai: ${it.solidChemical.name}`
                      : i === 0
                        ? "Chọn hóa chất từ tủ để thay nội dung lọ."
                        : "Giữ nội dung cốc để thêm chất tiếp theo."}
                  </small>
                  <div className="chemistry-stock-progress">
                    <span style={{ width: `${(it?.fillLevel || 0) * 100}%` }} />
                  </div>
                </div>
              ))}
              <div className="chemistry-actions">
                <button
                  className="studio-primary"
                  disabled={!!pourState}
                  onClick={openCabinet}
                >
                  <Layers size={15} />
                  Mở tủ hóa chất · {validChemicals.length} chất
                </button>
                <button
                  onClick={handleMixBeaker}
                  disabled={!canMix || !!pourState}
                >
                  <Zap size={15} />
                  Khuấy trộn cốc
                </button>
                <button
                  disabled={!!pourState}
                  onClick={() => handleCleanItem("bottle-reagent")}
                >
                  <RotateCcw size={15} />
                  Nạp lại lọ hiện tại
                </button>
              </div>
              <h3>Tìm hiểu thiết bị trong phòng</h3>
              <div className="room-equipment-list">
                {ROOM_EQUIPMENT.map((item) => (
                  <button
                    key={item.id}
                    onClick={() => inspectEquipment(item)}
                    aria-pressed={inspectedEquipment?.id === item.id}
                  >
                    {item.name}
                    <ArrowUpRight size={13} />
                  </button>
                ))}
              </div>
              <h3>Góc quan sát</h3>
              <div className="chemistry-views">
                {(
                  [
                    { id: "closeup", label: "Bàn thực hành" },
                    { id: "pour", label: "Cận cảnh" },
                    { id: "overview", label: "Toàn phòng" },
                  ] as const
                ).map((cam) => (
                  <button
                    key={cam.id}
                    aria-pressed={cameraPreset === cam.id}
                    onClick={() => setCameraPreset(cam.id)}
                  >
                    {cam.label}
                  </button>
                ))}
              </div>
              <label className="studio-check">
                <input
                  type="checkbox"
                  checked={!isFixedCamera}
                  onChange={(e) => setIsFixedCamera(!e.target.checked)}
                />
                Cho phép xoay góc nhìn
              </label>
              <p className="studio-footnote">
                Mức chứa được biểu thị theo %. Mô phỏng minh họa hiện tượng theo
                cặp chất; chưa tính nồng độ, lượng dư hoặc cân bằng của hỗn hợp
                nhiều chất.
              </p>
            </>
          )}
          {chemPanel === "guide" && (
            <>
              <p className="studio-kicker">QUY TRÌNH THỰC HÀNH</p>
              <h2>Quan sát trước, giải thích sau.</h2>
              <ol className="studio-procedure">
                <li>Mở tủ và chọn hóa chất thứ nhất.</li>
                <li>Bấm Rót để cho chất vào cốc phản ứng.</li>
                <li>Chọn chất thứ hai từ tủ, giữ nguyên nội dung cốc.</li>
                <li>Rót thêm và quan sát màu, kết tủa hoặc khí.</li>
                <li>Mở Kết quả để đối chiếu phương trình và hiện tượng.</li>
              </ol>
              <h3>Gợi ý để bắt đầu</h3>
              <p>
                Đồng(II) sunfat và natri hydroxide tạo kết tủa xanh. Có thể thử
                thêm sắt với đồng(II) sunfat hoặc dung dịch acid với base.
              </p>
              <h3>Chuột và bàn phím</h3>
              <p>Kéo bình để di chuyển; Shift + kéo để nhấc/hạ; Alt + kéo để nghiêng. Nhấp vùng 3D rồi dùng phím 1/2 chọn dụng cụ, mũi tên di chuyển, PageUp/PageDown nâng/hạ, Q/E nghiêng, R giữ thẳng, 0 đặt xuống. Bấm Rót hoặc phím P để rót; C mở tủ.</p>
              <h3>Điều khiển bằng tay</h3>
              {GESTURE_GUIDE.slice(0, 6).map((g) => (
                <p key={g.name} className="studio-footnote">
                  <strong>{g.name}:</strong> {g.action}
                </p>
              ))}
              <p className="studio-footnote">
                Camera và cảm biến điện thoại là tùy chọn; mọi thao tác chính
                đều có nút bấm.
              </p>
            </>
          )}
          {chemPanel === "result" &&
            (activeReaction ? (
              <div className="chemistry-analysis">
                <p className="studio-kicker">KẾT QUẢ THỰC HÀNH</p>
                <h2>{activeReaction.equation}</h2>
                <p>{activeReaction.description}</p>
                <button onClick={() => setShowReactionDetail(true)}>
                  Mở phân tích chi tiết <ArrowDown size={14} />
                </button>
              </div>
            ) : (
              <div className="studio-empty">
                <FlaskConical size={28} />
                <h3>Chờ một phép thử</h3>
                <p>Khi hai chất tương tác, kết quả sẽ xuất hiện ở đây.</p>
                <button onClick={() => setChemPanel("guide")}>
                  Xem cách thực hiện
                </button>
              </div>
            ))}
        </div>
      </aside>
      <Lab3DAITutorVoice
        subject="chemistry"
        activeChemical={activeChemical}
        reactionBeakerChemical={beakerItem?.chemical}
        reactionBeakerSolid={beakerItem?.solidChemical}
        activeReaction={activeReaction}
        handStateRef={actualHandRef}
        onTeacherModeChange={setTeacherMode}
        onTeacherMessageChange={setTeacherMessage}
        show3DTeacher={show3DTeacher}
        onToggle3DTeacher={() => setShow3DTeacher((v) => !v)}
      />
      {showReactionDetail && activeReaction && (
        <div
          className="chemistry-result-dialog"
          ref={reactionDialogRef}
          role="dialog"
          aria-modal="true"
          aria-label="Phân tích phản ứng"
        >
          <button
            onClick={() => setShowReactionDetail(false)}
            aria-label="Đóng phân tích"
          >
            <X size={16} />
            Đóng
          </button>
          <ReactionInfo
            reaction={activeReaction}
            onReset={() => {
              setShowReactionDetail(false);
              setActiveReaction(null);
            }}
          />
        </div>
      )}
      <Lab3DChemicalCabinetModal
        isOpen={isCabinetModalOpen}
        onClose={() => {
          setIsCabinetModalOpen(false);
          setIsCabinetOpen(false);
          cabinetCooldownRef.current = performance.now() + 3500;
        }}
        onSelectChemical={handleSelectChemicalFromCabinet}
        activeChemicalId={activeChemical.id}
        handStateRef={actualHandRef}
        refChemical={refChemical}
      />
    </div>
  );
}
