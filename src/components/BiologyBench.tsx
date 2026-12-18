"use client";
import { WorkspaceGuide } from "@/components/workspace/GuideProvider";
import { guides } from "@/lib/guideCatalog";

import React, {
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
} from "react";
import { useSearchParams } from "next/navigation";
import dynamic from "next/dynamic";
import { getAssignmentById, Assignment } from "@/lib/storage";
import { experiments, Experiment } from "@/lib/experiments";
import BioAssignmentHud from "./biology/BioAssignmentHud";
import { OrganelleItem } from "./biology/data/organellesData";

import PlantCellViewer from "./biology/PlantCellViewer";
import HumanBodyAtlasViewer from "./biology/HumanBodyAtlasViewer";
import BioOrganViewer from "./biology/BioOrganViewer";
import BioHandOverlay from "./biology/BioHandOverlay";
import BioLive3DHandCanvas from "./biology/BioLive3DHandCanvas";
import Lab3DAITutorVoice from "@/components/lab3d/Lab3DAITutorVoice";

import { HandState, createHandState } from "@/lib/handTracking";
import { playLabSound } from "@/components/lab3d/ChemistryRealisticModels";
import { CircleDot, Heart, UserRound, Expand, Shrink } from "lucide-react";
import "./biology/BiologyWorkspace.css";

export type BioTabMode = "cell" | "human" | "organs";

interface BiologyBenchProps {
  externalHandStateRef?: React.MutableRefObject<HandState>;
  hideHandTracker?: boolean;
  studioMode?: boolean;
  externalHandActive?: boolean;
  initialMode?: BioTabMode;
}

