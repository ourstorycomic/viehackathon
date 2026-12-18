"use client";
import { WorkspaceGuide } from "@/components/workspace/GuideProvider";
import { guides } from "@/lib/guideCatalog";

import React, { useState, useCallback, useRef, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { Chemical, getChemicalById, isLiquidState } from "@/lib/chemicals";
import {
  getReaction,
  getHeatingReaction,
  ReactionResult,
  type ReactionConditions as ReactionContext,
} from "@/lib/reactions";
import { reactionPresentation } from "@/lib/reactionPresentation";
import ReactionConditions, { conditionsForMode, type ConditionMode } from "./ReactionConditions";
import {
  GlasswareType,
  suggestGlassware,
  getTransactionType,
  glasswareNames,
  TransactionType,
} from "@/lib/glassware";
import { Experiment, experiments } from "@/lib/experiments";
import {
  Assignment,
  Submission,
  BadgeDef,
  getAssignmentById,
  getCurrentUser,
  getSubmission,
  submitAssignment,
  recordSubmission,
} from "@/lib/storage";
import Beaker from "./Beaker";
import ChemistryBenchWelcome from "./workspace/ChemistryBenchWelcome";
import PracticeFooter from "./workspace/PracticeFooter";
import { ExperimentVideoLibrary } from "./ExperimentMedia";
import ReactionEffects from "./ReactionEffects";
import ChemicalSelector from "./ChemicalSelector";
import ReactionInfo from "./ReactionInfo";
import ExperimentPanel from "./ExperimentPanel";
import SafetyModal from "./SafetyModal";
import AssignmentQuiz from "./AssignmentQuiz";
import ScienceLab from "./ScienceLab";
import LabHeader from "./LabHeader";
import LabAITutorWidget from "./LabAITutorWidget";
import { useToast } from "./toast";
import {
  FlaskConical,
  RotateCcw,
  X,
  Sparkles,
  FolderOpen,
  Maximize2,
  Minimize2,
  BookOpen,
  Video,
  Award,
  Flame,
  Keyboard,
} from "lucide-react";

export type ActiveReaction = {
  result: ReactionResult;
  startTime: number;
};

// ─── Pour stream overlay component ───
function PourStream({
  color,
  isLiquid,
  position,
  onComplete,
}: {
  color: string;
  isLiquid: boolean;
  position: { left: number; top: number };
  onComplete: () => void;
}) {
  useEffect(() => {
    const t = setTimeout(onComplete, 900);
    return () => clearTimeout(t);
  }, [onComplete]);

  return (
    <div
      className="fixed pointer-events-none z-50"
      style={{ left: position.left, top: position.top, width: 3, height: 120 }}
    >
      {/* Stream line */}
      <div
        className="w-full"
        style={{
          height: "100%",
          background: isLiquid
            ? `linear-gradient(to bottom, ${color}, ${color}dd, transparent)`
            : `linear-gradient(to bottom, ${color}cc, transparent)`,
          borderRadius: "2px",
          filter: "blur(1.5px)",
          opacity: 0.7,
          animation: "pour-trail 0.9s ease-out forwards",
        }}
      />
      {/* Particles for solid dropping */}
      {!isLiquid && (
        <div
          className="absolute left-1/2 -translate-x-1/2 top-0 w-3 h-3 rounded-sm"
          style={{
            backgroundColor: color,
            animation: "drop-solid 0.7s ease-in forwards",
          }}
        />
      )}
    </div>
  );
}

export default function LabBench() {
  const { showToast } = useToast();
  const [chemical1, setChemical1] = useState<Chemical | null>(null);
  const [chemical2, setChemical2] = useState<Chemical | null>(null);
  const [activeReaction, setActiveReaction] = useState<ActiveReaction | null>(
    null,
  );
  const [labStatus, setLabStatus] = useState<"idle" | "reacting" | "complete">(
    "idle",
  );
  const [dragOver, setDragOver] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [touchDraggingChem, setTouchDraggingChem] = useState<Chemical | null>(
    null,
  );
  const [touchGhostPos, setTouchGhostPos] = useState<{
    x: number;
    y: number;
  } | null>(null);
  const [isTheaterMode, setIsTheaterMode] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  useEffect(() => {
    if (!isTheaterMode) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const exit = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsTheaterMode(false);
    };
    window.addEventListener("keydown", exit);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", exit);
    };
  }, [isTheaterMode]);

  const [newBadges, setNewBadges] = useState<BadgeDef[]>([]);
  // Experiments panel
  const [showExperiments, setShowExperiments] = useState(false);

  // Safety acknowledgment modal
  const [safetyModal, setSafetyModal] = useState<{
    chemical: Chemical;
    slot: 1 | 2;
  } | null>(null);
  const safetyAcceptedRef = useRef(false);

  // Pour animation state
  const [pourAnim, setPourAnim] = useState<{
    color: string;
    isLiquid: boolean;
  } | null>(null);
  const [pourPos, setPourPos] = useState<{ left: number; top: number } | null>(
    null,
  );
  const [showTube, setShowTube] = useState(false);

  // Assignment mode (từ /lab?assignment=<id>)
  const searchParams = useSearchParams();
  const [assignment, setAssignment] = useState<Assignment | null>(null);
  const [studentId, setStudentId] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState<Submission | null>(null);
  const [showQuiz, setShowQuiz] = useState(false);

  // Logging & Grading for MVP Requirements
  const [processScore, setProcessScore] = useState<number>(10);
  const [safetyErrors, setSafetyErrors] = useState<string[]>([]);
  const [actionsLog, setActionsLog] = useState<string[]>([]);

  // Glassware
  const [glassware, setGlassware] = useState<GlasswareType>("test-tube");

  // Transaction animation
  const [txnActive, setTxnActive] = useState<{
    type: TransactionType;
    color: string;
  } | null>(null);

  // Track if we've shown the tube
  const tubeVisibleRef = useRef(false);

  // Ref to the beaker area (for positioning the pour stream)
  const beakerAreaRef = useRef<HTMLDivElement | null>(null);

  // Update glassware based on chemicals + reaction
  useEffect(() => {
    const result = activeReaction?.result || null;
    if (chemical1 && chemical2) {
      const g = suggestGlassware(chemical1, chemical2, result);
      setGlassware(g);
    } else {
      setGlassware("test-tube");
    }
  }, [chemical1, chemical2, activeReaction]);

  // Show tube when first chemical is added
  useEffect(() => {
    if (chemical1 && !tubeVisibleRef.current) {
      setShowTube(true);
      tubeVisibleRef.current = true;
    }
    if (!chemical1) {
      setShowTube(false);
      tubeVisibleRef.current = false;
    }
  }, [chemical1]);

  // Measure the beaker position so the pour stream pours into the tube
  useEffect(() => {
    if (pourAnim && showTube && beakerAreaRef.current) {
      const rect = beakerAreaRef.current.getBoundingClientRect();
      setPourPos({ left: rect.left + rect.width / 2 - 1.5, top: rect.top });
    }
  }, [pourAnim, showTube]);

  const triggerPourAnim = useCallback((chemical: Chemical) => {
    const isLiquid = isLiquidState(chemical.state);
    const color = isLiquid
      ? chemical.liquidColor
      : chemical.solidColor || chemical.color;
    setPourAnim({ color, isLiquid });
  }, []);

  const handlePourComplete = useCallback(() => {
    setPourAnim(null);
  }, []);

  const triggerTransaction = useCallback((chemical: Chemical) => {
    const txnType = getTransactionType(chemical);
    const isLiquid = isLiquidState(chemical.state);
    const color = isLiquid
      ? chemical.liquidColor
      : chemical.solidColor || chemical.color;
    setTxnActive({ type: txnType, color });
    setTimeout(() => setTxnActive(null), 900);
  }, []);

  // Place a chemical into a slot, gated by the safety modal for hazardous substances
  const placeChemical = useCallback(
    (slot: 1 | 2, chemical: Chemical) => {
      const hazardous =
        chemical.hazardous ||
        chemical.corrosive ||
        chemical.toxic ||
        chemical.flammable;
      if (hazardous && !safetyAcceptedRef.current) {
        setSafetyModal({ chemical, slot });
        return;
      }

      // Logging & MVP Grading
      setActionsLog((prev) => [
        ...prev,
        `[${new Date().toLocaleTimeString()}] Thêm: ${chemical.name}`,
      ]);
      // If there is an assignment, check if this chemical is allowed
      const currentExp = assignment
        ? experiments.find((e) => e.id === assignment.experimentId)
        : null;
      if (currentExp && !currentExp.chemicalIds.includes(chemical.id)) {
        setSafetyErrors((prev) => {
          const msg = `Chọn sai hóa chất (${chemical.name})`;
          if (!prev.includes(msg)) {
            setProcessScore((s) => Math.max(0, s - 1));
            return [...prev, msg];
          }
          return prev;
        });
      }

      if (slot === 1) setChemical1(chemical);
      else setChemical2(chemical);
      triggerPourAnim(chemical);
      triggerTransaction(chemical);
    },
    [triggerPourAnim, triggerTransaction, assignment],
  );

  const handleSelectChemical = useCallback(
    (chemical: Chemical) => {
      if (activeReaction) return;

      if (!chemical1) {
        placeChemical(1, chemical);
      } else if (!chemical2 && chemical1.id !== chemical.id) {
        placeChemical(2, chemical);
      }
    },
    [activeReaction, chemical1, chemical2, placeChemical],
  );

  const handleReplaceChemical = useCallback(
    (slot: 1 | 2, chemical: Chemical) => {
      if (activeReaction) return;
      if (slot === 1) {
        if (chemical2 && chemical2.id === chemical.id) return;
        placeChemical(1, chemical);
      } else {
        if (chemical1 && chemical1.id === chemical.id) return;
        placeChemical(2, chemical);
      }
    },
    [activeReaction, chemical1, chemical2, placeChemical],
  );

  // ─── Drag & Drop (single zone) ───
  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setDragOver(false);

      if (activeReaction) return;

      const chemicalId = e.dataTransfer.getData("application/simlab-chemical");
      if (!chemicalId) return;

      const chemical = getChemicalById(chemicalId);
      if (!chemical) return;

      // If already in use
      if (chemical1?.id === chemical.id || chemical2?.id === chemical.id)
        return;

      if (!chemical1) {
        placeChemical(1, chemical);
      } else if (!chemical2) {
        placeChemical(2, chemical);
      }
    },
    [activeReaction, chemical1, chemical2, placeChemical],
  );

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "copy";
    setDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    if (
      e.currentTarget === e.target ||
      !e.currentTarget.contains(e.relatedTarget as Node)
    ) {
      setDragOver(false);
    }
  }, []);

  // ─── Touch Drag & Drop for Mobile & Tablet ───
  const handleTouchDragStart = useCallback(
    (chemical: Chemical, x: number, y: number) => {
      if (activeReaction) return;
      if (chemical1?.id === chemical.id || chemical2?.id === chemical.id)
        return;
      setTouchDraggingChem(chemical);
      setTouchGhostPos({ x, y });
    },
    [activeReaction, chemical1, chemical2],
  );

  const handleTouchDragMove = useCallback((x: number, y: number) => {
    setTouchGhostPos({ x, y });
    const el = document.elementFromPoint(x, y);
    const isOverDropZone = !!el?.closest('[data-drop-zone="beaker"]');
    setDragOver(isOverDropZone);
  }, []);

  const handleTouchDragEnd = useCallback(() => {
    if (touchDraggingChem && dragOver) {
      if (!chemical1) {
        placeChemical(1, touchDraggingChem);
      } else if (!chemical2 && chemical1.id !== touchDraggingChem.id) {
        placeChemical(2, touchDraggingChem);
        // When both chemicals are chosen, auto close drawer on phone
        setMobileSidebarOpen(false);
      }
      if (typeof window !== "undefined" && navigator.vibrate) {
        navigator.vibrate([40, 30, 40]);
      }
    }
    setTouchDraggingChem(null);
    setTouchGhostPos(null);
    setDragOver(false);
  }, [touchDraggingChem, dragOver, chemical1, chemical2, placeChemical]);

  // ─── Trigger reaction ───
  const [conditionMode, setConditionMode] = useState<ConditionMode>("room");
  const reactionTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (reactionTimerRef.current) clearTimeout(reactionTimerRef.current); }, []);
  const triggerReaction = useCallback((chem1: Chemical, chem2: Chemical, context?: ReactionContext) => {
    if (reactionTimerRef.current) clearTimeout(reactionTimerRef.current);
    const result = getReaction(chem1, chem2, context || conditionsForMode(conditionMode));
    if (result) {
      setLabStatus("reacting");
      setActiveReaction({ result, startTime: Date.now() });
      reactionTimerRef.current = setTimeout(() => setLabStatus("complete"), reactionPresentation(result).durationMs + 1000);
    } else setLabStatus("complete");
  }, [conditionMode]);

  // Auto-trigger when both chemicals are present
  const prevChem2Ref = useRef<Chemical | null>(null);
  useEffect(() => {
    if (
      chemical1 &&
      chemical2 &&
      !activeReaction &&
      prevChem2Ref.current === null &&
      chemical2 !== null
    ) {
      // Wait for pour animation to finish then trigger
      const timer = setTimeout(
        () => triggerReaction(chemical1, chemical2),
        1200,
      );
      return () => clearTimeout(timer);
    }
    prevChem2Ref.current = chemical2;
  }, [chemical2, chemical1, activeReaction, triggerReaction]);

  const handleReact = useCallback(() => {
    if (chemical1 && chemical2 && !activeReaction) {
      triggerReaction(chemical1, chemical2);
    }
  }, [chemical1, chemical2, activeReaction, triggerReaction]);

  const handleClearAll = useCallback(() => {
    if (reactionTimerRef.current) clearTimeout(reactionTimerRef.current);
    setChemical1(null);
    setChemical2(null);
    setActiveReaction(null);
    setLabStatus("idle");
    setPourAnim(null);
    setTxnActive(null);
    setShowTube(false);
    tubeVisibleRef.current = false;
    prevChem2Ref.current = null;
    setSafetyModal(null);
  }, []);

  const handleReplayReaction = useCallback(() => {
    if (!chemical1 || !chemical2) return;
    const c1 = chemical1;
    const c2 = chemical2;
    setActiveReaction(null);
    setLabStatus("idle");
    setTimeout(() => {
      triggerReaction(c1, c2);
    }, 150);
  }, [chemical1, chemical2, triggerReaction]);

  // Phím tắt: T = xem thí nghiệm, L = xóa, Esc = đóng
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const key = e.key.toLowerCase();
      if (key === "t") {
        setShowExperiments((prev) => !prev);
      } else if (key === "l") {
        handleClearAll();
      } else if (e.key === "Escape") {
        setShowExperiments(false);
        setShowQuiz(false);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [handleClearAll]);

  const handleClearSlot = useCallback(
    (slot: 1 | 2) => {
      if (activeReaction) return;
      if (slot === 1) {
        if (chemical2) {
          setChemical1(chemical2);
          setChemical2(null);
        } else {
          setChemical1(null);
        }
      } else {
        setChemical2(null);
      }
    },
    [activeReaction, chemical2],
  );

  // Liquid colour comes from the solution, never the grey preview of a solid metal.
  const getCombinedColor = useCallback(() => {
    const liquid = [chemical1, chemical2].find((chemical) => chemical && isLiquidState(chemical.state));
    return liquid?.liquidColor || chemical1?.solidColor || chemical1?.color || "#e9f3f4";
  }, [chemical1, chemical2]);

  const displayChemical = React.useMemo(() => {
    if (!chemical1 && !chemical2) return null;
    if (chemical1 && !chemical2) return chemical1;
    if (!chemical1 && chemical2) return chemical2;
    if (chemical1 && chemical2) {
      const color = getCombinedColor();
      const isLiquid1 = isLiquidState(chemical1.state);
      const isLiquid2 = isLiquidState(chemical2.state);
      const anyLiquid = isLiquid1 || isLiquid2;
      return {
        ...chemical1,
        id: "combined",
        name: `${chemical1.name} + ${chemical2.name}`,
        formula: `${chemical1.formula} + ${chemical2.formula}`,
        liquidColor: color,
        liquidColorEnd: color,
        state: anyLiquid ? ("aqueous" as const) : ("solid" as const),
      } as Chemical;
    }
    return null;
  }, [chemical1, chemical2, getCombinedColor]);

  // Heat a single chemical (combustion / thermal decomposition)
  const handleHeat = useCallback(() => {
    if (!displayChemical || activeReaction) return;
    const result = getHeatingReaction(displayChemical);
    if (!result) return;
    setLabStatus("reacting");
    setActiveReaction({ result, startTime: Date.now() });
    if (reactionTimerRef.current) clearTimeout(reactionTimerRef.current);
    reactionTimerRef.current = setTimeout(() => setLabStatus("complete"), reactionPresentation(result).durationMs + 1000);
  }, [displayChemical, activeReaction]);

  // Run a guided sample experiment
  const runExperiment = useCallback(
    (exp: Experiment) => {
      handleClearAll();
      setShowExperiments(false);
      const chems = exp.chemicalIds
        .map((id) => getChemicalById(id))
        .filter((c): c is Chemical => c !== undefined && c !== null);
      if (chems.length === 0) return;
      setActionsLog([
        `Mở thí nghiệm mẫu: ${exp.name}`,
        ...chems.map(
          (chemical) =>
            `Thiết lập tự động: ${chemical.name} (${chemical.formula})`,
        ),
      ]);
      setChemical1(chems[0]);
      triggerPourAnim(chems[0]);
      triggerTransaction(chems[0]);
      if (chems.length > 1) setChemical2(chems[1]);
    },
    [handleClearAll, triggerPourAnim, triggerTransaction],
  );

  // ─── Chế độ bài tập: đọc /lab?assignment=... và tự chạy thí nghiệm được giao ───
  useEffect(() => {
    const assignmentId = searchParams.get("assignment");
    if (!assignmentId) {
      setAssignment(null);
      setSubmitted(null);
      setStudentId(null);
      const selected = experiments.find(
        (e) => e.id === searchParams.get("experiment"),
      );
      if (selected) runExperiment(selected);
      return;
    }
    const a = getAssignmentById(assignmentId);
    if (!a) return;
    setAssignment(a);
    const user = getCurrentUser();
    if (user && user.role === "student") {
      setStudentId(user.id);
      setSubmitted(getSubmission(a.id, user.id));
    }
    const exp = experiments.find((e) => e.id === a.experimentId);
    if (exp) {
      const timer = setTimeout(() => runExperiment(exp), 400);
      return () => clearTimeout(timer);
    }
  }, [searchParams, runExperiment]);

  const hasBothChemicals = chemical1 !== null && chemical2 !== null;
  const hasAnyChemical = chemical1 !== null || chemical2 !== null;

  const activeExperiment = assignment
    ? (experiments.find((e) => e.id === assignment.experimentId) ?? null)
    : (experiments.find((e) => e.id === searchParams.get("experiment")) ??
      null);

  // ── Chuyển tiếp sang Lab Sinh học 3D chuyên sâu nếu là bài tập Sinh học ──
  if (activeExperiment && activeExperiment.subject === "biology") {
    if (typeof window !== "undefined" && assignment) {
      window.location.href = `/biology?assignment=${assignment.id}`;
    }
    return (
      <div className="w-full h-screen flex items-center justify-center bg-slate-50 text-slate-700">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm font-semibold text-emerald-700">
            Đang chuyển tiếp tới Phòng thí nghiệm Sinh học 3D…
          </p>
        </div>
      </div>
    );
  }

  // ── Lab đầy đủ cho Vật lý (thay cho "Đang phát triển") ──
  if (activeExperiment && activeExperiment.subject === "physics") {
    return (
      <div className="science-workspace min-h-dvh">
        <LabHeader currentSubject={activeExperiment.subject} />
        <ScienceLab
          experiment={activeExperiment}
          assignment={assignment}
          studentId={studentId}
          submitted={submitted}
          onSubmit={(score: number, answers: number[], log: string[]) => {
            if (!assignment || !studentId) return;
            const quizLen =
              assignment?.customQuiz?.length ||
              activeExperiment.quiz.length ||
              1;
            const sub = submitAssignment({
              assignmentId: assignment.id,
              studentId,
              correctCount: Math.round((score * quizLen) / 10),
              totalQuestions: quizLen,
              answers,
              processScore: 10,
              safetyErrors: [],
              actionsLog: log,
            });
            recordSubmission(studentId, score);
            setSubmitted(sub);
          }}
        />
      </div>
    );
  }

  return (
    <>
      <div
        className={`chemistry-lab-page relative w-full h-dvh flex flex-col bg-[#f8fafc] transition-colors duration-300 overflow-hidden ${isTheaterMode ? "chemistry-focus" : ""}`}
      >
        <WorkspaceGuide guide={guides.chemistry} />
        {/* Standardized Lab Header */}
        <LabHeader
          currentSubject="chemistry"
          centerContent={
            <>
              {/* Status */}
              <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-gray-50 border border-gray-200 whitespace-nowrap shrink-0">
                <span
                  className={`w-2 h-2 shrink-0 rounded-full ${
                    labStatus === "reacting"
                      ? "bg-blue-500 "
                      : labStatus === "complete"
                        ? "bg-green-500"
                        : "bg-gray-300"
                  }`}
                />
                <span className="text-xs text-gray-600 font-medium whitespace-nowrap">
                  {labStatus === "idle"
                    ? "Sẵn sàng"
                    : labStatus === "reacting"
                      ? "Đang phản ứng..."
                      : "Hoàn thành"}
                </span>
              </div>

              {/* Glassware indicator */}
              {hasBothChemicals && glassware && (
                <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200">
                  <FlaskConical className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span className="text-[11px] font-medium text-emerald-700">
                    {glasswareNames[glassware]}
                  </span>
                </div>
              )}

              {/* Shortcuts badge */}
              <div
                className="hidden 2xl:flex whitespace-nowrap items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-gray-50 border border-gray-200"
                title="Phím tắt: T = Thí nghiệm, L = Dọn bàn, Esc = Đóng"
              >
                <span className="text-[10px] font-medium text-gray-500 font-mono">
                  T · L
                </span>
              </div>
            </>
          }
          rightContent={
            <div className="flex items-center gap-2">
              {assignment && (
                <button
                  onClick={() => setShowQuiz(true)}
                  className="lab-btn-primary px-3 py-1.5 text-xs flex items-center gap-1"
                  title="Trả lời câu hỏi và nộp bài"
                >
                  <svg
                    className="w-3 h-3"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={1.5}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M6 12 3.269 3.125A59.769 59.769 0 0 1 21.485 12 59.768 59.768 0 0 1 3.27 20.875L5.999 12Zm0 0h7.5"
                    />
                  </svg>
                  {submitted ? "Xem lại bài" : "Nộp bài"}
                </button>
              )}
              <button
                onClick={() => setShowExperiments(true)}
                className="lab-btn px-3 py-1.5 text-xs flex items-center gap-1.5"
                title="Xem thí nghiệm mẫu (T)"
              >
                <svg
                  className="w-3.5 h-3.5 text-blue-500"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={1.8}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M9 12h3.75M9 15h3.75M9 18h3.75m3 .75H18a2.25 2.25 0 0 0 2.25-2.25V6.108c0-1.135-.845-2.098-1.976-2.192a48.424 48.424 0 0 0-1.123-.08m-5.801 0c-.065.21-.1.433-.1.664 0 .414.336.75.75.75h4.5a.75.75 0 0 0 .75-.75 2.25 2.25 0 0 0-.1-.664m-5.8 0A2.251 2.251 0 0 1 13.5 2.25H15c1.012 0 1.867.668 2.15 1.586m-5.8 0c-.376.023-.75.05-1.124.08C9.095 4.01 8.25 4.973 8.25 6.108V8.25m0 0H4.875c-.621 0-1.125.504-1.125 1.125v11.25c0 .621.504 1.125 1.125 1.125h9.75c.621 0 1.125-.504 1.125-1.125V9.375c0-.621-.504-1.125-1.125-1.125H8.25ZM6.75 12h.008v.008H6.75V12Zm0 3h.008v.008H6.75V15Zm0 3h.008v.008H6.75V18Z"
                  />
                </svg>
                <span className="hidden sm:inline">Thí nghiệm</span>
              </button>
              {hasAnyChemical && !hasBothChemicals && !activeReaction && (
                <button
                  onClick={handleHeat}
                  className="lab-btn px-3 py-1.5 text-xs flex items-center gap-1.5"
                  title="Đốt nóng hóa chất"
                >
                  <svg
                    className="w-3.5 h-3.5 text-amber-500"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={1.8}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M15.362 5.214A8.252 8.252 0 0 1 12 21 8.25 8.25 0 0 1 6.038 7.047 8.287 8.287 0 0 0 9 9.601a8.983 8.983 0 0 1 3.361-6.867 8.21 8.21 0 0 0 3 2.48Z"
                    />
                  </svg>
                  <span className="hidden sm:inline">Đốt nóng</span>
                </button>
              )}
              {hasBothChemicals && !activeReaction && (
                <button
                  onClick={handleReact}
                  className="lab-btn-primary px-3.5 py-1.5 text-xs flex items-center gap-1.5 shadow-sm"
                >
                  <svg
                    className="w-3.5 h-3.5 text-slate-900"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M9.75 3.75v4.5m0 4.5v4.5m0-13.5h4.5m-4.5 0H5.25m4.5 13.5h4.5m-4.5 0H5.25"
                    />
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M5.25 18h13.5A2.25 2.25 0 0 0 21 15.75V8.25A2.25 2.25 0 0 0 18.75 6H5.25A2.25 2.25 0 0 0 3 8.25v7.5A2.25 2.25 0 0 0 5.25 18Z"
                    />
                  </svg>
                  <span>Phản ứng</span>
                </button>
              )}
              {hasAnyChemical && (
                <button
                  onClick={handleClearAll}
                  className="px-3 py-1.5 rounded-lg bg-slate-50     text-slate-900 font-semibold text-xs flex items-center gap-1.5 shadow-sm transition-all active:scale-95"
                  title="Dọn sạch bàn thí nghiệm để bắt đầu bài mới (L)"
                >
                  <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                  <span className="hidden lg:inline">Xóa bàn</span>
                </button>
              )}
            </div>
          }
        />

        {/* Assignment banner */}
        {assignment && (
          <div className="flex items-center justify-between gap-3 px-5 py-2 bg-blue-50 border-b border-blue-200 text-blue-800 text-xs flex-shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              <svg
                className="w-3.5 h-3.5 flex-shrink-0"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={1.5}
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M11.35 3.836c-.065.21-.1.433-.1.664 0 .414.336.75.75.75h4.5a.75.75 0 0 0 .75-.75 2.25 2.25 0 0 0-.1-.664m-5.8 0A2.251 2.251 0 0 1 13.5 2.25H15c1.012 0 1.867.668 2.15 1.586m-5.8 0c-.376.023-.75.05-1.124.08C9.095 4.01 8.25 4.973 8.25 6.108V8.25m8.9-4.414c.376.023.75.05 1.124.08 1.131.094 1.976 1.057 1.976 2.192V16.5A2.25 2.25 0 0 1 18 18.75h-2.25m-7.5-10.5H4.875c-.621 0-1.125.504-1.125 1.125v11.25c0 .621.504 1.125 1.125 1.125h9.75c.621 0 1.125-.504 1.125-1.125V18.75m-7.5-10.5h6.375c.621 0 1.125.504 1.125 1.125v9.375m-8.25-3 1.5 1.5 3-3.75"
                />
              </svg>
              <span className="truncate font-semibold">{assignment.title}</span>
              {submitted && (
                <span className="flex-shrink-0 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 font-medium">
                  Đã nộp · {submitted.correctCount}/{submitted.totalQuestions}{" "}
                  câu đúng
                </span>
              )}
            </div>
            <button
              onClick={() => setShowQuiz(true)}
              className="flex-shrink-0 font-semibold inline-flex items-center gap-1 underline underline-offset-2 hover:text-blue-600"
            >
              {submitted ? "Xem lại bài làm" : "Nộp bài"}
              <svg
                className="w-3 h-3"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={1.5}
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M13.5 4.5 21 12m0 0-7.5 7.5M21 12H3"
                />
              </svg>
            </button>
          </div>
        )}

        {/* Mobile Chemical Drawer Toggle Button & Bar (visible only on mobile phones < md) */}
        <div className="md:hidden flex items-center justify-between gap-2 px-3 py-2 bg-gray-50 border-b border-gray-200">
          <button
            onClick={() => setMobileSidebarOpen(true)}
            className="flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold shadow-xs active:scale-95 transition-all"
          >
            <FlaskConical className="w-3.5 h-3.5" />
            <span>Mở kho hóa chất</span>
            <span className="text-[10px] bg-blue-700 px-2 py-0.5 rounded-full font-mono font-bold">
              {[chemical1, chemical2].filter(Boolean).length}/2 đã chọn
            </span>
          </button>
          {hasAnyChemical && (
            <button
              onClick={handleClearAll}
              className="p-2 rounded-lg bg-gray-200 text-gray-700 hover:bg-gray-300 text-xs font-medium"
              title="Dọn sạch ống nghiệm"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Main Content */}
        <div className="flex-1 flex overflow-hidden relative">
          {/* Chemical Selector Sidebar: Visible side-by-side on iPad (md: 768px+) & Desktop, collapsible in Theater/Focus mode */}
          <div
            id="tour-chemical-selector"
            className={`${isTheaterMode || sidebarCollapsed ? "hidden" : "hidden md:block"} w-[310px] lg:w-[320px] xl:w-[340px] flex-shrink-0 h-full border-r border-gray-200 bg-white transition-all duration-300`}
          >
            <ChemicalSelector
              onSelect={handleSelectChemical}
              disabled={!!activeReaction}
              selectedIds={
                [chemical1?.id, chemical2?.id].filter(Boolean) as string[]
              }
              slot1={chemical1}
              slot2={chemical2}
              onReplace={handleReplaceChemical}
              onReset={handleClearAll}
              onTouchDragStart={handleTouchDragStart}
              onTouchDragMove={handleTouchDragMove}
              onTouchDragEnd={handleTouchDragEnd}
            />
          </div>

          {/* Drawer (visible on mobile phones OR when sidebar is collapsed/in theater mode on iPad/Desktop) */}
          {mobileSidebarOpen && (
            <div className="fixed inset-0 z-50 flex">
              <div
                className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity"
                onClick={() => setMobileSidebarOpen(false)}
                aria-hidden="true"
              />
              <div className="relative z-10 w-[85%] max-w-xs sm:max-w-sm h-full bg-white shadow-sm flex flex-col border-r border-gray-200 animate-in slide-in-from-left duration-200">
                <div className="flex items-center justify-between p-3 border-b border-gray-200 bg-gray-50">
                  <span className="text-xs font-bold text-gray-800 flex items-center gap-1.5">
                    <FlaskConical className="w-3.5 h-3.5 text-blue-500" />
                    <span>Kho hóa chất</span>
                  </span>
                  <button
                    onClick={() => setMobileSidebarOpen(false)}
                    className="p-1.5 rounded-lg text-gray-500 hover:text-gray-800 hover:bg-gray-200 text-xs font-bold flex items-center gap-1"
                    aria-label="Đóng"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Đóng</span>
                  </button>
                </div>

                {/* Mobile Drawer Slot Status & Quick Action */}
                <div className="px-3 py-2 bg-slate-50 border-b border-gray-200 flex flex-col gap-1.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <div className="flex items-center gap-1 truncate max-w-[48%]">
                      <span className="w-2 h-2 rounded-full bg-blue-500 shrink-0" />
                      <span className="text-gray-400 truncate">
                        {chemical1 ? chemical1.name : "Chất 1: Trống"}
                      </span>
                    </div>
                    <div className="flex items-center gap-1 truncate max-w-[48%]">
                      <span className="w-2 h-2 rounded-full bg-purple-500 shrink-0" />
                      <span className="text-gray-400 truncate">
                        {chemical2 ? chemical2.name : "Chất 2: Trống"}
                      </span>
                    </div>
                  </div>
                  <button
                    onClick={() => setMobileSidebarOpen(false)}
                    className="w-full py-1.5 px-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold flex items-center justify-center gap-1 shadow-sm active:scale-95 transition-all"
                  >
                    {chemical1 && chemical2
                      ? "Đóng kho để xem phản ứng ngay!"
                      : "Trở về xem ống nghiệm"}
                  </button>
                </div>

                <div className="flex-1 overflow-hidden">
                  <ChemicalSelector
                    onSelect={(chem) => {
                      handleSelectChemical(chem);
                      // Auto-close drawer if both chemicals are filled
                      if (chemical1 && !chemical2) {
                        setMobileSidebarOpen(false);
                      }
                    }}
                    disabled={!!activeReaction}
                    selectedIds={
                      [chemical1?.id, chemical2?.id].filter(Boolean) as string[]
                    }
                    slot1={chemical1}
                    slot2={chemical2}
                    onReplace={handleReplaceChemical}
                    onReset={handleClearAll}
                    onTouchDragStart={handleTouchDragStart}
                    onTouchDragMove={handleTouchDragMove}
                    onTouchDragEnd={handleTouchDragEnd}
                  />
                </div>
              </div>
            </div>
          )}

          {/* Center: Lab Area */}
          <div
            id="tour-beaker-area"
            data-drop-zone="beaker"
            className="chemistry-main min-w-0 min-h-0 flex-1 flex flex-col items-center gap-4 sm:gap-6 overflow-y-auto p-2 sm:p-5 md:p-6 pb-28 custom-scrollbar w-full"
          >
            {/* Floating Open Chemical Drawer Pill when sidebar is collapsed or in Theater mode */}
            {(isTheaterMode || sidebarCollapsed) && (
              <div className="sticky top-1 z-20 flex items-center gap-2 mb-1 animate-in fade-in slide-in-from-top duration-200">
                <button
                  onClick={() => setMobileSidebarOpen(true)}
                  className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold flex items-center gap-2 shadow-sm hover:shadow-sm active:scale-95 transition-all"
                >
                  <FlaskConical className="w-3.5 h-3.5" />
                  <span>Mở kho hóa chất</span>
                  <span className="text-[10px] bg-blue-700 px-2 py-0.5 rounded-full font-mono">
                    {[chemical1, chemical2].filter(Boolean).length}/2 đã chọn
                  </span>
                </button>
                <button
                  onClick={() => {
                    setIsTheaterMode(false);
                    setSidebarCollapsed(false);
                  }}
                  className="px-3 py-2 rounded-lg bg-white hover:bg-slate-100 text-slate-800 border border-slate-200 text-xs font-medium flex items-center gap-1.5 shadow-md backdrop-blur transition-all"
                  title="Hiện lại bảng kho bên cạnh"
                >
                  <FolderOpen className="w-3.5 h-3.5" />
                  <span>Hiện bảng kho bên cạnh</span>
                </button>
              </div>
            )}

            {/* Lab Bench — Full Width & Spacious for iPad and Desktop */}
            <div className="chemistry-stage-shell relative w-full">
              <div
                data-drop-zone="beaker"
                className={`chemistry-bench-panel bg-white border border-gray-200 rounded-lg overflow-hidden p-3 sm:p-6 md:p-8 transition-all duration-300 shadow-sm flex flex-col justify-between ${
                  isTheaterMode
                    ? "min-h-[80vh] sm:min-h-[85vh]"
                    : "min-h-[420px] lg:min-h-[470px]"
                }`}
              >
                <ReactionConditions
                  value={conditionMode}
                  disabled={labStatus === "reacting"}
                  onChange={(mode) => {
                    setConditionMode(mode);
                    if (chemical1 && chemical2) triggerReaction(chemical1, chemical2, conditionsForMode(mode));
                  }}
                />
                {/* Grid background */}
                <div
                  className="absolute inset-0 opacity-30 pointer-events-none"
                  style={{
                    backgroundImage:
                      "linear-gradient(rgba(0,0,0,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(0,0,0,0.03) 1px, transparent 1px)",
                    backgroundSize: "40px 40px",
                  }}
                />

                {/* Lab table texture (subtle dark wood grain) */}
                <div
                  className="absolute inset-0 opacity-[0.08] pointer-events-none lab-bench-texture"
                  aria-hidden="true"
                />

                {/* Bench Header Toolbar */}
                <div className="relative z-10 flex items-center justify-between gap-2 pb-3 mb-2 border-b border-gray-100">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-blue-500 " />
                    <span className="text-xs sm:text-sm font-bold text-gray-800 flex items-center gap-1.5">
                      Bàn thí nghiệm Hóa học
                      {isTheaterMode && (
                        <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-500 text-[10px] font-bold border border-amber-500/30 inline-flex items-center gap-1">
                          <Maximize2 className="w-3 h-3" />
                          <span>Chế độ Trình chiếu</span>
                        </span>
                      )}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 sm:gap-2">
                    <button
                      onClick={() => setIsTheaterMode(!isTheaterMode)}
                      aria-pressed={isTheaterMode}
                      aria-label={
                        isTheaterMode
                          ? "Thoát trình chiếu Hóa học"
                          : "Mở rộng bàn thực nghiệm Hóa học"
                      }
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all shadow-xs active:scale-95 ${
                        isTheaterMode
                          ? "bg-amber-500 text-white hover:bg-amber-600 ring-2 ring-amber-400/50"
                          : "bg-blue-50 hover:bg-blue-100 text-blue-600 border border-blue-200"
                      }`}
                      title={
                        isTheaterMode
                          ? "Thu nhỏ về kích thước chuẩn"
                          : "Phóng to toàn màn hình cho học sinh/khán giả quan sát"
                      }
                    >
                      {isTheaterMode ? (
                        <>
                          <Minimize2 className="w-3.5 h-3.5" />
                          <span>Thu nhỏ</span>
                        </>
                      ) : (
                        <>
                          <Maximize2 className="w-3.5 h-3.5" />
                          <span>Trình chiếu</span>
                        </>
                      )}
                    </button>
                    <button
                      onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
                      className="hidden md:flex px-2.5 py-1.5 rounded-lg text-xs font-medium bg-gray-100 hover:bg-gray-200 text-gray-700 items-center gap-1.5 transition-all"
                      title={
                        sidebarCollapsed
                          ? "Mở kho hóa chất bên cạnh"
                          : "Thu gọn kho hóa chất"
                      }
                    >
                      <FolderOpen className="w-3.5 h-3.5" />
                      <span>{sidebarCollapsed ? "Mở kho" : "Ẩn kho"}</span>
                    </button>
                    {hasAnyChemical && (
                      <button
                        onClick={handleClearAll}
                        className="px-2.5 py-1.5 rounded-lg text-xs font-medium bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 flex items-center gap-1.5 transition-all"
                        title="Dọn sạch ống nghiệm"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Dọn bàn</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Drop zone — Single test tube area */}
                <div
                  data-drop-zone="beaker"
                  className={`relative z-10 flex-1 flex flex-col items-center justify-center py-6 sm:py-8 px-4 transition-all duration-200 rounded-lg ${
                    dragOver && !hasAnyChemical
                      ? "bg-blue-50/50 border-2 border-dashed border-blue-300"
                      : ""
                  }`}
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                >
                  {/* Empty state with drop hint */}
                  {!hasAnyChemical && !dragOver && (
                    <ChemistryBenchWelcome
                      onOpen={() => setMobileSidebarOpen(true)}
                      onExamples={() => setShowExperiments(true)}
                    />
                  )}

                  {/* Drag over empty hint */}
                  {!hasAnyChemical && dragOver && (
                    <div className="flex flex-col items-center gap-2 py-20">
                      <svg
                        className="w-16 h-16 text-blue-500 animate-bounce"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        strokeWidth={1}
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M12 4.5v15m0 0l-3-3m3 3l3-3"
                        />
                      </svg>
                      <p className="text-lg font-bold text-blue-600">
                        Thả hóa chất vào đây
                      </p>
                    </div>
                  )}

                  {/* Test tube area — Zoomed and prominent for audience and presentations */}
                  {hasAnyChemical && (
                    <div
                      ref={beakerAreaRef}
                      className="chemistry-apparatus flex flex-col items-center gap-4 my-7 sm:my-8"
                    >
                      <Beaker
                        displayScale={isTheaterMode ? 1.8 : 1.45}
                        chemical={displayChemical}
                        reaction={activeReaction?.result ?? null}
                        isReacting={labStatus === "reacting"}
                        reactionStartedAt={activeReaction?.startTime}
                        slotNumber={1}
                        onClear={() => handleClearSlot(1)}
                        isDragOver={false}
                        glassware={glassware}
                        transactionType={txnActive?.type || "none"}
                        transactionColor={txnActive?.color || "#3b82f6"}
                        showTransaction={!!txnActive}
                      />
                      {activeReaction && <ReactionEffects reaction={activeReaction.result} />}
                    </div>
                  )}

                  {/* Chemical labels & Action buttons under the tube */}
                  {hasAnyChemical && (
                    <div className="flex flex-col items-center gap-3.5 mt-6 w-full">
                      <div className="flex items-center gap-3 flex-wrap justify-center">
                        {chemical1 && (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-blue-50 text-blue-700 border border-blue-200 shadow-xs">
                            <span className="w-2 h-2 rounded-full bg-blue-500" />
                            {chemical1.name}
                          </span>
                        )}
                        {chemical2 && (
                          <>
                            <span className="text-gray-300 text-xs font-semibold">
                              +
                            </span>
                            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-purple-50 text-purple-700 border border-purple-200 shadow-xs">
                              <span className="w-2 h-2 rounded-full bg-purple-500" />
                              {chemical2.name}
                            </span>
                          </>
                        )}
                      </div>

                      {/* Thanh điều hướng thao tác: Làm thí nghiệm khác / Làm lại ngay trên bàn */}
                      <div className="flex items-center gap-2.5 mt-1 flex-wrap justify-center">
                        <button
                          onClick={handleClearAll}
                          className="px-4 py-2.5 rounded-lg bg-slate-50     text-slate-900 text-xs font-bold flex items-center gap-2 shadow-md hover:shadow-sm hover:shadow-blue-500/25 active:scale-95 transition-all"
                          title="Dọn sạch bàn thí nghiệm để bắt đầu làm bài thí nghiệm mới"
                        >
                          <RotateCcw className="w-4 h-4" />
                          <span>Làm thí nghiệm khác (Dọn bàn)</span>
                        </button>

                        {activeReaction && (
                          <button
                            onClick={handleReplayReaction}
                            className="px-3.5 py-2.5 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-semibold flex items-center gap-1.5 transition-all active:scale-95 border border-gray-200 shadow-xs"
                            title="Chạy lại phản ứng này"
                          >
                            <svg
                              className="w-3.5 h-3.5"
                              fill="none"
                              viewBox="0 0 24 24"
                              stroke="currentColor"
                              strokeWidth={2}
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0 3.181 3.183a8.25 8.25 0 0 0 13.803-3.7M4.031 9.865a8.25 8.25 0 0 1 13.803-3.7l3.181 3.182m0-4.991v4.99"
                              />
                            </svg>
                            <span>Làm lại</span>
                          </button>
                        )}

                        <button
                          onClick={() => setShowExperiments(true)}
                          className="px-3.5 py-2.5 rounded-lg bg-purple-50 hover:bg-purple-100 text-purple-700 text-xs font-semibold flex items-center gap-1.5 transition-all active:scale-95 border border-purple-200 shadow-xs"
                          title="Khám phá các bài thí nghiệm mẫu"
                        >
                          <BookOpen className="w-3.5 h-3.5" />
                          <span>Đổi bài mẫu</span>
                        </button>
                      </div>

                      {/* Scroll hint to video when available */}
                      {activeReaction?.result?.realVideo &&
                        labStatus === "complete" && (
                          <a
                            href="#reaction-details-area"
                            className="mt-2 inline-flex items-center gap-2 px-4 py-2 rounded-full bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 text-xs font-bold shadow-sm transition-all animate-bounce"
                          >
                            <Video className="w-3.5 h-3.5" />
                            <span>
                              Kéo xuống dưới để xem Video thí nghiệm thực tế ↓
                            </span>
                          </a>
                        )}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Pour stream animation */}
            {pourAnim && pourPos && (
              <PourStream
                color={pourAnim.color}
                isLiquid={pourAnim.isLiquid}
                position={pourPos}
                onComplete={handlePourComplete}
              />
            )}

            {/* Progress bar */}
            {labStatus === "reacting" && (
              <div className="reaction-observation-status" role="status">
                <span className="reaction-observation-dot" />
                <div><strong>Đang quan sát hiện tượng</strong><p>{activeReaction?.result.observations[0] || "Quan sát màu sắc, kết tủa và khí trong dụng cụ."}</p></div>
              </div>
            )}

            {/* No reaction message */}
            {labStatus === "complete" &&
              !activeReaction &&
              chemical1 &&
              chemical2 && (
                <div
                  className="bg-white border border-gray-200 rounded-lg px-6 py-4 text-center animate-scale-in max-w-sm transition-colors duration-200"
                  style={{ boxShadow: "0 1px 3px rgba(0,0,0,0.06)" }}
                >
                  <div className="w-12 h-12 rounded-lg bg-amber-50 flex items-center justify-center mx-auto mb-2 border border-amber-200">
                    <svg
                      className="w-6 h-6 text-amber-500"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth={1.5}
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M12 9v3.75m9-.75a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9 3.75h.008v.008H12v-.008Z"
                      />
                    </svg>
                  </div>
                  <p className="text-sm font-medium text-gray-700">
                    Không có phản ứng
                  </p>
                  <p className="text-xs text-gray-400 mt-1">
                    Giữa{" "}
                    <span className="text-blue-600 font-medium">
                      {chemical1.name}
                    </span>{" "}
                    và{" "}
                    <span className="text-purple-600 font-medium">
                      {chemical2.name}
                    </span>
                  </p>
                  <button
                    onClick={handleClearAll}
                    className="lab-btn mt-3 text-xs"
                  >
                    Thử lại
                  </button>
                </div>
              )}

            {/* Reaction Info */}
            {activeReaction && labStatus === "complete" && (
              <ReactionInfo
                reaction={activeReaction.result}
                onReset={handleClearAll}
                onReplay={
                  chemical1 && chemical2 ? handleReplayReaction : undefined
                }
                onOpenExperiments={() => setShowExperiments(true)}
              />
            )}
          </div>
        </div>


        {/* Sample experiments panel */}
        <ExperimentPanel
          open={showExperiments}
          onClose={() => setShowExperiments(false)}
          onRun={runExperiment}
        />

        {/* Assignment quiz overlay */}
        {assignment && showQuiz && activeExperiment && (
          <AssignmentQuiz
            experiment={activeExperiment}
            assignmentTitle={assignment.title}
            studentId={studentId}
            customQuiz={assignment.customQuiz}
            initialSubmission={submitted}
            onSubmit={(correctCount, totalQuestions, answers) => {
              if (studentId) {
                setSubmitted(
                  submitAssignment({
                    assignmentId: assignment.id,
                    studentId,
                    correctCount,
                    totalQuestions,
                    answers,
                    processScore,
                    safetyErrors,
                    actionsLog,
                  }),
                );
                // Gamification: ghi nhận nộp bài → mở khóa huy hiệu
                const score =
                  totalQuestions > 0
                    ? Math.round((correctCount / totalQuestions) * 100) / 10
                    : 0;
                recordSubmission(studentId, score);
                showToast(`Đã nộp bài thực hành · ${score}/10 điểm`);
              }
              setShowQuiz(false);
            }}
            onClose={() => setShowQuiz(false)}
          />
        )}

        {/* Safety acknowledgment modal */}
        {safetyModal && (
          <SafetyModal
            open
            chemicalName={safetyModal.chemical.name}
            warnings={[
              ...(safetyModal.chemical.corrosive ? ["corrosive" as const] : []),
              ...(safetyModal.chemical.toxic ? ["toxic" as const] : []),
              ...(safetyModal.chemical.flammable ? ["flammable" as const] : []),
              ...(safetyModal.chemical.hazardous &&
              !safetyModal.chemical.corrosive &&
              !safetyModal.chemical.toxic &&
              !safetyModal.chemical.flammable
                ? ["hazardous" as const]
                : []),
            ]}
            onClose={() => setSafetyModal(null)}
            onAccept={() => {
              if (safetyModal) {
                safetyAcceptedRef.current = true;
                const { slot, chemical } = safetyModal;
                setSafetyModal(null);
                placeChemical(slot, chemical);
              }
            }}
          />
        )}

        {/* Badge feedback */}
        {newBadges.length > 0 && (
          <div className="fixed inset-0 z-[96] flex items-center justify-center p-4 bg-black/40 animate-fade-in">
            <div className="w-full max-w-sm bg-white border border-amber-200 rounded-lg shadow-sm p-6 text-center animate-scale-in">
              <Award className="w-10 h-10 text-amber-500 mx-auto" />
              <p className="text-sm font-bold text-gray-800 mt-2">
                Bạn đã mở khóa huy hiệu mới!
              </p>
              <div className="mt-4 space-y-2">
                {newBadges.map((b) => (
                  <div
                    key={b.id}
                    className="flex items-center gap-3 px-4 py-3 rounded-lg bg-amber-50 border border-amber-200 text-left"
                  >
                    <div className="w-9 h-9 rounded-lg bg-amber-500/20 text-amber-500 flex items-center justify-center shrink-0">
                      <Award className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-gray-800">
                        {b.label}
                      </p>
                      <p className="text-[10px] text-gray-500">{b.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
              <button
                onClick={() => setNewBadges([])}
                className="lab-btn-primary mt-5 w-full py-2 text-sm"
              >
                Tuyệt vời!
              </button>
            </div>
          </div>
        )}

        {/* Floating Ghost Badge while dragging chemical with finger */}
        {touchDraggingChem && touchGhostPos && (
          <div
            className="fixed z-[9999] pointer-events-none -translate-x-1/2 -translate-y-1/2 flex items-center gap-2.5 px-3 py-2 rounded-lg bg-white text-slate-900 border-2 border-emerald-400 shadow-sm backdrop-blur-md "
            style={{ left: touchGhostPos.x, top: touchGhostPos.y }}
          >
            <FlaskConical className="w-5 h-5 text-emerald-700" />
            <div className="text-left">
              <div className="font-bold text-xs text-emerald-700">
                {touchDraggingChem.name}
              </div>
              <div className="text-[10px] text-slate-700 font-mono">
                {touchDraggingChem.formula}
              </div>
            </div>
          </div>
        )}

        {/* Trợ lý ảo AI Tutor RAG SGK GDPT 2018 */}
        <LabAITutorWidget
          chemical1={chemical1}
          chemical2={chemical2}
          activeReaction={activeReaction}
          conditionMode={conditionMode}
        />
      </div>
      <PracticeFooter>
        <ExperimentVideoLibrary />
      </PracticeFooter>
    </>
  );
}
