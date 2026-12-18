"use client";

import React, {
  useEffect,
  useRef,
  useState,
  useCallback,
  useMemo,
} from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import * as pako from "pako";
import { frameAnatomy, type AnatomyAngle } from "@/lib/anatomyView";
import "./HumanBodyAtlasViewer.css";
import { SymbolDrawing } from "../lab3d/HandGestureGuide";
import {
  ANATOMY_SYSTEMS,
  ANATOMY_PRESETS,
  ANATOMY_CATEGORIES,
} from "./data/anatomySystemsData";
import { translateAnatomyName } from "./utils/anatomyTranslations";
import { playLabSound } from "@/components/lab3d/ChemistryRealisticModels";
import {
  Bone,
  Activity,
  Globe,
  Lightbulb,
  Plus,
  Minus,
  Layers,
  PanelLeft,
  PanelRight,
  Expand,
  Shrink,
  X,
} from "lucide-react";

interface SelectedStructureInfo {
  id: string;
  name: string;
  viName: string;
  enName: string;
  description: string;
  system: string;
  systemName: string;
  systemColor: string;
  conceptId?: string;
}

interface HumanBodyAtlasViewerProps {
  expanded?: boolean;
  onExpandedChange?: (expanded: boolean) => void;
  light?: boolean;
  onStructureSelect?: (info: SelectedStructureInfo | null) => void;
  onNavigateToOrgan?: (organId: string) => void;
  className?: string;
}