export default function BiologyBench({
  externalHandStateRef,
  hideHandTracker = false,
  studioMode = false,
  externalHandActive = false,
  initialMode = "cell",
}: BiologyBenchProps = {}) {
  const searchParams = useSearchParams();
  const assignmentId = searchParams.get("assignment");

  // Assignment & Experiment State
  const [assignment, setAssignment] = useState<Assignment | null>(null);
  const [activeExperiment, setActiveExperiment] = useState<Experiment | null>(
    null,
  );
  const [completedSteps, setCompletedSteps] = useState<number[]>([]);

  // Tab Mode
  const [tabMode, setTabMode] = useState<BioTabMode>(initialMode);
  const [expanded, setExpanded] = useState(false);
  const expansionButtonRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!expanded) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.dispatchEvent(
      new CustomEvent("anatomy-expanded", { detail: { active: true } }),
    );
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setExpanded(false);
        expansionButtonRef.current?.focus();
      }
    };
    window.addEventListener("keydown", escape);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", escape);
      window.dispatchEvent(
        new CustomEvent("anatomy-expanded", { detail: { active: false } }),
      );
    };
  }, [expanded]);
  const [selectedOrganId, setSelectedOrganId] = useState<string>("heart");
  // MẶC ĐỊNH TẮT CAMERA ngoài Lab 3D: chỉ khi người dùng bấm "Bật Camera Tay" mới mở camera
  const [isHandTrackingEnabled, setIsHandTrackingEnabled] = useState(false);
  const internalHandStateRef = useRef<HandState>(createHandState());
  const activeHandStateRef = externalHandStateRef || internalHandStateRef;

  // Load assignment on mount or param change
  useEffect(() => {
    if (!assignmentId) {
      setAssignment(null);
      setActiveExperiment(null);
      return;
    }

    const a = getAssignmentById(assignmentId);
    if (a) {
      setAssignment(a);
      const exp = experiments.find((e) => e.id === a.experimentId);
      if (exp) {
        setActiveExperiment(exp);
        // Automatically switch to best tab
        if (exp.id.includes("cell")) {
          setTabMode("cell");
        } else if (exp.id.includes("human")) {
          setTabMode("human");
        } else {
          setTabMode("organs");
        }
      }
    }
  }, [assignmentId]);

  // Mark step complete
  const markStepComplete = useCallback((stepIdx: number) => {
    setCompletedSteps((prev) =>
      prev.includes(stepIdx) ? prev : [...prev, stepIdx],
    );
  }, []);

  const toggleStep = useCallback((stepIdx: number) => {
    setCompletedSteps((prev) =>
      prev.includes(stepIdx)
        ? prev.filter((i) => i !== stepIdx)
        : [...prev, stepIdx],
    );
  }, []);

  // Track exploration interactions
  const handleOrganelleSelect = useCallback(
    (org: OrganelleItem | null) => {
      if (org && activeExperiment?.id.includes("cell")) {
        markStepComplete(0);
        if (org.id === "cell-wall") markStepComplete(1);
        if (org.id === "chloroplast") markStepComplete(2);
        if (org.id === "vacuole") markStepComplete(3);
        if (org.id === "nucleus" || org.id === "mitochondrion")
          markStepComplete(4);
      }
    },
    [activeExperiment, markStepComplete],
  );

  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center bg-[#f7f9f4] text-slate-600">
        <div className="w-10 h-10 border-3 border-emerald-500 border-t-transparent rounded-full animate-spin mb-3" />
        <p className="text-xs font-medium text-slate-600">
          Đang khởi tạo môi trường 3D...
        </p>
      </div>
    );
  }

  return (
    <div
      className={`biology-workspace w-full h-full flex flex-col bg-[#f7f9f4] text-slate-800 overflow-hidden relative ${studioMode ? "biology-studio-content" : ""} ${expanded ? "biology-focus" : ""}`}
    >
      <WorkspaceGuide
        guide={studioMode ? null : guides[`biology-${tabMode}`]}
      />
      {/* Top Assignment HUD (if in assignment mode) */}
      {assignment && activeExperiment && (
        <BioAssignmentHud
          assignment={assignment}
          experiment={activeExperiment}
          completedSteps={completedSteps}
          onToggleStep={toggleStep}
          onRefreshSubmission={() => {
            if (assignmentId) {
              const fresh = getAssignmentById(assignmentId);
              if (fresh) setAssignment(fresh);
            }
          }}
        />
      )}

      {/* Main Mode Navigation Bar (Sleek Sub-Navigation, Zero Overlap, Mobile-Optimized) */}
      <div
        id="tour-bio-tabs"
        className={`bg-white border-b border-slate-200 px-3 sm:px-5 py-2 z-[35] relative pointer-events-auto flex flex-wrap lg:flex-nowrap items-center ${hideHandTracker ? "justify-center" : "justify-between"} gap-3 flex-shrink-0`}
      >
        {!hideHandTracker && (
          <div className="flex items-center gap-2.5 flex-shrink-0">
            <div className="w-8 h-8 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700">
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
                  d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z"
                />
              </svg>
            </div>
            <div>
              <h2 className="text-xs font-semibold text-slate-800">
                Mô phỏng Sinh học 3D
              </h2>
              <p className="text-[10px] text-slate-600 font-medium">
                Chương trình GDPT 2018
              </p>
            </div>
          </div>
        )}

        <nav className="bio-mode-navigation" aria-label="Không gian Sinh học">
          {(
            [
              { id: "cell", label: "Tế bào", count: 8, Icon: CircleDot },
              {
                id: "human",
                label: "Giải phẫu toàn thân",
                count: 14,
                Icon: UserRound,
              },
              { id: "organs", label: "Cơ quan", count: 9, Icon: Heart },
            ] as const
          ).map(({ id, label, count, Icon }) => (
            <button
              key={id}
              type="button"
              aria-pressed={tabMode === id}
              onClick={() => {
                setTabMode(id);
                playLabSound("pick");
              }}
            >
              <Icon size={16} />
              <span>{label}</span>
              <small>{count}</small>
            </button>
          ))}
        </nav>

        {/* Hand Tracking Toggle & Status */}
        <div className="biology-workspace-actions ml-auto flex items-center gap-3 shrink-0">
          {!studioMode && (
            <button
              ref={expansionButtonRef}
              className="ui-button"
              aria-pressed={expanded}
              aria-label={
                expanded ? "Thu gọn phòng thực hành" : "Mở rộng phòng thực hành"
              }
              onClick={() => setExpanded(!expanded)}
            >
              {expanded ? <Shrink size={15} /> : <Expand size={15} />}
              <span>{expanded ? "Thu gọn" : "Mở rộng"}</span>
            </button>
          )}
          <BioHandOverlay
            currentTab={tabMode}
            onTabChange={setTabMode}
            externalHandStateRef={activeHandStateRef}
            hideTracker={hideHandTracker}
            enabled={isHandTrackingEnabled}
            onEnabledChange={setIsHandTrackingEnabled}
          />
        </div>
      </div>

      {/* Main 3D Workspace Area */}
      <div
        id="tour-bio-workspace"
        className="flex-1 w-full h-full relative overflow-hidden min-h-0"
      >
        {tabMode === "cell" && (
          <PlantCellViewer onOrganelleSelect={handleOrganelleSelect} light />
        )}

        {tabMode === "human" && (
          <HumanBodyAtlasViewer
            light
            expanded={expanded}
            onExpandedChange={setExpanded}
            onStructureSelect={() => {
              if (activeExperiment?.id.includes("human")) {
                markStepComplete(0);
                markStepComplete(1);
                markStepComplete(4);
              }
            }}
            onNavigateToOrgan={(organId) => {
              setSelectedOrganId(organId);
              setTabMode("organs");
            }}
          />
        )}

        {tabMode === "organs" && (
          <BioOrganViewer
            light
            selectedId={selectedOrganId}
            onBackToBody={() => setTabMode("human")}
            onOrganSelect={(org) => setSelectedOrganId(org.id)}
            handStateRef={activeHandStateRef}
          />
        )}

        {/* Unified 3D Hand Overlay & Gesture Dispatcher cho Tế bào, Toàn thân & Nội tạng (Tim, Thận...) */}
        {(hideHandTracker ? externalHandActive : isHandTrackingEnabled) && (
          <BioLive3DHandCanvas
            handStateRef={activeHandStateRef}
            active={true}
            tabMode={tabMode}
          />
        )}

        {/* ── Trợ Lý Sư Phạm Cô Giáo Mai AI (Voice Push-to-Talk Sinh Học 3D) ── */}
        <Lab3DAITutorVoice
          subject="biology"
          handStateRef={activeHandStateRef}
          show3DTeacher={false}
        />
      </div>
    </div>
  );
}