export default function HumanBodyAtlasViewer({
  expanded: controlledExpanded,
  onExpandedChange,
  light = true,
  onStructureSelect,
  onNavigateToOrgan,
  className = "",
}: HumanBodyAtlasViewerProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  // State
  const [gender, setGender] = useState<"male" | "female">("male");
  const [activePreset, setActivePreset] = useState<string>("overview");
  const [activeCategory, setActiveCategory] = useState<string>("all");
  const [leftTab, setLeftTab] = useState<"regions" | "systems">("systems");
  const [activeSystems, setActiveSystems] = useState<Set<string>>(
    () =>
      new Set(["skeletal", "cardiac", "respiratory", "digestive", "urinary"]),
  );
  const [selectedStructure, setSelectedStructure] =
    useState<SelectedStructureInfo | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [loadProgress, setLoadProgress] = useState<{
    current: number;
    total: number;
    percent: number;
  }>({
    current: 0,
    total: 15,
    percent: 0,
  });
  const [loadError, setLoadError] = useState<string | null>(null);
  const [systemsOpen, setSystemsOpen] = useState(true);
  const [detailsOpen, setDetailsOpen] = useState(true);
  const [compactLayout, setCompactLayout] = useState(false);
  const [internalExpanded, setInternalExpanded] = useState(false);
  const expanded = controlledExpanded ?? internalExpanded;
  const setExpanded = onExpandedChange || setInternalExpanded;
  const [activeView, setActiveView] = useState<string>("front");
  const expandButtonRef = useRef<HTMLButtonElement>(null);
  const viewAngleRef = useRef<AnatomyAngle>("front");

  const [explodeLevel, setExplodeLevel] = useState<number>(0);
  const [isIsolated, setIsIsolated] = useState<boolean>(false);
  const [smartLabels, setSmartLabels] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [mobileActiveTab, setMobileActiveTab] = useState<
    "3d" | "systems" | "details"
  >("3d");

  useEffect(() => {
    const media = window.matchMedia("(max-width: 1023px)");
    const update = () => setCompactLayout(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  // Three.js References
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const atlasRootRef = useRef<THREE.Group | null>(null);
  const systemGroupsRef = useRef<Map<string, THREE.Group>>(new Map());
  const allMeshesRef = useRef<THREE.Mesh[]>([]);
  const atlasLoadRef = useRef<AbortController | null>(null);
  const pendingFrameRef = useRef(false);
  const selectedMeshRef = useRef<THREE.Mesh | null>(null);
  const pinBadgeRef = useRef<HTMLDivElement>(null);
  const materialsCacheRef = useRef<Map<string, THREE.Material>>(new Map());
  const ghostMaterialsCacheRef = useRef<Map<string, THREE.Material>>(new Map());
  const cameraAnimRef = useRef<{
    active: boolean;
    startPos: THREE.Vector3;
    endPos: THREE.Vector3;
    startTarget: THREE.Vector3;
    endTarget: THREE.Vector3;
    progress: number;
  } | null>(null);
  const pointerDownPosRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const isOrbitingRef = useRef<boolean>(false);
  const lastOrbitEndTimeRef = useRef<number>(0);
  const lastHandRotateTimeRef = useRef<number>(0);

  useEffect(() => {
    if (!expanded || onExpandedChange) return;
    window.dispatchEvent(
      new CustomEvent("anatomy-expanded", { detail: { active: true } }),
    );
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const exit = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setInternalExpanded(false);
        expandButtonRef.current?.focus();
      }
    };
    window.addEventListener("keydown", exit);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", exit);
      window.dispatchEvent(
        new CustomEvent("anatomy-expanded", { detail: { active: false } }),
      );
    };
  }, [expanded, onExpandedChange]);

  const closePanel = (panel: "systems" | "details") => {
    if (!compactLayout) {
      if (panel === "systems") setSystemsOpen(false);
      else setDetailsOpen(false);
    }
    setMobileActiveTab("3d");
  };
  const openPanel = (panel: "systems" | "details") => {
    if (panel === "systems") setSystemsOpen(true);
    else setDetailsOpen(true);
    setMobileActiveTab(panel);
  };

  // Highlight material for selected structure (vibrant solid pink/rose like reference photo)
  const highlightMaterial = useMemo(() => {
    return new THREE.MeshStandardMaterial({
      color: 0xf472b6,
      emissive: 0xdb2777,
      emissiveIntensity: 0.45,
      roughness: 0.35,
      metalness: 0.1,
      side: THREE.FrontSide,
    });
  }, []);

  // System Colors Map
  const systemColorsMap = useMemo(() => {
    return new Map(
      ANATOMY_SYSTEMS.map((s) => [s.id, new THREE.Color(s.color)]),
    );
  }, []);

  // Decompress GZIP Buffer
  const decompressGzip = async (
    arrayBuffer: ArrayBuffer,
  ): Promise<ArrayBuffer> => {
    try {
      const uint8 = new Uint8Array(arrayBuffer);
      const unzipped = pako.ungzip(uint8);
      return unzipped.buffer.slice(
        unzipped.byteOffset,
        unzipped.byteOffset + unzipped.byteLength,
      );
    } catch (err) {
      if (typeof DecompressionStream !== "undefined") {
        const stream = new Response(new Blob([arrayBuffer])).body!.pipeThrough(
          new DecompressionStream("gzip"),
        );
        return await new Response(stream).arrayBuffer();
      }
      throw err;
    }
  };

  const getSystemMaterial = useCallback(
    (systemId: string): THREE.Material => {
      if (materialsCacheRef.current.has(systemId)) {
        return materialsCacheRef.current.get(systemId)!;
      }
      const color = systemColorsMap.get(systemId) || new THREE.Color("#e2e8f0");
      const mat = new THREE.MeshStandardMaterial({
        color,
        roughness: 0.65,
        metalness: 0.1,
        side: THREE.FrontSide,
      });
      materialsCacheRef.current.set(systemId, mat);
      return mat;
    },
    [systemColorsMap],
  );

  // Semi-transparent ghost material for non-selected parts (trong suốt mờ mờ chuẩn X-quang như Ảnh 3)
  const getGhostMaterial = useCallback((systemId: string): THREE.Material => {
    if (ghostMaterialsCacheRef.current.has(systemId)) {
      return ghostMaterialsCacheRef.current.get(systemId)!;
    }
    const mat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#334155"),
      transparent: true,
      opacity: 0.12,
      depthWrite: false,
      roughness: 0.85,
      metalness: 0.05,
      side: THREE.FrontSide,
    });
    ghostMaterialsCacheRef.current.set(systemId, mat);
    return mat;
  }, []);

  // Thuật toán 2D Shelf Packing Layout bóc tách xếp hàng các bộ phận khít, gọn, đẹp
  const computeGridLayout = (meshes: THREE.Mesh[], aspect: number = 2.2) => {
    const pad = 0.008; // 8mm đệm giữa các chi tiết, không loãng khoảng trống
    const rowGap = 0.01; // 10mm đệm giữa các hàng

    const items = meshes.map((m) => {
      const bounds = m.userData.bounds;
      const min = bounds ? bounds[0] : [-0.02, -0.02, -0.02];
      const max = bounds ? bounds[1] : [0.02, 0.02, 0.02];
      const realW = Math.max(0.015, max[0] - min[0]);
      const realH = Math.max(0.015, max[1] - min[1]);
      return {
        id: m.userData.id,
        width: realW + pad,
        height: realH + pad,
      };
    });

    const totalArea = items.reduce(
      (sum, item) => sum + item.width * item.height,
      0,
    );
    // Bề rộng tối đa mỗi hàng ~2.2m - 2.6m vừa vặn góc nhìn camera
    const rowMaxWidth = Math.max(
      Math.max(0.3, ...items.map((i) => i.width)),
      1.05 * Math.sqrt(totalArea * Math.max(1.0, aspect)),
    );

    // Sắp xếp các bộ phận theo chiều cao giảm dần
    items.sort((a, b) => b.height - a.height || a.id.localeCompare(b.id));

    // Pass 1: Gom các items thành từng hàng và tính chiều cao thực tế của từng hàng
    const rows: { items: typeof items; rowH: number }[] = [];
    let currentRowItems: typeof items = [];
    let currentX = 0;
    let currentRowH = 0;

    for (const item of items) {
      if (currentX > 0 && currentX + item.width > rowMaxWidth) {
        rows.push({ items: currentRowItems, rowH: currentRowH });
        currentRowItems = [item];
        currentX = item.width;
        currentRowH = item.height;
      } else {
        currentRowItems.push(item);
        currentX += item.width;
        currentRowH = Math.max(currentRowH, item.height);
      }
    }
    if (currentRowItems.length > 0) {
      rows.push({ items: currentRowItems, rowH: currentRowH });
    }

    // Pass 2: Đặt tọa độ căn giữa theo từng hàng, loại bỏ hoàn toàn khoảng trống thừa
    const cells = new Map<
      string,
      { x: number; y: number; width: number; height: number }
    >();
    let currentY = 0;
    let gridWidth = 0;

    for (const row of rows) {
      let x = 0;
      for (const item of row.items) {
        cells.set(item.id, {
          x: x + item.width / 2,
          y: -currentY - row.rowH / 2, // Căn đều trung tâm theo hàng
          width: item.width,
          height: item.height,
        });
        x += item.width;
      }
      gridWidth = Math.max(gridWidth, x);
      currentY += row.rowH + rowGap;
    }

    const totalHeight = currentY;
    cells.forEach((val) => {
      val.x -= gridWidth / 2;
      val.y += totalHeight / 2;
    });

    return { cells, totalWidth: gridWidth, totalHeight };
  };

  // Fly Camera to Target
  const flyCameraTo = useCallback(
    (targetPos: THREE.Vector3, cameraPos: THREE.Vector3) => {
      if (!cameraRef.current || !controlsRef.current) return;
      cameraAnimRef.current = {
        active: true,
        startPos: cameraRef.current.position.clone(),
        endPos: cameraPos.clone(),
        startTarget: controlsRef.current.target.clone(),
        endTarget: targetPos.clone(),
        progress: 0,
      };
    },
    [],
  );

  // Áp dụng vật liệu hiển thị và trạng thái làm mờ / cô lập (Chuẩn X-quang như Ảnh 3)
  const applyMeshAppearance = useCallback(
    (targetMesh: THREE.Mesh | null, isolated: boolean) => {
      allMeshesRef.current.forEach((m) => {
        const sys = m.userData.system || "other";
        const isSysActive = activeSystems.has(sys);

        if (!targetMesh) {
          m.visible = isSysActive;
          m.material = getSystemMaterial(sys);
        } else if (m === targetMesh) {
          m.visible = true;
          m.material = highlightMaterial;
        } else {
          if (isolated) {
            m.visible = false;
          } else {
            // Hiện toàn bộ khung xương và các hệ cơ quan liên quan trong suốt mờ ảo chuẩn X-quang như Ảnh 3
            // Khung xương (skeletal) luôn là điểm tựa giải phẫu giúp người dùng định vị chính xác vị trí cơ quan
            const shouldBeGhostVisible =
              sys === "skeletal" ||
              sys === targetMesh.userData.system ||
              isSysActive;
            m.visible = shouldBeGhostVisible;
            if (shouldBeGhostVisible) {
              m.material = getGhostMaterial(sys);
            }
          }
        }
      });
    },
    [activeSystems, getSystemMaterial, getGhostMaterial, highlightMaterial],
  );

  // Select Mesh with Smooth Zoom & Ghosting (Tự động đưa về model cơ thể chuẩn như Ảnh 3)
  const selectMesh = useCallback(
    (mesh: THREE.Mesh | null) => {
      if (!mesh) {
        selectedMeshRef.current = null;
        setSelectedStructure(null);
        setIsIsolated(false);
        if (onStructureSelect) onStructureSelect(null);
        applyMeshAppearance(null, false);
        return;
      }

      selectedMeshRef.current = mesh;

      // 1. Tự động trả thanh trượt về 0% và đưa tất cả bộ phận về vị trí giải phẫu tự nhiên trong cơ thể
      setExplodeLevel(0);
      allMeshesRef.current.forEach((m) => {
        m.position.set(0, 0, 0);
        m.updateMatrix();
        m.updateMatrixWorld(true);
      });

      // 2. Tính toán tâm giải phẫu của bộ phận được chọn trong cơ thể
      mesh.updateMatrixWorld(true);
      if (mesh.geometry) {
        mesh.geometry.computeBoundingBox();
      }
      const box = new THREE.Box3().setFromObject(mesh);
      const center = box.getCenter(new THREE.Vector3());
      const size = box.getSize(new THREE.Vector3());
      const maxDim = Math.max(size.x, size.y, size.z, 0.08);

      // Cự ly nhìn vừa vặn từ phía trước (+Z), thấy rõ bộ phận trong ngữ cảnh lồng ngực/khung người mờ ảo
      const targetDist = Math.max(maxDim * 3.0, 0.52);
      const endCamPos = new THREE.Vector3(
        center.x,
        center.y + 0.03,
        center.z + targetDist,
      );

      flyCameraTo(center, endCamPos);
      applyMeshAppearance(mesh, isIsolated);

      const data = mesh.userData;
      const sysDef = ANATOMY_SYSTEMS.find((s) => s.id === data.system);
      const sysName =
        data.system === "cardiac" ? "Tim" : sysDef?.name || "Hệ cơ quan";
      const trans = translateAnatomyName(
        data.name || mesh.name || "Cấu trúc cơ thể",
        data.conceptId,
      );
      const info: SelectedStructureInfo = {
        id: data.id || mesh.name,
        name: data.name || mesh.name || "Cấu trúc cơ thể",
        viName: trans.viName,
        enName: trans.enName,
        description: trans.description,
        system: data.system || "other",
        systemName: sysName,
        systemColor: sysDef?.color || "#38bdf8",
        conceptId: data.conceptId,
      };

      setSelectedStructure(info);
      setDetailsOpen(true);
      setMobileActiveTab("details");
      if (onStructureSelect) onStructureSelect(info);

      window.dispatchEvent(
        new CustomEvent("bio-hand-hover-info", {
          detail: { name: trans.viName, color: sysDef?.color || "#38bdf8" },
        }),
      );
    },
    [applyMeshAppearance, flyCameraTo, isIsolated, onStructureSelect],
  );

  const selectMeshRef = useRef(selectMesh);
  selectMeshRef.current = selectMesh;

  // Chọn nhanh cơ quan trong ngữ cảnh toàn thân (Ảnh 3)
  const selectOrganInBody = useCallback(
    (organKey: string) => {
      if (allMeshesRef.current.length === 0) return;

      let targetMesh: THREE.Mesh | null = null;
      if (organKey === "heart") {
        // Tìm cấu trúc Tim chuẩn xác trong lồng ngực (FJ2424 / FMA11359 hoặc các mesh tim FJ24xx trong khoảng Y: 1.25 - 1.38)
        targetMesh =
          allMeshesRef.current.find(
            (m) =>
              m.userData.conceptId === "FMA11359" || m.userData.id === "FJ2424",
          ) ||
          allMeshesRef.current.find(
            (m) =>
              m.userData.id?.startsWith("FJ24") ||
              (m.userData.conceptId &&
                [
                  "FMA9466",
                  "FMA9291",
                  "FMA11359",
                  "FMA9465",
                  "FMA13884",
                ].includes(m.userData.conceptId)),
          ) ||
          allMeshesRef.current.find(
            (m) =>
              m.userData.system === "cardiac" &&
              (m.userData.origCenter?.y || 0) >= 1.22 &&
              (m.userData.origCenter?.y || 0) <= 1.4,
          ) ||
          null;
      } else if (organKey === "brain") {
        targetMesh =
          allMeshesRef.current.find(
            (m) =>
              m.userData.conceptId === "FMA78454" ||
              m.userData.id === "FJ1730" ||
              (m.userData.system === "nervous" &&
                (m.userData.origCenter?.y || 0) > 1.3),
          ) || null;
      } else if (organKey === "lungs") {
        targetMesh =
          allMeshesRef.current.find(
            (m) => m.userData.system === "respiratory",
          ) || null;
      } else if (organKey === "liver") {
        targetMesh =
          allMeshesRef.current.find((m) => m.userData.system === "digestive") ||
          null;
      }

      if (targetMesh) {
        selectMesh(targetMesh);
      }
    },
    [selectMesh],
  );

  // Toggle Isolate Mode
  const toggleIsolate = () => {
    const next = !isIsolated;
    setIsIsolated(next);
    applyMeshAppearance(selectedMeshRef.current, next);
  };

  const applyMeshAppearanceRef = useRef(applyMeshAppearance);
  applyMeshAppearanceRef.current = applyMeshAppearance;

  // Load Atlas function
  const loadAtlas = useCallback(
    async (targetGender: "male" | "female") => {
      const scene = sceneRef.current;
      if (!scene) return;
      atlasLoadRef.current?.abort();
      const request = new AbortController();
      atlasLoadRef.current = request;
      const assertCurrent = () => {
        if (request.signal.aborted || sceneRef.current !== scene)
          throw new DOMException("Atlas load cancelled", "AbortError");
      };
      const rootGroup = new THREE.Group();
      const groups = new Map<string, THREE.Group>();
      const meshes: THREE.Mesh[] = [];
      let committed = false;
      pendingFrameRef.current = false;
      setIsLoading(true);
      setLoadError(null);
      selectMesh(null);

      try {
        // 1. Tải bản đồ cơ thể đầy đủ từ /atlas/atlas.json
        const baseManifestResp = await fetch("/atlas/atlas.json", {
          signal: request.signal,
        });
        if (!baseManifestResp.ok) {
          throw new Error("Không thể tải tệp atlas.json");
        }
        const baseManifest = await baseManifestResp.json();
        assertCurrent();

        // 2. Nếu là nữ, tải thêm tệp cấu trúc cơ quan sinh dục nữ & tuyến vú
        let femaleParts: any[] = [];
        if (targetGender === "female") {
          try {
            const femaleResp = await fetch("/atlas-female/atlas.json", {
              signal: request.signal,
            });
            if (femaleResp.ok) {
              const femaleManifest = await femaleResp.json();
              femaleParts = femaleManifest.parts || [];
            }
          } catch (e) {
            assertCurrent();
            console.warn("Không tải được dữ liệu atlas-female, tiếp tục...", e);
          }
          // Bật hệ sinh sản khi xem nữ để thấy ngay tử cung, buồng trứng, tuyến vú
          setActiveSystems((prev) => {
            const next = new Set(prev);
            next.add("reproductive");
            return next;
          });
        }

        assertCurrent();
        rootGroup.name =
          targetGender === "female" ? "AtlasFemale" : "AtlasMale";

        for (const sys of ANATOMY_SYSTEMS) {
          const g = new THREE.Group();
          g.name = `System_${sys.id}`;
          g.userData = { systemId: sys.id };
          groups.set(sys.id, g);
          rootGroup.add(g);
        }

        const otherGroup = new THREE.Group();
        otherGroup.name = "System_other";
        otherGroup.visible = false;
        groups.set("other", otherGroup);
        rootGroup.add(otherGroup);

        // Các ID cơ quan sinh dục nam cần loại bỏ khi ở giới tính Nữ
        const maleExcludedIds = new Set([
          "FJ3132",
          "FJ3133",
          "FJ3134",
          "FJ3135",
          "FJ3136",
          "FJ3137",
          "FJ3138",
          "FJ3139",
          "FJ3140",
          "FJ3141",
          "FJ3142",
          "FJ3143",
          "FJ3148",
          "FJ3149",
        ]);

        const partsByChunk = new Map<number, any[]>();
        for (const part of baseManifest.parts) {
          if (
            targetGender === "female" &&
            (maleExcludedIds.has(part.id) || part.system === "reproductive")
          ) {
            continue;
          }
          const c = part.chunk || 0;
          if (!partsByChunk.has(c)) partsByChunk.set(c, []);
          partsByChunk.get(c)!.push(part);
        }

        const totalChunks = targetGender === "female" ? 16 : 15;

        // Tải 15 chunk của toàn bộ cơ thể người (khung xương, tim, phổi, tiêu hóa, não, cơ...)
        for (let chunkIdx = 0; chunkIdx < 15; chunkIdx++) {
          assertCurrent();
          const chunkParts = partsByChunk.get(chunkIdx) || [];

          setLoadProgress({
            current: chunkIdx + 1,
            total: totalChunks,
            percent: Math.round(((chunkIdx + 1) / totalChunks) * 100),
          });

          const chunkUrl = `/atlas/body-${chunkIdx}.bin.gz`;
          const chunkResp = await fetch(chunkUrl, { signal: request.signal });
          if (!chunkResp.ok) {
            throw new Error(
              `Không tải được phần ${chunkIdx + 1}/15 của mô hình. Hãy thử tải lại.`,
            );
          }
          const compressed = await chunkResp.arrayBuffer();
          const rawBuffer = await decompressGzip(compressed);
          assertCurrent();

          for (const part of chunkParts) {
            if (
              part.id === "FJ2810" ||
              part.name === "Skin" ||
              part.system === "integumentary"
            ) {
              continue;
            }

            const geom = new THREE.BufferGeometry();
            const posOffset = part.positions;
            const vertexCount = part.vertexCount;
            const posLength = vertexCount * 3;

            const posArray = new Float32Array(rawBuffer, posOffset, posLength);
            geom.setAttribute(
              "position",
              new THREE.BufferAttribute(posArray, 3),
            );

            if (part.normals !== undefined && part.normals !== null) {
              const normArray = new Int16Array(
                rawBuffer,
                part.normals,
                posLength,
              );
              geom.setAttribute(
                "normal",
                new THREE.BufferAttribute(normArray, 3, true),
              );
            } else {
              geom.computeVertexNormals();
            }

            if (part.indices !== undefined && part.indices !== null) {
              const idxOffset = part.indices;
              const idxLength = part.indexCount;
              const indexArray = new Uint32Array(
                rawBuffer,
                idxOffset,
                idxLength,
              );
              geom.setIndex(new THREE.BufferAttribute(indexArray, 1));
            }

            const material = getSystemMaterial(part.system);
            const mesh = new THREE.Mesh(geom, material);
            mesh.name = part.id;

            geom.computeBoundingBox();
            geom.computeBoundingSphere();
            const meshBox = geom.boundingBox || new THREE.Box3();
            const meshCenter = meshBox.getCenter(new THREE.Vector3());

            mesh.userData = {
              id: part.id,
              name: part.name,
              system: part.system,
              conceptId: part.conceptId,
              bounds: part.bounds,
              origCenter: meshCenter.clone(),
            };

            mesh.matrixAutoUpdate = false;
            mesh.updateMatrix();

            meshes.push(mesh);
            const targetGroup = groups.get(part.system) || otherGroup;
            targetGroup.add(mesh);
          }
        }

        // Nếu là Nữ: Nạp thêm chunk female-0.bin.gz chứa cơ quan sinh dục nữ & tuyến vú
        if (targetGender === "female" && femaleParts.length > 0) {
          setLoadProgress({
            current: 16,
            total: 16,
            percent: 100,
          });

          const femaleChunkResp = await fetch("/atlas-female/female-0.bin.gz", {
            signal: request.signal,
          });
          if (femaleChunkResp.ok) {
            const compressed = await femaleChunkResp.arrayBuffer();
            const rawBuffer = await decompressGzip(compressed);
            assertCurrent();

            for (const part of femaleParts) {
              const geom = new THREE.BufferGeometry();
              const posOffset = part.positions;
              const vertexCount = part.vertexCount;
              const posLength = vertexCount * 3;

              const posArray = new Float32Array(
                rawBuffer,
                posOffset,
                posLength,
              );
              geom.setAttribute(
                "position",
                new THREE.BufferAttribute(posArray, 3),
              );

              if (part.normals !== undefined && part.normals !== null) {
                const normArray = new Int16Array(
                  rawBuffer,
                  part.normals,
                  posLength,
                );
                geom.setAttribute(
                  "normal",
                  new THREE.BufferAttribute(normArray, 3, true),
                );
              } else {
                geom.computeVertexNormals();
              }

              if (part.indices !== undefined && part.indices !== null) {
                const idxOffset = part.indices;
                const idxLength = part.indexCount;
                const indexArray = new Uint32Array(
                  rawBuffer,
                  idxOffset,
                  idxLength,
                );
                geom.setIndex(new THREE.BufferAttribute(indexArray, 1));
              }

              const material = getSystemMaterial(part.system);
              const mesh = new THREE.Mesh(geom, material);
              mesh.name = part.id;

              geom.computeBoundingBox();
              geom.computeBoundingSphere();
              const meshBox = geom.boundingBox || new THREE.Box3();
              const meshCenter = meshBox.getCenter(new THREE.Vector3());

              mesh.userData = {
                id: part.id,
                name: part.name,
                system: part.system,
                conceptId: part.conceptId,
                bounds: part.bounds,
                origCenter: meshCenter.clone(),
              };

              mesh.matrixAutoUpdate = false;
              mesh.updateMatrix();

              meshes.push(mesh);
              const targetGroup = groups.get(part.system) || otherGroup;
              targetGroup.add(mesh);
            }
          }
        }

        assertCurrent();
        if (!meshes.length)
          throw new Error("Dữ liệu mô hình không chứa cấu trúc giải phẫu.");
        const box = new THREE.Box3().setFromObject(rootGroup);
        const center = box.getCenter(new THREE.Vector3());
        rootGroup.position.sub(center);

        // Tính toán bố cục lưới 2D ban đầu cho các cấu trúc
        const gridLayout = computeGridLayout(meshes);
        meshes.forEach((mesh) => {
          const cell = gridLayout.cells.get(mesh.userData.id);
          if (cell) {
            mesh.userData.gridPos = new THREE.Vector3(cell.x, cell.y, 0);
          }
        });

        if (atlasRootRef.current) scene.remove(atlasRootRef.current);
        allMeshesRef.current.forEach((mesh) => mesh.geometry.dispose());
        systemGroupsRef.current = groups;
        allMeshesRef.current = meshes;
        scene.add(rootGroup);
        atlasRootRef.current = rootGroup;
        committed = true;
        applyMeshAppearanceRef.current(null, false);
        const camera = cameraRef.current;
        const controls = controlsRef.current;
        if (camera && controls) {
          viewAngleRef.current = "front";
          setActiveView("front");
          const view = frameAnatomy(rootGroup, camera.aspect, camera.fov);
          if (view) {
            if (cameraAnimRef.current) cameraAnimRef.current.active = false;
            camera.position.copy(view.position);
            controls.target.copy(view.target);
            controls.update();
          }
        }
        // Loading ends after a real draw call, not simply after parsing the asset.
        pendingFrameRef.current = true;
      } catch (err: unknown) {
        if (!committed) meshes.forEach((mesh) => mesh.geometry.dispose());
        if (request.signal.aborted || sceneRef.current !== scene) return;
        console.error("Atlas loading failed:", err);
        setLoadError(
          err instanceof Error ? err.message : "Lỗi khi nạp dữ liệu giải phẫu",
        );
        setIsLoading(false);
      }
    },
    [getSystemMaterial, selectMesh],
  );

  const loadAtlasRef = useRef(loadAtlas);
  loadAtlasRef.current = loadAtlas;
  const initialSceneRef = useRef({ light, gender });

  // Initial Scene Setup
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let isDisposed = false;
    let animId: number;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(
      initialSceneRef.current.light ? "#eef2e9" : "#070b13",
    );
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(
      42,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.1,
      100,
    );
    camera.position.set(0, 0.15, 3.1);
    cameraRef.current = camera;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      setIsLoading(false);
      setLoadError("Không thể mở vùng vẽ 3D. Hãy đóng bớt tab 3D rồi thử lại.");
      sceneRef.current = null;
      return;
    }
    renderer.setSize(
      Math.max(1, container.clientWidth),
      Math.max(1, container.clientHeight),
    );
    Object.assign(renderer.domElement.style, {
      display: "block",
      width: "100%",
      height: "100%",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.25));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;
    const handleContextLost = (event: Event) => {
      event.preventDefault();
      pendingFrameRef.current = false;
      setIsLoading(false);
      setLoadError(
        "Trình duyệt đã ngắt vùng vẽ 3D. Hãy tải lại mô hình để tiếp tục.",
      );
    };
    renderer.domElement.addEventListener("webglcontextlost", handleContextLost);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 0.05; // Cho phép phóng to cận cảnh các chi tiết nhỏ
    controls.maxDistance = 30.0; // Cho phép zoom lùi ra xa toàn cảnh thoải mái
    controls.target.set(0, 0.15, 0);
    controlsRef.current = controls;

    controls.addEventListener("start", () => {
      isOrbitingRef.current = true;
    });
    controls.addEventListener("end", () => {
      isOrbitingRef.current = false;
      lastOrbitEndTimeRef.current = performance.now();
    });

    // Lighting
    const hemiLight = new THREE.HemisphereLight(0xffffff, 0x1e293b, 1.8);
    scene.add(hemiLight);

    const dirFront = new THREE.DirectionalLight(0xffffff, 2.0);
    dirFront.position.set(2, 4, 3);
    scene.add(dirFront);

    const dirBack = new THREE.DirectionalLight(0x94a3b8, 1.2);
    dirBack.position.set(-2, 2, -3);
    scene.add(dirBack);

    const dirBottom = new THREE.DirectionalLight(0x38bdf8, 0.7);
    dirBottom.position.set(0, -3, 1);
    scene.add(dirBottom);

    const handleResize = () => {
      if (!container || !renderer || !camera) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w < 1 || h < 1 || isDisposed) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      if (atlasRootRef.current) {
        const target = selectedMeshRef.current || atlasRootRef.current;
        const direction = camera.position.clone().sub(controls.target);
        const view = frameAnatomy(target, camera.aspect, camera.fov, direction);
        if (view) {
          if (cameraAnimRef.current) cameraAnimRef.current.active = false;
          camera.position.copy(view.position);
          controls.target.copy(view.target);
          controls.update();
        }
      }
    };
    window.addEventListener("resize", handleResize);
    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    const handleHandRotate = (e: Event) => {
      lastHandRotateTimeRef.current = performance.now();
      const customEvent = e as CustomEvent<{ dx: number; dy: number }>;
      if (!controlsRef.current || !cameraRef.current) return;
      const { dx, dy } = customEvent.detail;
      const offset = new THREE.Vector3().subVectors(
        cameraRef.current.position,
        controlsRef.current.target,
      );
      const spherical = new THREE.Spherical().setFromVector3(offset);
      spherical.theta -= dx * 0.007;
      spherical.phi = Math.max(
        0.05,
        Math.min(Math.PI - 0.05, spherical.phi - dy * 0.007),
      );
      offset.setFromSpherical(spherical);
      cameraRef.current.position.addVectors(controlsRef.current.target, offset);
      cameraRef.current.lookAt(controlsRef.current.target);
      controlsRef.current.update();
    };
    const handleHandZoom = (e: Event) => {
      const customEvent = e as CustomEvent<{ factor: number | "reset" }>;
      if (!cameraRef.current || !controlsRef.current) return;
      const { factor } = customEvent.detail;
      if (factor === "reset") {
        controlsRef.current.reset();
        return;
      }
      const target = controlsRef.current.target;
      const dir = cameraRef.current.position.clone().sub(target);
      const newDist = Math.max(0.2, Math.min(28.0, dir.length() * factor));
      cameraRef.current.position
        .copy(target)
        .add(dir.normalize().multiplyScalar(newDist));
      controlsRef.current.update();
    };
    window.addEventListener("bio-hand-rotate", handleHandRotate);
    window.addEventListener("bio-hand-zoom", handleHandZoom);

    let hoveredMesh: THREE.Mesh | null = null;
    let hoverStartTime = 0;
    let pointSelectCooldown = 0;

    const handleHandPoint = (e: Event) => {
      const now = performance.now();
      const customEvent = e as CustomEvent<{
        screenX: number;
        screenY: number;
        normalizedX: number;
        normalizedY: number;
      }>;
      if (!cameraRef.current || !atlasRootRef.current || !container) return;

      // TUYỆT ĐỐI KHÔNG CHỌN CẤU TRÚC KHI ĐANG XOAY MÔ HÌNH (CHUỘT HOẶC TAY)
      if (
        isOrbitingRef.current ||
        now - lastOrbitEndTimeRef.current < 250 ||
        now - lastHandRotateTimeRef.current < 400
      ) {
        hoveredMesh = null;
        return;
      }

      const { screenX, screenY } = customEvent.detail;

      // Kiểm tra vị trí ngón tay có đang nằm trong khung nhìn 3D (không nằm trên thanh công cụ hoặc sidebar)
      const rect = container.getBoundingClientRect();
      if (
        screenX < rect.left ||
        screenX > rect.right ||
        screenY < rect.top ||
        screenY > rect.bottom
      ) {
        hoveredMesh = null;
        return;
      }

      // Chuẩn hóa tọa độ NDC (-1 đến 1) chính xác tuyệt đối theo khung nhìn 3D thực tế
      const viewNdcX = ((screenX - rect.left) / rect.width) * 2 - 1;
      const viewNdcY = -((screenY - rect.top) / rect.height) * 2 + 1;

      const raycaster = new THREE.Raycaster();
      raycaster.setFromCamera(
        new THREE.Vector2(viewNdcX, viewNdcY),
        cameraRef.current,
      );

      const visibleMeshes = allMeshesRef.current.filter((m) => m.visible);
      const intersects = raycaster.intersectObjects(visibleMeshes, false);

      if (intersects.length > 0) {
        const hit = intersects[0].object as THREE.Mesh;
        if (hit && hit.userData) {
          const trans = translateAnatomyName(
            hit.userData.name || hit.name,
            hit.userData.conceptId,
          );
          window.dispatchEvent(
            new CustomEvent("bio-hand-hover-info", {
              detail: { name: trans.viName, color: "#38bdf8" },
            }),
          );

          // CẦN GIỮ NGUYÊN NGÓN TAY TRÊN CẤU TRÚC 650ms MỚI CHỌN (TRÁNH LƯỚT QUA TỰ ĐỘNG CHỌN KHI XOAY)
          if (hit === hoveredMesh) {
            if (now - hoverStartTime > 650 && now > pointSelectCooldown) {
              pointSelectCooldown = now + 1200;
              selectMeshRef.current(hit);
              playLabSound("pick");
            }
          } else {
            hoveredMesh = hit;
            hoverStartTime = now;
          }
        }
      } else {
        hoveredMesh = null;
      }
    };
    window.addEventListener("bio-hand-point", handleHandPoint);

    const animate = () => {
      if (isDisposed) return;
      animId = requestAnimationFrame(animate);

      if (cameraAnimRef.current && cameraAnimRef.current.active) {
        const anim = cameraAnimRef.current;
        anim.progress = Math.min(anim.progress + 0.045, 1.0);
        const ease = 1 - Math.pow(1 - anim.progress, 3);
        camera.position.lerpVectors(anim.startPos, anim.endPos, ease);
        controls.target.lerpVectors(anim.startTarget, anim.endTarget, ease);
        if (anim.progress >= 1.0) {
          anim.active = false;
        }
      }

      // Update 3D projected pin badge for selected structure (Optimized: zero per-frame vertex traversal)
      if (selectedMeshRef.current && pinBadgeRef.current && container) {
        const mesh = selectedMeshRef.current;
        const worldPos = new THREE.Vector3();
        if (mesh.userData.origCenter) {
          worldPos.copy(mesh.userData.origCenter).add(mesh.position);
          if (mesh.parent) {
            worldPos.applyMatrix4(mesh.parent.matrixWorld);
          }
        } else {
          mesh.getWorldPosition(worldPos);
        }
        const projected = worldPos.project(camera);
        if (projected.z < 1) {
          const px = ((projected.x + 1) * container.clientWidth) / 2;
          const py = ((-projected.y + 1) * container.clientHeight) / 2;
          pinBadgeRef.current.style.transform = `translate3d(${px + 12}px, ${py - 14}px, 0)`;
          pinBadgeRef.current.style.display = "flex";
        } else {
          pinBadgeRef.current.style.display = "none";
        }
      } else if (pinBadgeRef.current) {
        pinBadgeRef.current.style.display = "none";
      }

      controls.update();
      if (container.clientWidth > 0 && container.clientHeight > 0) {
        renderer.render(scene, camera);
        if (pendingFrameRef.current && renderer.info.render.calls > 0) {
          pendingFrameRef.current = false;
          setIsLoading(false);
        }
      }
    };
    animate();

    loadAtlasRef.current(initialSceneRef.current.gender);

    return () => {
      isDisposed = true;
      atlasLoadRef.current?.abort();
      atlasLoadRef.current = null;
      pendingFrameRef.current = false;
      sceneRef.current = null;
      cancelAnimationFrame(animId);
      resizeObserver.disconnect();
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("bio-hand-rotate", handleHandRotate);
      window.removeEventListener("bio-hand-zoom", handleHandZoom);
      window.removeEventListener("bio-hand-point", handleHandPoint);
      controls.dispose();
      allMeshesRef.current.forEach((mesh) => mesh.geometry.dispose());
      allMeshesRef.current = [];
      atlasRootRef.current = null;
      renderer.domElement.removeEventListener(
        "webglcontextlost",
        handleContextLost,
      );
      renderer.dispose();
      try {
        renderer.forceContextLoss();
      } catch {}
      if (container && renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  useEffect(() => {
    applyMeshAppearance(selectedMeshRef.current, isIsolated);
  }, [activeSystems, applyMeshAppearance, isIsolated]);

  // Exploded View Slider: Bung dãn cách 3D & Chia xếp hàng 2D (Grid Packing Layout)
  useEffect(() => {
    const factor = explodeLevel / 100;
    if (allMeshesRef.current.length === 0) return;

    // Tính toán bố cục lưới chính xác cho các bộ phận đang hiển thị (loại bỏ hoàn toàn ô trống)
    const visibleMeshes = allMeshesRef.current.filter((m) => m.visible);
    const targetMeshes =
      visibleMeshes.length > 0 ? visibleMeshes : allMeshesRef.current;
    const gridLayout = computeGridLayout(targetMeshes);

    targetMeshes.forEach((mesh) => {
      const cell = gridLayout.cells.get(mesh.userData.id);
      if (cell) {
        mesh.userData.gridPos = new THREE.Vector3(cell.x, cell.y, 0);
      }
    });

    const systemRadialAngles: Record<string, number> = {
      skeletal: 0,
      muscular: Math.PI * 0.25,
      connective: Math.PI * 0.5,
      cardiac: Math.PI * 0.75,
      arterial: Math.PI * 0.9,
      venous: Math.PI * 1.1,
      nervous: Math.PI * 1.3,
      respiratory: Math.PI * 1.5,
      digestive: Math.PI * 1.7,
      urinary: Math.PI * 1.85,
      endocrine: Math.PI * 0.1,
      lymphatic: Math.PI * 0.4,
      sensory: Math.PI * 0.6,
      reproductive: Math.PI * 1.95,
    };

    allMeshesRef.current.forEach((mesh) => {
      const origCenter = mesh.userData.origCenter as THREE.Vector3;
      const gridPos = mesh.userData.gridPos as THREE.Vector3;
      if (!origCenter) return;

      const angle = systemRadialAngles[mesh.userData.system] || 0;

      if (factor <= 0.35) {
        const e = factor / 0.35;
        const rx = Math.sin(angle) * e * 0.35;
        const ry = origCenter.y * e * 0.2;
        const rz = Math.cos(angle) * e * 0.35;
        mesh.position.set(rx, ry, rz);
      } else {
        const e = (factor - 0.35) / 0.65;
        const rx = Math.sin(angle) * 0.35;
        const ry = origCenter.y * 0.2;
        const rz = Math.cos(angle) * 0.35;

        const rootPos = atlasRootRef.current
          ? atlasRootRef.current.position
          : new THREE.Vector3();
        const targetX = gridPos ? gridPos.x - origCenter.x - rootPos.x : rx;
        const targetY = gridPos ? gridPos.y - origCenter.y - rootPos.y : ry;
        const targetZ = gridPos ? -origCenter.z - rootPos.z : rz;

        mesh.position.set(
          THREE.MathUtils.lerp(rx, targetX, e),
          THREE.MathUtils.lerp(ry, targetY, e),
          THREE.MathUtils.lerp(rz, targetZ, e),
        );
      }
      mesh.updateMatrix();
      mesh.updateMatrixWorld(true);
    });

    if (
      atlasRootRef.current &&
      cameraRef.current &&
      controlsRef.current &&
      !selectedMeshRef.current
    ) {
      const camera = cameraRef.current;
      const controls = controlsRef.current;
      const view = frameAnatomy(
        atlasRootRef.current,
        camera.aspect,
        camera.fov,
        viewAngleRef.current,
      );
      if (view) {
        if (cameraAnimRef.current) cameraAnimRef.current.active = false;
        camera.position.copy(view.position);
        controls.target.copy(view.target);
        controls.update();
      }
    }
  }, [explodeLevel, activeSystems]);

  // Handle Raycast Mesh Click
  const handleCanvasClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!containerRef.current || !cameraRef.current || !atlasRootRef.current)
      return;

    // Nếu người dùng kéo chuột để xoay model (khoảng cách di chuyển > 14px), không coi là click
    const dragDist = Math.hypot(
      e.clientX - pointerDownPosRef.current.x,
      e.clientY - pointerDownPosRef.current.y,
    );
    if (dragDist > 14) return;

    const rect = containerRef.current.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(new THREE.Vector2(x, y), cameraRef.current);

    // 1. Thử bắt các mesh nhìn thấy trực tiếp trong atlasRoot
    const intersects = raycaster.intersectObjects(
      atlasRootRef.current.children,
      true,
    );
    const validHit = intersects.find(
      (it) =>
        it.object && (it.object as THREE.Mesh).isMesh && it.object.visible,
    );

    if (validHit) {
      selectMesh(validHit.object as THREE.Mesh);
    } else {
      // 2. Thử bắt danh sách allMeshes dự phòng
      const visibleMeshes = allMeshesRef.current.filter((m) => m.visible);
      const fallbackIntersects = raycaster.intersectObjects(
        visibleMeshes,
        false,
      );
      if (fallbackIntersects.length > 0) {
        selectMesh(fallbackIntersects[0].object as THREE.Mesh);
      } else {
        selectMesh(null);
      }
    }
  };

  // Preset Handlers
  const handleApplyPreset = (presetId: string) => {
    setActivePreset(presetId);
    const preset = ANATOMY_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setActiveSystems(new Set(preset.systems));
    selectMesh(null);
  };

  const toggleSystem = (sysId: string) => {
    setActivePreset("custom");
    setActiveSystems((prev) => {
      const next = new Set(prev);
      if (next.has(sysId)) {
        next.delete(sysId);
      } else {
        next.add(sysId);
      }
      return next;
    });
  };

  const isolateSystem = (sysId: string) => {
    setActiveSystems(new Set([sysId]));
    setActivePreset("custom");
  };

  const showAllSystems = () => {
    setActiveSystems(new Set(ANATOMY_SYSTEMS.map((s) => s.id)));
    setActivePreset("all_systems");
    selectMesh(null);
  };

  const hideAllSystems = () => {
    setActiveSystems(new Set());
    setActivePreset("custom");
    selectMesh(null);
  };

  const toggleCategorySystems = (catId: string) => {
    setActiveCategory(catId);
    if (catId === "all") {
      showAllSystems();
    } else {
      const catSystems = ANATOMY_SYSTEMS.filter(
        (s) => s.category === catId,
      ).map((s) => s.id);
      setActiveSystems((prev) => {
        const next = new Set(prev);
        catSystems.forEach((id) => next.add(id));
        return next;
      });
      selectMesh(null);
    }
  };

  // Camera Presets
  const setCameraAngle = (
    angle:
      | "front"
      | "back"
      | "side"
      | "perspective"
      | "head"
      | "chest"
      | "abdomen"
      | "arms"
      | "legs"
      | "reset",
  ) => {
    if (!cameraRef.current || !controlsRef.current) return;
    setActiveView(angle === "reset" ? "front" : angle);
    const c = cameraRef.current;

    if (
      angle === "front" ||
      angle === "back" ||
      angle === "side" ||
      angle === "perspective" ||
      angle === "reset"
    ) {
      if (!atlasRootRef.current) return;
      const viewAngle = angle === "reset" ? "front" : angle;
      viewAngleRef.current = viewAngle;
      const view = frameAnatomy(
        atlasRootRef.current,
        c.aspect,
        c.fov,
        viewAngle,
      );
      if (view) flyCameraTo(view.target, view.position);
      return;
    }
    switch (angle) {
      case "head":
        flyCameraTo(
          new THREE.Vector3(0, 0.65, 0),
          new THREE.Vector3(0, 0.7, 0.95),
        );
        break;
      case "chest":
        flyCameraTo(
          new THREE.Vector3(0, 0.35, 0),
          new THREE.Vector3(0, 0.4, 1.15),
        );
        break;
      case "abdomen":
        flyCameraTo(
          new THREE.Vector3(0, -0.05, 0),
          new THREE.Vector3(0, 0.05, 1.15),
        );
        break;
      case "arms":
        flyCameraTo(
          new THREE.Vector3(0.35, 0.2, 0),
          new THREE.Vector3(0.5, 0.25, 1.3),
        );
        break;
      case "legs":
        flyCameraTo(
          new THREE.Vector3(0, -0.55, 0),
          new THREE.Vector3(0, -0.5, 1.5),
        );
        break;
    }
  };

  const filteredSystems = useMemo(() => {
    if (activeCategory === "all") return ANATOMY_SYSTEMS;
    return ANATOMY_SYSTEMS.filter((s) => s.category === activeCategory);
  }, [activeCategory]);

  return (
    <div
      data-mobile-panel={mobileActiveTab}
      data-guide-loading={isLoading}
      className={`anatomy-viewer relative w-full h-full overflow-hidden select-none bg-[#f7f9f4] ${systemsOpen ? "atlas-systems-open" : ""} ${detailsOpen ? "atlas-details-open" : ""} ${expanded && !onExpandedChange ? "atlas-expanded" : ""} ${className}`}
    >
      {/* Loading Stream Overlay */}
      {isLoading && (
        <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-[#f7f9f4] backdrop-blur-md">
          <div className="w-16 h-16 border-4 border-cyan-500 border-t-transparent rounded-full animate-spin mb-4" />
          <p className="text-cyan-700 font-bold text-sm tracking-wide">
            Đang giải nén mô hình giải phẫu 3D ({loadProgress.percent}%)
          </p>
          <div className="w-64 h-2 bg-[#edf2e8] rounded-full mt-3 overflow-hidden border border-[#dce4d5]">
            <div
              className="h-full bg-gradient-to-r from-cyan-500 to-emerald-400 transition-all duration-200"
              style={{ width: `${loadProgress.percent}%` }}
            />
          </div>
          <span className="text-[11px] text-[#3d584a] mt-2">
            Đang nạp khối dữ liệu nhị phân: {loadProgress.current}/
            {loadProgress.total} Chunks
          </span>
        </div>
      )}

      {/* Error Message */}
      {loadError && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#f7f9f4] p-4">
          <div className="max-w-md bg-red-50 border border-red-500/50 p-5 rounded-2xl text-center">
            <p className="text-red-700 font-bold text-sm mb-1">
              Không thể tải mô hình cơ thể!
            </p>
            <p className="text-xs text-red-700">{loadError}</p>
            <button
              className="ui-button mt-4"
              onClick={() => window.location.reload()}
            >
              Tải lại mô hình
            </button>
          </div>
        </div>
      )}

      {/* Main 3-Column Lab Layout: Regions/Systems (Left) + Viewport (Center) + Inspector (Right) */}
      <div
        className="atlas-workspace-toolbar"
        aria-label="Bố cục vùng quan sát giải phẫu"
      >
        <div className="atlas-workspace-tools">
          <button
            className="ui-button"
            aria-expanded={
              compactLayout ? mobileActiveTab === "systems" : systemsOpen
            }
            aria-controls="atlas-systems-panel"
            onClick={() =>
              (compactLayout ? mobileActiveTab === "systems" : systemsOpen)
                ? closePanel("systems")
                : openPanel("systems")
            }
          >
            <PanelLeft size={16} />
            Danh mục cơ thể
          </button>
          <button
            className="ui-button"
            onClick={() => {
              selectMesh(null);
              setCameraAngle("reset");
            }}
          >
            Toàn thân
          </button>
        </div>
        <span className="atlas-workspace-title">
          {selectedStructure ? selectedStructure.viName : "Giải phẫu toàn thân"}
        </span>
        <div className="atlas-workspace-tools">
          <button
            className="ui-button"
            aria-expanded={
              compactLayout ? mobileActiveTab === "details" : detailsOpen
            }
            aria-controls="atlas-details-panel"
            onClick={() =>
              (compactLayout ? mobileActiveTab === "details" : detailsOpen)
                ? closePanel("details")
                : openPanel("details")
            }
          >
            <PanelRight size={16} />
            Thông tin cấu trúc
          </button>
          {!onExpandedChange && (
            <button
              ref={expandButtonRef}
              className="ui-button"
              aria-pressed={expanded}
              aria-label={
                expanded ? "Thu gọn vùng quan sát" : "Mở rộng vùng quan sát"
              }
              onClick={() => setExpanded(!expanded)}
            >
              {expanded ? <Shrink size={16} /> : <Expand size={16} />}
              <span>{expanded ? "Thu gọn" : "Mở rộng"}</span>
            </button>
          )}
        </div>
      </div>
      <div className="atlas-layout w-full min-h-0 flex-1 flex flex-col lg:flex-row overflow-hidden relative">
        {/* Left: Navigation Panel (Desktop: Sidebar, Mobile: Full slide-up / drawer) */}
        <div
          id="atlas-systems-panel"
          className={`atlas-systems-panel fixed lg:relative inset-x-0 bottom-14 top-0 lg:top-0 z-30 lg:z-20 w-full lg:w-72 flex-shrink-0 bg-[#f7f9f4] border-b lg:border-b-0 lg:border-r border-[#dce4d5] flex flex-col h-[calc(100%-3.5rem)] lg:h-full overflow-hidden ${
            mobileActiveTab === "systems"
              ? "translate-x-0 shadow-2xl"
              : "-translate-x-full lg:translate-x-0"
          }`}
        >
          {/* Mobile Sheet Close Bar */}
          <div className="lg:hidden flex items-center justify-between px-4 py-2.5 bg-[#f7f9f4] border-b border-[#dce4d5] flex-shrink-0">
            <span className="text-xs font-bold text-sky-700 uppercase tracking-wider flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-sky-400 animate-pulse" />
              <span>Hệ cơ quan & Vùng cơ thể</span>
            </span>
            <button
              onClick={() => closePanel("systems")}
              className="p-1 rounded-lg bg-[#edf2e8] text-[#3d584a] hover:text-[#243f32] flex items-center gap-1 text-xs px-2 active:scale-95 transition-all"
            >
              <span>Đóng</span>
              <svg
                className="w-4 h-4"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </button>
          </div>
          {/* Header Title & Subtitle (Ảnh 2) */}
          <div className="p-3.5 border-b border-[#dce4d5] flex items-center justify-between flex-shrink-0">
            <div>
              <h3 className="text-xs font-bold text-[#3d584a] uppercase tracking-wider flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-sky-400" />
                <span>Bản đồ cơ thể người</span>
              </h3>
              <p className="text-[10px] text-[#3d584a] font-medium">
                SINH HỌC · MÔ PHỎNG
              </p>
            </div>
            <button
              className="ui-button icon-button hidden lg:inline-flex"
              aria-label="Thu gọn bảng hệ cơ quan"
              onClick={() => closePanel("systems")}
            >
              <X size={15} />
            </button>
          </div>

          {/* Search Box (Luôn hiển thị như Ảnh 2 & Ảnh 3) */}
          <div className="p-2.5 border-b border-[#dce4d5] bg-[#f7f9f4] relative">
            <div className="relative">
              <input
                type="text"
                placeholder="Tìm một cấu trúc..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-8 pr-7 py-1.5 rounded-xl bg-[#f7f9f4] border border-[#dce4d5] text-xs text-[#3d584a] placeholder-slate-500 focus:outline-none focus:border-sky-500"
              />
              <svg
                className="w-3.5 h-3.5 text-[#617666] absolute left-2.5 top-2.5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                />
              </svg>
              <span className="absolute right-2.5 top-2 text-[10px] font-mono text-[#617666]">
                /
              </span>
            </div>

            {/* Search Results Dropdown */}
            {searchQuery.trim().length > 0 && (
              <div className="absolute top-full left-2 right-2 mt-1 z-30 max-h-56 overflow-y-auto bg-[#f7f9f4] backdrop-blur-md rounded-xl border border-[#dce4d5] shadow-2xl p-1 space-y-1">
                {(() => {
                  const q = searchQuery.toLowerCase().trim();
                  const results = allMeshesRef.current
                    .filter((m) => {
                      const name = (m.userData.name || "").toLowerCase();
                      const concept = (
                        m.userData.conceptId || ""
                      ).toLowerCase();
                      const id = (m.userData.id || "").toLowerCase();
                      return (
                        name.includes(q) ||
                        concept.includes(q) ||
                        id.includes(q)
                      );
                    })
                    .slice(0, 10);

                  if (results.length === 0) {
                    return (
                      <p className="p-2 text-center text-[11px] text-[#3d584a]">
                        Không tìm thấy cấu trúc phù hợp
                      </p>
                    );
                  }

                  return results.map((m) => (
                    <button
                      key={m.uuid}
                      onClick={() => {
                        selectMesh(m);
                        setSearchQuery("");
                      }}
                      className="w-full text-left p-2 rounded-lg hover:bg-[#edf2e8] flex items-center justify-between text-xs text-[#3d584a] transition-colors"
                    >
                      <div className="min-w-0 pr-2">
                        <span className="font-semibold block truncate">
                          {m.userData.conceptId || m.userData.name}
                        </span>
                        <span className="text-[10px] text-[#3d584a] block truncate">
                          {m.userData.name}
                        </span>
                      </div>
                      <span className="text-[10px] font-mono text-sky-700 flex-shrink-0">
                        {m.userData.system}
                      </span>
                    </button>
                  ));
                })()}
              </div>
            )}
          </div>

          {/* Quick 3D Organs Shortcut Bar (Luôn hiển thị như Ảnh 2 & Ảnh 3) */}
          <div className="p-2.5 border-b border-[#dce4d5] bg-[#f7f9f4]">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] font-bold text-[#3d584a] uppercase tracking-wider">
                CÁC CƠ QUAN 3D
              </span>
              <span className="text-[10px] font-mono text-[#617666]">10</span>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {[
                { id: "heart", name: "Tim", img: "/images/organs/heart.webp" },
                { id: "brain", name: "Não", img: "/images/organs/brain.webp" },
                { id: "lungs", name: "Phổi", img: "/images/organs/lungs.webp" },
              ].map((o) => (
                <button
                  key={o.id}
                  onClick={() => selectOrganInBody(o.id)}
                  className="p-1.5 rounded-xl bg-[#edf2e8] hover:bg-[#edf2e8] border border-[#dce4d5] flex flex-col items-center gap-1 transition-all group"
                  title={`Định vị ${o.name} trong cơ thể (X-quang)`}
                >
                  <div className="w-9 h-9 rounded-lg bg-[#f7f9f4] p-0.5 overflow-hidden">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={o.img}
                      alt={o.name}
                      className="w-full h-full object-contain group-hover:scale-110 transition-transform"
                    />
                  </div>
                  <span className="text-[11px] font-medium text-[#3d584a] group-hover:text-[#243f32]">
                    {o.name}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* 2 Tabs: Các vùng | Các hệ cơ quan (Ảnh 2) */}
          <div className="p-2.5 border-b border-[#dce4d5] bg-[#f7f9f4] flex-shrink-0">
            <div className="flex bg-[#f7f9f4] p-1 rounded-xl border border-[#dce4d5]">
              <button
                onClick={() => setLeftTab("regions")}
                className={`flex-1 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  leftTab === "regions"
                    ? "bg-[#edf2e8] text-[#243f32] shadow-sm"
                    : "text-[#3d584a] hover:text-[#3d584a]"
                }`}
              >
                Các vùng
              </button>
              <button
                onClick={() => setLeftTab("systems")}
                className={`flex-1 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  leftTab === "systems"
                    ? "bg-[#edf2e8] text-[#243f32] shadow-sm"
                    : "text-[#3d584a] hover:text-[#3d584a]"
                }`}
              >
                Các hệ cơ quan
              </button>
            </div>
          </div>

          {/* Left Panel Body: Regions or Systems */}
          <div className="flex-1 overflow-y-auto p-3 space-y-2 custom-scrollbar">
            {leftTab === "regions" ? (
              <div className="space-y-3">
                <p className="text-[11px] text-[#3d584a] leading-relaxed px-1">
                  Chọn một vùng cơ thể để khám phá các cấu trúc giải phẫu ở đó.
                </p>

                {/* 5 Region Buttons with silhouettes (Ảnh 2) */}
                <div className="space-y-1.5">
                  {[
                    { id: "head", name: "Đầu và cổ", angle: "head" as const },
                    { id: "chest", name: "Ngực", angle: "chest" as const },
                    {
                      id: "abdomen",
                      name: "Bụng & vùng chậu",
                      angle: "abdomen" as const,
                    },
                    {
                      id: "arms",
                      name: "Cánh tay & bàn tay",
                      angle: "arms" as const,
                    },
                    {
                      id: "legs",
                      name: "Chân & bàn chân",
                      angle: "legs" as const,
                    },
                  ].map((r) => (
                    <button
                      key={r.id}
                      onClick={() => setCameraAngle(r.angle)}
                      aria-pressed={activeView === r.angle}
                      className="w-full p-2.5 rounded-2xl bg-[#f7f9f4] hover:bg-[#edf2e8] border border-[#dce4d5] hover:border-[#dce4d5] transition-all flex items-center justify-between text-left group"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-xl bg-[#edf2e8] border border-[#dce4d5] flex items-center justify-center text-[#3d584a] group-hover:text-sky-700">
                          <svg
                            className="w-4 h-4"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                            />
                          </svg>
                        </div>
                        <span className="text-xs font-semibold text-[#3d584a] group-hover:text-[#243f32]">
                          {r.name}
                        </span>
                      </div>
                      <svg
                        className="w-4 h-4 text-[#617666] group-hover:text-sky-700 group-hover:translate-x-0.5 transition-all"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M9 5l7 7-7 7"
                        />
                      </svg>
                    </button>
                  ))}
                </div>

                {/* GÓC XEM NHANH (Ảnh 3) */}
                <div className="pt-2 border-t border-[#dce4d5] space-y-2">
                  <span className="text-[10px] font-bold text-[#3d584a] uppercase tracking-wider block px-1">
                    GÓC XEM NHANH
                  </span>
                  <div className="space-y-1.5">
                    <button
                      onClick={() => {
                        setActiveSystems(
                          new Set([
                            "cardiac",
                            "respiratory",
                            "digestive",
                            "urinary",
                          ]),
                        );
                        selectMesh(null);
                      }}
                      className="w-full p-2 rounded-xl bg-[#f7f9f4] hover:bg-[#edf2e8] border border-[#dce4d5] flex items-center gap-2.5 text-xs font-semibold text-[#3d584a] hover:text-[#243f32] transition-all group"
                    >
                      <div className="w-7 h-7 rounded-lg bg-[#edf2e8] flex items-center justify-center text-rose-700 group-hover:scale-110 transition-transform">
                        <svg
                          className="w-4 h-4"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"
                          />
                        </svg>
                      </div>
                      <span>Cơ quan</span>
                    </button>
                    <button
                      onClick={() => {
                        setActiveSystems(new Set(["skeletal"]));
                        selectMesh(null);
                      }}
                      className="w-full p-2 rounded-xl bg-[#f7f9f4] hover:bg-[#edf2e8] border border-[#dce4d5] flex items-center gap-2.5 text-xs font-semibold text-[#3d584a] hover:text-[#243f32] transition-all group"
                    >
                      <div className="w-7 h-7 rounded-lg bg-[#edf2e8] flex items-center justify-center text-amber-700 group-hover:scale-110 transition-transform">
                        <Bone className="w-4 h-4 text-amber-700" />
                      </div>
                      <span>Bộ xương</span>
                    </button>
                    <button
                      onClick={() => {
                        setActiveSystems(new Set(["muscular", "skeletal"]));
                        selectMesh(null);
                      }}
                      className="w-full p-2 rounded-xl bg-[#f7f9f4] hover:bg-[#edf2e8] border border-[#dce4d5] flex items-center gap-2.5 text-xs font-semibold text-[#3d584a] hover:text-[#243f32] transition-all group"
                    >
                      <div className="w-7 h-7 rounded-lg bg-[#edf2e8] flex items-center justify-center text-rose-700 group-hover:scale-110 transition-transform">
                        <Activity className="w-4 h-4 text-rose-700" />
                      </div>
                      <span>Hệ cơ bắp & Xương</span>
                    </button>
                    <button
                      onClick={showAllSystems}
                      className="w-full p-2 rounded-xl bg-gradient-to-r from-sky-50 to-indigo-50 hover:from-sky-50 hover:to-indigo-50 border border-sky-500/50 flex items-center gap-2.5 text-xs font-bold text-sky-700 hover:text-[#243f32] transition-all group shadow-md"
                    >
                      <div className="w-7 h-7 rounded-lg bg-sky-50 flex items-center justify-center text-sky-700 group-hover:scale-110 transition-transform">
                        <Globe className="w-4 h-4 text-sky-700" />
                      </div>
                      <span>Đầy đủ cơ thể (14 hệ)</span>
                    </button>
                  </div>

                  <button
                    onClick={() => {
                      flyCameraTo(
                        new THREE.Vector3(0, 0.15, 0),
                        new THREE.Vector3(0, 0.15, 2.35),
                      );
                    }}
                    className="w-full mt-2 py-2 rounded-xl bg-[#f7f9f4] hover:bg-[#edf2e8] border border-[#dce4d5] text-xs font-semibold text-sky-700 flex items-center justify-center gap-2 transition-all shadow-md"
                  >
                    <Lightbulb className="w-3.5 h-3.5 text-amber-700" />
                    <span>Tìm hiểu</span>
                  </button>
                </div>
              </div>
            ) : (
              /* Systems Panel */
              <div className="space-y-3">
                {/* Category Chips: Click vào để chọn và bật nhóm hệ tương ứng */}
                <div className="flex gap-1 overflow-x-auto custom-scrollbar pb-1">
                  {ANATOMY_CATEGORIES.map((cat) => (
                    <button
                      key={cat.id}
                      onClick={() => toggleCategorySystems(cat.id)}
                      className={`px-2.5 py-1 rounded-lg text-[10px] font-semibold whitespace-nowrap transition-all border ${
                        activeCategory === cat.id
                          ? "bg-sky-600 border-sky-500 text-white shadow-sm"
                          : "bg-[#f7f9f4] border-[#dce4d5] text-[#3d584a] hover:text-[#3d584a] hover:bg-[#edf2e8]"
                      }`}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>

                {/* Batch Action Bar: Bật tất cả / Ẩn tất cả */}
                <div className="flex items-center justify-between px-1 text-[11px] font-medium text-[#3d584a] border-b border-[#dce4d5] pb-1.5">
                  <span className="flex items-center gap-1.5">
                    <span className="text-[10px] uppercase font-bold text-[#3d584a] tracking-wider">
                      Hệ cơ quan
                    </span>
                    <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-[#edf2e8] text-sky-700 font-mono">
                      {Array.from(activeSystems).length}/
                      {ANATOMY_SYSTEMS.length} bật
                    </span>
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={showAllSystems}
                      className="px-2 py-0.5 rounded-md bg-sky-600 hover:bg-sky-500 text-white text-[10px] font-bold transition-all shadow-sm flex items-center gap-1"
                      title="Hiện đầy đủ cơ thể: bật cả 14 hệ (Hệ cơ, Khung xương, Mạch máu, Thần kinh...)"
                    >
                      <span>Bật tất cả</span>
                    </button>
                    <button
                      onClick={hideAllSystems}
                      className="px-2 py-0.5 rounded-md bg-[#edf2e8] hover:bg-[#edf2e8] text-[#3d584a] hover:text-[#3d584a] border border-[#dce4d5] text-[10px] transition-all"
                      title="Tắt các hệ để chọn xem riêng biệt"
                    >
                      Ẩn hết
                    </button>
                  </div>
                </div>

                {/* Systems List */}
                <div className="space-y-1 max-h-[calc(100vh-320px)] overflow-y-auto custom-scrollbar pr-0.5">
                  {filteredSystems.map((sys) => {
                    const isVisible = activeSystems.has(sys.id);
                    return (
                      <div
                        key={sys.id}
                        className={`px-2.5 py-1.5 rounded-xl border transition-all flex items-center justify-between gap-2 ${
                          isVisible
                            ? "bg-[#f7f9f4] border-[#dce4d5] text-[#3d584a] shadow-sm"
                            : "bg-[#f7f9f4] border-[#dce4d5] text-[#617666] opacity-60"
                        }`}
                      >
                        <button
                          type="button"
                          aria-pressed={isVisible}
                          aria-label={`${isVisible ? "Ẩn" : "Hiện"} ${sys.name}`}
                          onClick={() => toggleSystem(sys.id)}
                          className="flex items-center gap-2 cursor-pointer flex-1 min-w-0"
                        >
                          <span
                            className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                            style={{ backgroundColor: sys.color }}
                          />
                          <span className="text-xs font-semibold truncate leading-tight text-[#3d584a]">
                            {sys.name}
                          </span>
                        </button>
                        <div className="flex items-center gap-1 flex-shrink-0">
                          <button
                            onClick={() => isolateSystem(sys.id)}
                            aria-label={`Chỉ xem ${sys.name}`}
                            className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-sky-50 text-sky-700 border border-sky-200 hover:bg-sky-50"
                          >
                            Xem riêng
                          </button>
                          <button
                            onClick={() => toggleSystem(sys.id)}
                            aria-pressed={isVisible}
                            aria-label={`${isVisible ? "Tắt" : "Bật"} ${sys.name}`}
                            className={`p-1 rounded ${
                              isVisible
                                ? "text-sky-700 hover:bg-[#edf2e8]"
                                : "text-[#617666] hover:bg-[#edf2e8]"
                            }`}
                          >
                            <svg
                              className="w-3.5 h-3.5"
                              fill="none"
                              viewBox="0 0 24 24"
                              stroke="currentColor"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                              />
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
                              />
                            </svg>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Left Panel Footer: Smart Labels & Sources (Ảnh 2) */}
          <div className="p-3 border-t border-[#dce4d5] bg-[#f7f9f4] space-y-1.5 flex-shrink-0">
            <button
              onClick={() => setSmartLabels(!smartLabels)}
              className="w-full py-1.5 px-3 rounded-xl bg-[#f7f9f4] hover:bg-[#edf2e8] border border-[#dce4d5] text-xs text-[#3d584a] flex items-center justify-between transition-colors"
            >
              <span className="flex items-center gap-2">
                <svg
                  className="w-3.5 h-3.5 text-sky-700"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z"
                  />
                </svg>
                <span>Nhãn thông minh</span>
              </span>
              <span
                className={`w-2 h-2 rounded-full ${smartLabels ? "bg-sky-400" : "bg-slate-600"}`}
              />
            </button>

            <div className="flex items-center justify-between text-[10px] text-[#617666] px-1 pt-1">
              <span>Nguồn và ghi công</span>
              <span>FMA Anatomy</span>
            </div>
          </div>
        </div>

        {/* Center: 3D Viewport */}
        <div className="atlas-viewport flex-1 min-w-0 min-h-0 h-full relative overflow-hidden flex flex-col bg-[#f7f9f4]">
          {/* Top-Left Tag: Cấu trúc đang hiện (Ảnh 2) */}
          <div className="absolute top-4 left-4 z-10 pointer-events-none">
            <span className="px-3 py-1 rounded-full bg-[#f7f9f4] backdrop-blur-md border border-[#dce4d5] text-[11px] font-semibold text-[#3d584a]">
              Cấu trúc đang hiện:{" "}
              {allMeshesRef.current.filter((m) => m.visible).length}
            </span>
          </div>

          {/* Top-Right Zoom and Reset Controls (Ảnh 2) */}
          <div className="absolute top-4 right-4 z-10 flex items-center gap-1.5 bg-[#f7f9f4] backdrop-blur-md p-1 rounded-xl border border-[#dce4d5] shadow-xl">
            <button
              onClick={() => {
                if (cameraRef.current && controlsRef.current) {
                  const target = controlsRef.current.target;
                  const dir = cameraRef.current.position.clone().sub(target);
                  cameraRef.current.position
                    .copy(target)
                    .add(dir.multiplyScalar(1.3));
                  controlsRef.current.update();
                }
              }}
              className="p-1.5 rounded-lg text-[#3d584a] hover:text-[#243f32] hover:bg-[#edf2e8] transition-colors"
              title="Thu nhỏ (Zoom xa)"
            >
              <svg
                className="w-4 h-4"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM13 10H7"
                />
              </svg>
            </button>
            <button
              onClick={() => {
                if (cameraRef.current && controlsRef.current) {
                  const target = controlsRef.current.target;
                  const dir = cameraRef.current.position.clone().sub(target);
                  cameraRef.current.position
                    .copy(target)
                    .add(dir.multiplyScalar(0.75));
                  controlsRef.current.update();
                }
              }}
              className="p-1.5 rounded-lg text-[#3d584a] hover:text-[#243f32] hover:bg-[#edf2e8] transition-colors"
              title="Phóng to"
            >
              <svg
                className="w-4 h-4"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM10 7v3m0 0v3m0-3h3m-3 0H7"
                />
              </svg>
            </button>
            <button
              onClick={() => setCameraAngle("reset")}
              className="p-1.5 rounded-lg text-[#3d584a] hover:text-[#243f32] hover:bg-[#edf2e8] transition-colors"
              title="Đặt lại góc nhìn"
            >
              <svg
                className="w-4 h-4"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                />
              </svg>
            </button>
          </div>

          {/* 3D Smart Pin Label */}
          <div
            ref={pinBadgeRef}
            style={{ display: "none" }}
            className="absolute top-0 left-0 z-20 pointer-events-none items-center gap-1.5 bg-[#f7f9f4] border border-sky-400/80 px-2.5 py-1 rounded-full shadow-2xl backdrop-blur-md transition-opacity"
          >
            <span className="w-2 h-2 rounded-full bg-pink-500 shadow-sm animate-pulse" />
            <span className="text-[11px] font-bold text-sky-700 tracking-wider">
              {selectedStructure?.viName || selectedStructure?.name}
            </span>
            {selectedStructure?.conceptId && (
              <span className="text-[9px] font-mono text-[#3d584a]">
                ({selectedStructure.conceptId})
              </span>
            )}
          </div>

          {/* Floating Center Button: Quay lại toàn thân (Ảnh 4) */}
          {selectedStructure && (
            <div className="absolute bottom-36 left-1/2 -translate-x-1/2 z-30">
              <button
                onClick={() => {
                  selectMesh(null);
                  setCameraAngle("reset");
                }}
                className="px-4 py-2 rounded-full bg-[#f7f9f4] hover:bg-[#edf2e8] border border-[#dce4d5] backdrop-blur-md text-xs font-semibold text-[#3d584a] hover:text-[#243f32] shadow-2xl flex items-center gap-2 transition-all hover:scale-105 ring-1 ring-sky-500/20"
              >
                <svg
                  className="w-3.5 h-3.5 text-sky-700"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                  />
                </svg>
                <span>Quay lại toàn thân</span>
              </button>
            </div>
          )}

          {/* Floating Bottom Bar: Angles + Explode Slider */}
          <div className="atlas-navigation-dock">
            {/* Row 1: Angles & Gender & Zoom */}
            <div className="atlas-view-controls flex items-center justify-between gap-1.5 text-xs flex-wrap">
              <div className="flex items-center gap-1 bg-[#f7f9f4] p-1 rounded-xl border border-[#dce4d5]">
                <button
                  onClick={() => setCameraAngle("front")}
                  aria-pressed={activeView === "front"}
                  className="px-2.5 py-1 rounded-lg font-medium text-[#3d584a] hover:text-[#243f32] hover:bg-[#edf2e8] transition-all"
                >
                  Mặt trước
                </button>
                <button
                  onClick={() => setCameraAngle("back")}
                  aria-pressed={activeView === "back"}
                  className="px-2.5 py-1 rounded-lg font-medium text-[#3d584a] hover:text-[#243f32] hover:bg-[#edf2e8] transition-all"
                >
                  Mặt sau
                </button>
                <button
                  onClick={() => setCameraAngle("side")}
                  aria-pressed={activeView === "side"}
                  className="px-2.5 py-1 rounded-lg font-medium text-[#3d584a] hover:text-[#243f32] hover:bg-[#edf2e8] transition-all"
                >
                  Mặt bên
                </button>
                <button
                  onClick={() => setCameraAngle("perspective")}
                  aria-pressed={activeView === "perspective"}
                  className="px-2.5 py-1 rounded-lg font-medium text-[#3d584a] hover:text-[#243f32] hover:bg-[#edf2e8] transition-all"
                >
                  Phối cảnh
                </button>
              </div>

              {/* Gender selector */}
              <div className="flex items-center bg-[#f7f9f4] p-1 rounded-xl border border-[#dce4d5] text-xs">
                <button
                  onClick={() => {
                    if (gender !== "male") {
                      setGender("male");
                      loadAtlas("male");
                    }
                  }}
                  className={`px-2.5 py-1 rounded-lg font-medium transition-all ${
                    gender === "male"
                      ? "bg-[#edf2e8] text-[#243f32] shadow-sm"
                      : "text-[#3d584a] hover:text-[#3d584a]"
                  }`}
                >
                  Nam
                </button>
                <button
                  onClick={() => {
                    if (gender !== "female") {
                      setGender("female");
                      loadAtlas("female");
                    }
                  }}
                  className={`px-2.5 py-1 rounded-lg font-medium transition-all ${
                    gender === "female"
                      ? "bg-pink-700 text-white shadow-sm"
                      : "text-[#3d584a] hover:text-[#3d584a]"
                  }`}
                >
                  Nữ
                </button>
              </div>

              {/* Quick Zoom buttons */}
              <div className="flex items-center gap-1 bg-[#f7f9f4] p-1 rounded-xl border border-[#dce4d5] text-xs">
                <button
                  onClick={() => {
                    window.dispatchEvent(
                      new CustomEvent("bio-hand-zoom", {
                        detail: { factor: 0.8 },
                      }),
                    );
                    playLabSound("pick");
                  }}
                  className="p-1 px-1.5 rounded-lg text-[#3d584a] hover:text-[#243f32] hover:bg-[#edf2e8] transition-all font-bold flex items-center justify-center"
                  title="Phóng to"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => {
                    window.dispatchEvent(
                      new CustomEvent("bio-hand-zoom", {
                        detail: { factor: 1.25 },
                      }),
                    );
                    playLabSound("pick");
                  }}
                  className="p-1 px-1.5 rounded-lg text-[#3d584a] hover:text-[#243f32] hover:bg-[#edf2e8] transition-all font-bold flex items-center justify-center"
                  title="Thu nhỏ"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Row 2: Thanh Phân tách cấu trúc ra xa nhau (Explode 3D) */}
            <div className="atlas-explode-controls flex items-center justify-between gap-3 text-xs">
              <span className="text-[12px] font-bold text-sky-700 whitespace-nowrap flex items-center gap-1.5">
                <Layers className="w-4 h-4 text-sky-700" />
                <span>Phân tách cấu trúc:</span>
              </span>
              <div className="flex-1 flex items-center gap-1.5 sm:gap-2">
                <button
                  onClick={() =>
                    setExplodeLevel((prev) => Math.max(0, prev - 15))
                  }
                  className="w-7 h-7 rounded-lg bg-[#edf2e8] hover:bg-slate-100 text-sky-700 font-bold flex items-center justify-center shrink-0 border border-[#dce4d5] active:scale-95 transition-all text-sm cursor-pointer shadow-sm"
                  title="Thu bớt khoảng cách phân tách (-15%)"
                >
                  -
                </button>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={explodeLevel}
                  onChange={(e) => setExplodeLevel(Number(e.target.value))}
                  className="flex-1 h-3 bg-[#edf2e8] rounded-lg appearance-none cursor-pointer accent-sky-400 py-1"
                  title="Kéo thanh trượt để phân tách các cấu trúc giải phẫu ra xa nhau"
                />
                <button
                  onClick={() =>
                    setExplodeLevel((prev) => Math.min(100, prev + 15))
                  }
                  className="w-7 h-7 rounded-lg bg-[#edf2e8] hover:bg-slate-100 text-sky-700 font-bold flex items-center justify-center shrink-0 border border-[#dce4d5] active:scale-95 transition-all text-sm cursor-pointer shadow-sm"
                  title="Tăng thêm khoảng cách phân tách (+15%)"
                >
                  +
                </button>
                <span className="font-mono text-xs text-sky-700 w-11 text-center font-bold bg-sky-50 px-1.5 py-1 rounded-lg border border-sky-200 shrink-0">
                  {explodeLevel}%
                </span>
                <button
                  onClick={() => setExplodeLevel(0)}
                  className="px-2.5 py-1 rounded-lg bg-[#edf2e8] hover:bg-slate-100 text-[#3d584a] hover:text-[#243f32] transition-colors flex items-center gap-1 text-[11px] font-medium shrink-0 cursor-pointer border border-[#dce4d5]"
                  title="Thu về trạng thái giải phẫu ban đầu (0%)"
                >
                  <svg
                    className="w-3.5 h-3.5 text-sky-700"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                    />
                  </svg>
                  <span>Thu về</span>
                </button>
              </div>
            </div>

            <details className="atlas-gesture-hints">
              <summary>Minh họa ký hiệu tay</summary>
              <div className="atlas-gesture-drawings">
                <figure>
                  <SymbolDrawing sign="fist" />
                  <figcaption>Nắm tay · xoay</figcaption>
                </figure>
                <figure>
                  <SymbolDrawing sign="victory" />
                  <figcaption>Hai ngón V · phóng to</figcaption>
                </figure>
                <figure>
                  <SymbolDrawing sign="shaka" />
                  <figcaption>Ngón cái + út · thu nhỏ</figcaption>
                </figure>
                <figure>
                  <SymbolDrawing sign="point" />
                  <figcaption>Ngón trỏ · chọn chi tiết</figcaption>
                </figure>
              </div>
            </details>
          </div>

          {/* Compass Orientation Gizmo (Bottom Right) */}
          <div className="absolute bottom-4 right-4 z-10 hidden sm:flex items-center justify-center w-12 h-12 rounded-full bg-[#f7f9f4] backdrop-blur-md border border-[#dce4d5] text-[10px] text-[#3d584a] font-mono shadow-xl pointer-events-none">
            <span className="absolute top-1 text-[9px] font-bold">S</span>
            <span className="absolute left-1.5 text-[9px] font-bold">R</span>
            <span className="text-[10px] font-bold text-sky-700">A</span>
            <span className="absolute right-1.5 text-[9px] font-bold">L</span>
            <span className="absolute bottom-1 text-[9px] font-bold">I</span>
          </div>

          {/* Canvas Element Container */}
          <div
            ref={containerRef}
            onPointerDown={(e) => {
              pointerDownPosRef.current = { x: e.clientX, y: e.clientY };
            }}
            onClick={handleCanvasClick}
            className="atlas-canvas cursor-grab active:cursor-grabbing"
          />
        </div>

        {/* Right: Structure Inspector Sidebar (Desktop: Sidebar, Mobile: Slide-up Drawer) */}
        <div
          id="atlas-details-panel"
          className={`atlas-details-panel fixed lg:relative inset-x-0 bottom-14 top-0 lg:top-0 z-30 lg:z-20 w-full lg:w-80 flex-shrink-0 bg-[#f7f9f4] border-t lg:border-t-0 lg:border-l border-[#dce4d5] flex flex-col h-[calc(100%-3.5rem)] lg:h-full overflow-hidden ${
            mobileActiveTab === "details"
              ? "translate-x-0 shadow-2xl"
              : "translate-x-full lg:translate-x-0"
          }`}
        >
          {/* Mobile Sheet Close Bar */}
          <div className="lg:hidden flex items-center justify-between px-4 py-2.5 bg-[#f7f9f4] border-b border-[#dce4d5] flex-shrink-0">
            <span className="text-xs font-bold text-rose-700 uppercase tracking-wider flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-rose-400 animate-pulse" />
              <span>Chi tiết cấu trúc giải phẫu</span>
            </span>
            <button
              onClick={() => closePanel("details")}
              className="p-1 rounded-lg bg-[#edf2e8] text-[#3d584a] hover:text-[#243f32] flex items-center gap-1 text-xs px-2 active:scale-95 transition-all"
            >
              <span>Đóng</span>
              <svg
                className="w-4 h-4"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </button>
          </div>
          {/* Header */}
          <div className="p-3.5 border-b border-[#dce4d5] bg-[#f7f9f4] flex items-center justify-between flex-shrink-0">
            {selectedStructure ? (
              <button
                onClick={() => selectMesh(null)}
                className="text-xs font-bold text-[#3d584a] hover:text-[#243f32] flex items-center gap-1.5 transition-colors"
              >
                <svg
                  className="w-4 h-4 text-sky-700"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M10 19l-7-7m0 0l7-7m-7 7h18"
                  />
                </svg>
                <span>Quay lại duyệt</span>
              </button>
            ) : (
              <h3 className="text-xs font-bold text-[#3d584a] uppercase tracking-wider flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-sky-400" />
                <span>Khám phá Giải phẫu</span>
              </h3>
            )}
            {selectedStructure && (
              <button
                onClick={() => selectMesh(null)}
                className="text-[#3d584a] hover:text-[#243f32] p-1 rounded-md hover:bg-[#edf2e8]"
                title="Đóng chi tiết"
              >
                <svg
                  className="w-4 h-4"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </button>
            )}
          </div>

          {/* Body Content */}
          <div className="flex-1 overflow-y-auto p-4 custom-scrollbar text-xs">
            {selectedStructure ? (
              /* Selected Structure Details (Ảnh 4) */
              <div className="h-full flex flex-col justify-between space-y-4">
                <div className="space-y-3.5">
                  <div className="border-b border-[#dce4d5] pb-3">
                    <div className="flex items-center gap-2 mb-1">
                      <span
                        className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                        style={{
                          backgroundColor: selectedStructure.systemColor,
                        }}
                      />
                      <span className="text-[10px] font-bold text-[#3d584a] uppercase tracking-wider">
                        {selectedStructure.systemName.toUpperCase()} · CẤU TRÚC
                        RIÊNG LẺ
                      </span>
                    </div>
                    <h4 className="text-base font-bold text-[#243f32] leading-tight">
                      {selectedStructure.viName}
                    </h4>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-xs text-sky-700 italic">
                        {selectedStructure.enName}
                      </span>
                      {selectedStructure.conceptId && (
                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[#edf2e8] text-[#3d584a] border border-[#dce4d5]">
                          {selectedStructure.conceptId}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-[#3d584a] mt-2.5 leading-relaxed bg-[#f7f9f4] p-2.5 rounded-xl border border-[#dce4d5]">
                      {selectedStructure.description}
                    </p>
                  </div>

                  {/* 3D Linked Organ Card (Ảnh 4) */}
                  {(() => {
                    const sys = selectedStructure.system;
                    const structLower = (
                      selectedStructure.id +
                      " " +
                      selectedStructure.name +
                      " " +
                      (selectedStructure.viName || "")
                    ).toLowerCase();

                    let linked = {
                      id: "heart",
                      name: "Tim",
                      image: "/images/organs/heart.webp",
                    };
                    // 1. TIM (Cardiac / Heart): Ưu tiên cao nhất khi thuộc hệ tuần hoàn hoặc tên liên quan tim/nhĩ/thất
                    if (
                      sys === "cardiac" ||
                      /\b(heart|cardiac|cor|atrium|ventricle|myocard|endocard|pericard|mitral|tricuspid|aortic valve|pulmonary valve)\b/i.test(
                        structLower,
                      ) ||
                      structLower.includes("tim") ||
                      structLower.includes("tâm nhĩ") ||
                      structLower.includes("tâm thất") ||
                      structLower.includes("van tim")
                    ) {
                      linked = {
                        id: "heart",
                        name: "Tim",
                        image: "/images/organs/heart.webp",
                      };
                    } else if (
                      // 2. THẬN (Kidney / Urinary): Chỉ nhận khi đúng cơ quan tiết niệu/thận, tuyệt đối không bắt nhầm phrenic/hoành
                      sys === "urinary" ||
                      /\b(kidney|renal|renes|nephr|ureter|bladder|urethra)\b/i.test(
                        structLower,
                      ) ||
                      structLower.includes("thận") ||
                      structLower.includes("tiết niệu") ||
                      structLower.includes("bàng quang") ||
                      structLower.includes("niệu quản")
                    ) {
                      linked = {
                        id: "kidney",
                        name: "Thận",
                        image: "/images/organs/kidneys.webp",
                      };
                    } else if (
                      sys === "respiratory" ||
                      /\b(lung|pulmon|bronch|trachea|alveol|pleura)\b/i.test(
                        structLower,
                      ) ||
                      structLower.includes("phổi") ||
                      structLower.includes("khí quản") ||
                      structLower.includes("phế quản")
                    ) {
                      linked = {
                        id: "lungs",
                        name: "Phổi",
                        image: "/images/organs/lungs.webp",
                      };
                    } else if (
                      sys === "nervous" ||
                      /\b(brain|cerebr|cerebell|encephal|neuron|cortex|medulla)\b/i.test(
                        structLower,
                      ) ||
                      structLower.includes("não") ||
                      structLower.includes("tủy") ||
                      structLower.includes("tiểu não")
                    ) {
                      linked = {
                        id: "brain",
                        name: "Não",
                        image: "/images/organs/brain.webp",
                      };
                    } else if (
                      /\b(liver|hepat|bile|gallbladder)\b/i.test(structLower) ||
                      structLower.includes("gan") ||
                      structLower.includes("mật")
                    ) {
                      linked = {
                        id: "liver",
                        name: "Gan",
                        image: "/images/organs/liver.webp",
                      };
                    } else if (
                      /\b(stomach|gaster|gastric)\b/i.test(structLower) ||
                      structLower.includes("dạ dày") ||
                      structLower.includes("bao tử")
                    ) {
                      linked = {
                        id: "stomach",
                        name: "Dạ dày",
                        image: "/images/organs/stomach.webp",
                      };
                    } else if (
                      /\b(pancreas|pancreatic)\b/i.test(structLower) ||
                      structLower.includes("tụy")
                    ) {
                      linked = {
                        id: "pancreas",
                        name: "Tụy",
                        image: "/images/organs/pancreas.webp",
                      };
                    } else if (
                      /\b(eye|eyeball|ocular|retina|cornea)\b/i.test(
                        structLower,
                      ) ||
                      structLower.includes("mắt") ||
                      structLower.includes("nhãn cầu")
                    ) {
                      linked = {
                        id: "eyeball",
                        name: "Nhãn cầu (Mắt)",
                        image: "/images/organs/eyeball.webp",
                      };
                    } else if (
                      /\b(intestine|colon|duodenum|jejunum|ileum|rectum|cecum)\b/i.test(
                        structLower,
                      ) ||
                      structLower.includes("ruột") ||
                      structLower.includes("tràng")
                    ) {
                      linked = {
                        id: "intestine",
                        name: "Ruột & Tiêu hóa",
                        image: "/images/organs/intestine.webp",
                      };
                    } else {
                      const organMap: Record<
                        string,
                        { id: string; name: string; image: string }
                      > = {
                        cardiac: {
                          id: "heart",
                          name: "Tim",
                          image: "/images/organs/heart.webp",
                        },
                        nervous: {
                          id: "brain",
                          name: "Não",
                          image: "/images/organs/brain.webp",
                        },
                        digestive: {
                          id: "stomach",
                          name: "Dạ dày",
                          image: "/images/organs/stomach.webp",
                        },
                        respiratory: {
                          id: "lungs",
                          name: "Phổi",
                          image: "/images/organs/lungs.webp",
                        },
                        urinary: {
                          id: "kidney",
                          name: "Thận",
                          image: "/images/organs/kidneys.webp",
                        },
                        endocrine: {
                          id: "pancreas",
                          name: "Tụy",
                          image: "/images/organs/pancreas.webp",
                        },
                        sensory: {
                          id: "eyeball",
                          name: "Nhãn cầu",
                          image: "/images/organs/eyeball.webp",
                        },
                      };
                      linked = organMap[sys] || {
                        id: "heart",
                        name: "Tim",
                        image: "/images/organs/heart.webp",
                      };
                    }
                    return (
                      <div
                        onClick={() => onNavigateToOrgan?.(linked.id)}
                        className="p-3 rounded-2xl bg-gradient-to-r from-sky-50 to-indigo-50 border border-sky-500/40 shadow-lg cursor-pointer hover:border-sky-400 transition-all group"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-12 rounded-xl bg-[#f7f9f4] border border-sky-500/40 overflow-hidden p-0.5 flex-shrink-0">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={linked.image}
                              alt={linked.name}
                              className="w-full h-full object-contain group-hover:scale-110 transition-transform"
                            />
                          </div>
                          <div className="flex-1 min-w-0">
                            <span className="text-xs font-bold text-[#243f32] block group-hover:text-sky-700 transition-colors">
                              Khám phá ở dạng 3D
                            </span>
                            <span className="text-[11px] text-sky-700 block font-medium">
                              {linked.name}
                            </span>
                          </div>
                          <div className="w-8 h-8 rounded-lg bg-sky-500/20 text-sky-700 flex items-center justify-center flex-shrink-0 group-hover:bg-sky-500 group-hover:text-[#243f32] transition-all">
                            <svg
                              className="w-4 h-4"
                              fill="none"
                              viewBox="0 0 24 24"
                              stroke="currentColor"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"
                              />
                            </svg>
                          </div>
                        </div>
                      </div>
                    );
                  })()}

                  {/* System Functional Info */}
                  {(() => {
                    const sysDef = ANATOMY_SYSTEMS.find(
                      (s) => s.id === selectedStructure.system,
                    );
                    if (!sysDef) return null;
                    return (
                      <div className="p-3 bg-[#f7f9f4] border border-[#dce4d5] rounded-xl space-y-1">
                        <span className="text-[10px] font-bold text-sky-700 uppercase tracking-wider block">
                          VỀ HỆ NÀY
                        </span>
                        <p className="text-[#3d584a] leading-relaxed text-[11px]">
                          {sysDef.description}
                        </p>
                      </div>
                    );
                  })()}
                </div>

                {/* Big Blue-Indigo Action Button (Ảnh 4) */}
                <div className="pt-3 border-t border-[#dce4d5]">
                  <button
                    onClick={toggleIsolate}
                    className={`w-full py-3 px-4 rounded-2xl text-xs font-bold flex items-center justify-center gap-2 transition-all shadow-xl ${
                      isIsolated
                        ? "bg-[#edf2e8] text-[#3d584a] border border-[#dce4d5] hover:bg-slate-100"
                        : "bg-indigo-600 hover:bg-indigo-500 text-white shadow-indigo-600/30 hover:scale-[1.02]"
                    }`}
                  >
                    <svg
                      className="w-4 h-4"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4"
                      />
                    </svg>
                    <span>
                      {isIsolated
                        ? "Hiện cấu trúc xung quanh"
                        : "Chỉ hiện cấu trúc này"}
                    </span>
                  </button>
                </div>
              </div>
            ) : (
              /* Initial Right Sidebar (Ảnh 2) */
              <div className="flex flex-col gap-6">
                <div className="space-y-4">
                  <div>
                    <span className="text-[10px] font-bold tracking-wider uppercase text-[#3d584a] block mb-1">
                      KHÁM PHÁ GIẢI PHẪU
                    </span>
                    <h4 className="text-base font-bold text-[#243f32] mb-1.5 leading-snug">
                      Bắt đầu quan sát cơ thể
                    </h4>
                    <p className="text-xs text-[#3d584a] leading-relaxed">
                      Chọn hệ cơ quan ở bên trái để bật, ẩn hoặc quan sát riêng.
                      Nhấp một cấu trúc trên cơ thể để xem tên và phần giải
                      thích tại đây.
                    </p>
                  </div>

                  <ol className="atlas-start-guide">
                    <li>
                      <span>01</span>
                      <div>
                        <strong>Chọn nội dung</strong>
                        <p>
                          Dùng “Các hệ cơ quan” hoặc “Các vùng” ở danh mục bên
                          trái.
                        </p>
                      </div>
                    </li>
                    <li>
                      <span>02</span>
                      <div>
                        <strong>Quan sát mô hình</strong>
                        <p>
                          Kéo để xoay, cuộn để thu phóng. Chọn góc nhìn ở thanh
                          dưới.
                        </p>
                      </div>
                    </li>
                    <li>
                      <span>03</span>
                      <div>
                        <strong>Tìm hiểu cấu trúc</strong>
                        <p>
                          Nhấp vào cơ thể để làm sáng một phần và đọc chú giải.
                        </p>
                      </div>
                    </li>
                  </ol>

                  {/* 3 Featured Organ Cards with Real 3D Images (Ảnh 2) */}
                  <div className="space-y-2 pt-1">
                    {[
                      {
                        id: "heart",
                        name: "Tim",
                        system: "cardiac",
                        image: "/images/organs/heart.webp",
                        angle: "chest" as const,
                      },
                      {
                        id: "brain",
                        name: "Não",
                        system: "nervous",
                        image: "/images/organs/brain.webp",
                        angle: "head" as const,
                      },
                      {
                        id: "liver",
                        name: "Gan",
                        system: "digestive",
                        image: "/images/organs/liver.webp",
                        angle: "abdomen" as const,
                      },
                    ].map((organ) => (
                      <button
                        key={organ.id}
                        onClick={() => selectOrganInBody(organ.id)}
                        className="w-full p-2.5 rounded-2xl bg-[#f7f9f4] hover:bg-[#edf2e8] border border-[#dce4d5] transition-all flex items-center justify-between group text-left"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-11 h-11 rounded-xl bg-[#f7f9f4] border border-[#dce4d5] overflow-hidden flex-shrink-0 flex items-center justify-center p-0.5">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={organ.image}
                              alt={organ.name}
                              className="w-full h-full object-contain group-hover:scale-110 transition-transform"
                            />
                          </div>
                          <div>
                            <span className="text-sm font-bold text-[#243f32] group-hover:text-sky-700 transition-colors block">
                              {organ.name}
                            </span>
                            <span className="text-[10px] text-[#3d584a]">
                              Khám phá tiêu bản 3D
                            </span>
                          </div>
                        </div>
                        <svg
                          className="w-4 h-4 text-[#617666] group-hover:text-sky-700 group-hover:translate-x-0.5 transition-all"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M9 5l7 7-7 7"
                          />
                        </svg>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Guided Tour Button & Bottom Note (Ảnh 2) */}
                <div className="space-y-3 pt-3">
                  <button
                    onClick={() => setCameraAngle("chest")}
                    className="w-full py-2.5 px-4 rounded-2xl bg-[#edf2e8] hover:bg-[#edf2e8] text-[#3d584a] text-xs font-semibold flex items-center justify-center gap-2 border border-[#dce4d5] transition-all shadow-md"
                  >
                    <svg
                      className="w-4 h-4 text-sky-700"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z"
                      />
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                      />
                    </svg>
                    <span>Khám phá có hướng dẫn</span>
                  </button>
                  <p className="text-[10px] text-[#617666] leading-relaxed text-center px-2">
                    Chọn mô hình để xem kỹ một cấu trúc. Kéo để xoay, cuộn để
                    thu phóng.
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Footer Guide */}
          <div className="p-2.5 border-t border-[#dce4d5] bg-[#f7f9f4] text-[10px] text-[#3d584a] flex items-center justify-between flex-shrink-0">
            <span>Xoay: Chuột trái · Phóng to: Cuộn</span>
            <span className="text-sky-700 font-medium">Atlas Giải phẫu</span>
          </div>
        </div>
      </div>

      {/* Mobile Navigation Dock (Switch between 3D Canvas, Systems List, Structure Details) */}
      <div className="lg:hidden absolute bottom-2 left-3 right-3 z-40 bg-[#f7f9f4] backdrop-blur-xl border border-[#dce4d5] rounded-2xl p-1 shadow-2xl flex items-center justify-around text-xs select-none">
        <button
          onClick={() => {
            setMobileActiveTab("3d");
          }}
          className={`flex-1 py-2 rounded-xl font-bold transition-all flex items-center justify-center gap-1.5 active:scale-95 ${
            mobileActiveTab === "3d"
              ? "bg-cyan-600 text-white shadow-md shadow-cyan-600/30"
              : "text-[#3d584a] hover:text-[#243f32]"
          }`}
        >
          <Activity className="w-3.5 h-3.5" />
          <span>Cơ thể 3D</span>
        </button>
        <button
          onClick={() => openPanel("systems")}
          className={`flex-1 py-2 rounded-xl font-bold transition-all flex items-center justify-center gap-1.5 active:scale-95 ${
            mobileActiveTab === "systems"
              ? "bg-sky-600 text-white shadow-md shadow-sky-600/30"
              : "text-[#3d584a] hover:text-[#243f32]"
          }`}
        >
          <Layers className="w-3.5 h-3.5" />
          <span>Hệ cơ quan ({activeSystems.size})</span>
        </button>
        <button
          onClick={() => openPanel("details")}
          className={`flex-1 py-2 rounded-xl font-bold transition-all flex items-center justify-center gap-1.5 relative active:scale-95 ${
            mobileActiveTab === "details"
              ? "bg-rose-600 text-white shadow-md shadow-rose-600/30"
              : "text-[#3d584a] hover:text-[#243f32]"
          }`}
        >
          <Bone className="w-3.5 h-3.5" />
          <span>Chi tiết</span>
          {selectedStructure && (
            <span className="w-2 h-2 rounded-full bg-rose-400 animate-ping absolute top-1.5 right-3" />
          )}
        </button>
      </div>
    </div>
  );
}
