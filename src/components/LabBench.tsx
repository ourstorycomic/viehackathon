"use client";

import { useEffect, useId, useRef, useState } from "react";
import LabAITutorWidget from "./LabAITutorWidget";
import ReactionExplanation from "./ReactionExplanation";
import DailyQuestions from "@/components/daily-question/DailyQuestions";
import "@/app/daily-question/daily-question.css";
import ChemicalShelf from "@/components/chemical-shelf/ChemicalShelf";
import ChemistryBenchWelcome from "@/components/chemical-shelf/ChemistryBenchWelcome";
import { shelfChemicals } from "@/components/chemical-shelf/catalog";
import { CHEMICAL_DRAG_TYPE, type ShelfChemical } from "@/components/chemical-shelf/types";
import ExperimentPanel, { type BenchExperiment } from "@/components/ExperimentPanel";
import ReactionVesselEffects from "@/components/ReactionVesselEffects";
import ReactionVideoPlayer, { matchCommonsClip } from "@/components/ReactionVideoPlayer";
import SafetyModal, { type SafetyWarning } from "@/components/SafetyModal";
import { getReaction, reactionPresentation, type ReactionPresentation, type ReactionResult } from "@/lib/chemistry";
import { glasswareGeometries } from "@/lib/glassware";
import { playPour, playReactionSound, stopLabSound } from "@/lib/labSound";

export type GlasswareKind = "test-tube" | "beaker" | "erlenmeyer";

const GLASSWARE: Array<{ id: GlasswareKind; label: string }> = [
  { id: "test-tube", label: "Test tube" },
  { id: "beaker", label: "Beaker" },
  { id: "erlenmeyer", label: "Flask" },
];

function lookupReaction(left: ShelfChemical, right: ShelfChemical) {
  return getReaction(left.id, right.id, "room");
}

function isLiquid(chemical: ShelfChemical) {
  return chemical.state === "liquid" || chemical.state === "aqueous";
}

function safetyWarnings(chemical: ShelfChemical): SafetyWarning[] {
  const warnings: SafetyWarning[] = [];
  if (chemical.corrosive) warnings.push("corrosive");
  if (chemical.toxic) warnings.push("toxic");
  if (chemical.flammable) warnings.push("flammable");
  if (chemical.hazard && warnings.length === 0) warnings.push("hazard");
  return warnings;
}

export default function LabBench() {
  const [slot1, setSlot1] = useState<ShelfChemical | null>(null);
  const [slot2, setSlot2] = useState<ShelfChemical | null>(null);
  const [glassware, setGlassware] = useState<GlasswareKind>("test-tube");
  const [dragOver, setDragOver] = useState(false);
  const [pouring, setPouring] = useState<ShelfChemical | null>(null);
  const [reaction, setReaction] = useState<ReactionResult | null>(null);
  const [reactionAt, setReactionAt] = useState<number | undefined>(undefined);
  const [pendingChemical, setPendingChemical] = useState<ShelfChemical | null>(null);
  const [queuedChemicals, setQueuedChemicals] = useState<ShelfChemical[] | null>(null);
  const [experimentsOpen, setExperimentsOpen] = useState(false);
  const [dailyOpen, setDailyOpen] = useState(false);
  const pourTimer = useRef<number | null>(null);
  const safetyAccepted = useRef(false);

  useEffect(() => {
    return () => {
      if (pourTimer.current) window.clearTimeout(pourTimer.current);
      stopLabSound();
    };
  }, []);

  function startPour(chemical: ShelfChemical) {
    if (pourTimer.current) window.clearTimeout(pourTimer.current);
    setPouring(chemical);
    playPour(chemical.state === "solid");
    pourTimer.current = window.setTimeout(() => setPouring(null), 700);
  }

  function showReaction(left: ShelfChemical, right: ShelfChemical) {
    const result = lookupReaction(left, right);
    setReaction(result);
    setReactionAt(Date.now());
    if (!result || result.status !== "recorded") return;
    const presentation = reactionPresentation(result);
    if (presentation.sound) playReactionSound(presentation.sound, presentation.durationMs);
  }

  function requestPlace(chemical: ShelfChemical) {
    const alreadyPlaced = slot1?.id === chemical.id || slot2?.id === chemical.id;
    if (!alreadyPlaced && !safetyAccepted.current && safetyWarnings(chemical).length > 0) {
      setQueuedChemicals(null);
      setPendingChemical(chemical);
      return;
    }
    placeChemical(chemical);
  }

  function placeChemical(chemical: ShelfChemical) {
    if (slot1?.id === chemical.id) {
      setSlot1(slot2);
      setSlot2(null);
      setReaction(null);
      stopLabSound();
      return;
    }
    if (slot2?.id === chemical.id) {
      setSlot2(null);
      setReaction(null);
      stopLabSound();
      return;
    }
    startPour(chemical);
    if (!slot1) {
      setSlot1(chemical);
      setReaction(null);
      return;
    }
    if (!slot2) {
      setSlot2(chemical);
      showReaction(slot1, chemical);
      return;
    }
    setSlot1(chemical);
    setSlot2(null);
    setReaction(null);
  }

  function resetBench() {
    if (pourTimer.current) window.clearTimeout(pourTimer.current);
    setSlot1(null);
    setSlot2(null);
    setPouring(null);
    setReaction(null);
    setReactionAt(undefined);
    setDragOver(false);
    stopLabSound();
    setPendingChemical(null);
    setQueuedChemicals(null);
    setExperimentsOpen(false);
  }

  function dropChemical(event: React.DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragOver(false);
    const id = event.dataTransfer.getData(CHEMICAL_DRAG_TYPE);
    const chemical = shelfChemicals.find((item) => item.id === id);
    if (chemical) requestPlace(chemical);
  }

  function loadChemicals(chemicals: ShelfChemical[]) {
    if (pourTimer.current) window.clearTimeout(pourTimer.current);
    setPouring(null);
    setDragOver(false);
    setSlot1(chemicals[0] ?? null);
    setSlot2(chemicals[1] ?? null);
    setReaction(null);
    setReactionAt(undefined);
    if (chemicals[0] && chemicals[1]) showReaction(chemicals[0], chemicals[1]);
    if (chemicals[0]) startPour(chemicals[chemicals.length - 1]);
  }

  function runExperiment(experiment: BenchExperiment) {
    const chemicals = experiment.chemicalIds
      .map((id) => shelfChemicals.find((item) => item.id === id))
      .filter((item): item is ShelfChemical => item !== undefined);
    const gated = chemicals.find(
      (chemical) => safetyWarnings(chemical).length > 0 && !safetyAccepted.current,
    );
    setExperimentsOpen(false);
    if (gated) {
      setQueuedChemicals(chemicals);
      setPendingChemical(gated);
      return;
    }
    loadChemicals(chemicals);
  }

  function acceptSafety() {
    safetyAccepted.current = true;
    const queued = queuedChemicals;
    const pending = pendingChemical;
    setPendingChemical(null);
    setQueuedChemicals(null);
    if (queued) {
      loadChemicals(queued);
      return;
    }
    if (pending) placeChemical(pending);
  }

  const contents = [slot1, slot2].filter((item): item is ShelfChemical => item !== null);
  const recorded = reaction?.status === "recorded";
  const presentation = recorded ? reactionPresentation(reaction) : null;
  const equationText =
    recorded || reaction?.status === "no-reaction"
      ? reaction.equation
      : contents.length === 0
        ? "—"
        : contents.map((chemical) => chemical.formula).join(" + ");
  const resultTitle =
    contents.length < 2
      ? "Waiting for a reaction"
      : recorded
        ? "Checked equation"
        : reaction?.status === "pending-conditions"
          ? "Conditions required"
          : reaction?.status === "no-reaction"
            ? "No reaction recorded"
            : "No checked equation yet";
  const resultNote =
    contents.length < 2
      ? null
      : recorded
        ? [presentation?.gasLabel, reaction.observations[0]].filter(Boolean).join(" ")
        : reaction?.description ?? null;
  const sampleVideo =
    slot1 && slot2 ? matchCommonsClip([slot1.id, slot2.id], "room") : null;

  return (
    <main className="lab-shell">
      <ChemicalShelf
        chemicals={shelfChemicals}
        slot1={slot1}
        slot2={slot2}
        onSelect={requestPlace}
        onReset={resetBench}
      />
      <section className="lab-stage" aria-label="Bench">
        <div className="bench-toolbar">
          <div className="glassware-switch" role="group" aria-label="Glassware">
            {GLASSWARE.map((item) => (
              <button
                key={item.id}
                type="button"
                aria-pressed={glassware === item.id}
                onClick={() => setGlassware(item.id)}
              >
                {item.label}
              </button>
            ))}
          </div>
          <div className="bench-toolbar-actions">
            <button type="button" className="bench-daily-link" onClick={() => setDailyOpen(true)}>
              Daily Question
            </button>
            <button type="button" onClick={() => setExperimentsOpen(true)}>
              Experiments
            </button>
            <button type="button" onClick={resetBench} disabled={contents.length === 0 && !pouring}>
              Reset bench
            </button>
          </div>
        </div>
        <div
          className={`lab-beaker-slot ${dragOver ? "is-over" : ""}`}
          data-drop-zone="vessel"
          onDragOver={(event) => {
            event.preventDefault();
            event.dataTransfer.dropEffect = "copy";
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={dropChemical}
        >
          {contents.length === 0 && !pouring ? (
            <ChemistryBenchWelcome />
          ) : (
            <Vessel
              kind={glassware}
              pouring={pouring}
              contents={contents}
              presentation={presentation}
              reactionAt={reactionAt}
            />
          )}
        </div>
        <section className="reaction-result-note" aria-label="Equation">
          <header>
            <div>
              <span>RESULT</span>
              <h2>{resultTitle}</h2>
            </div>
          </header>
          <div className="reaction-result-content">
            <div className="reaction-equation">
              <span>Equation</span>
              <strong>{equationText}</strong>
            </div>
            {resultNote ? <p className="reaction-pending">{resultNote}</p> : null}
            {slot1 && slot2 && <ReactionExplanation left={slot1.id} right={slot2.id} />}
            <ReactionVideoPlayer video={sampleVideo} reactants={slot1 && slot2 ? [slot1.id, slot2.id] : []} showLibrary />
          </div>
        </section>
      </section>
      <SafetyModal
        open={pendingChemical !== null}
        chemicalName={pendingChemical?.name ?? ""}
        warnings={pendingChemical ? safetyWarnings(pendingChemical) : []}
        onClose={() => {
          setPendingChemical(null);
          setQueuedChemicals(null);
        }}
        onAccept={acceptSafety}
      />
      <LabAITutorWidget chemical1={slot1} chemical2={slot2} activeReaction={reaction ? { result: reaction, startTime: reactionAt || 0 } : null} presentation={presentation} />
      {dailyOpen ? (
        <div className="daily-popup" role="dialog" aria-modal="true" aria-label="Daily chemistry questions">
          <button type="button" className="daily-popup-backdrop" aria-label="Close daily questions" onClick={() => setDailyOpen(false)} />
          <div className="daily-popup-panel">
            <DailyQuestions person="guest" onClose={() => setDailyOpen(false)} />
          </div>
        </div>
      ) : null}
      <ExperimentPanel
        open={experimentsOpen}
        onClose={() => setExperimentsOpen(false)}
        onRun={runExperiment}
      />
    </main>
  );
}

function Vessel({
  kind,
  pouring,
  contents,
  presentation,
  reactionAt,
}: {
  kind: GlasswareKind;
  pouring: ShelfChemical | null;
  contents: ShelfChemical[];
  presentation: ReactionPresentation | null;
  reactionAt?: number;
}) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const geometry = glasswareGeometries[kind];
  const area = geometry.contentArea;
  const bottom = area.y + area.height;
  const center = area.x + area.width / 2;
  const liquids = contents.filter(isLiquid);
  const solids = contents.filter((item) => item.state === "solid");
  const gases = contents.filter((item) => item.state === "gas");
  const solidLift = solids.length > 0 ? 18 : 0;
  const level = liquids.length === 0 ? 0 : liquids.length === 1 ? 0.5 : 0.72;
  const surface = bottom - solidLift - (area.height - solidLift) * level;
  const topColour = liquids.at(-1)?.liquidColor || "#d7ebe4";
  const baseColour = liquids[0]?.liquidColor || topColour;
  const pourColour = pouring
    ? isLiquid(pouring)
      ? pouring.liquidColor
      : pouring.solidColor || pouring.color
    : topColour;

  return (
    <div className={`vessel vessel-${kind}`}>
      <svg viewBox={geometry.viewBox} role="img" aria-hidden="true">
        <defs>
          <clipPath id={`${uid}-inside`}>
            <path d={geometry.interior} />
          </clipPath>
          <linearGradient id={`${uid}-glass`} x1="0" x2="1" y1="0" y2="0">
            <stop offset="0" stopColor="#e7f4f7" stopOpacity="0.72" />
            <stop offset="0.42" stopColor="#ffffff" stopOpacity="0.12" />
            <stop offset="1" stopColor="#c5dce4" stopOpacity="0.5" />
          </linearGradient>
          <linearGradient id={`${uid}-liquid`} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor={topColour} stopOpacity="0.62" />
            <stop offset="1" stopColor={baseColour} stopOpacity="0.94" />
          </linearGradient>
        </defs>
        <path className="vessel-glass" d={geometry.body} fill={`url(#${uid}-glass)`} stroke="#7c9aa6" strokeWidth="1.6" />
        <g clipPath={`url(#${uid}-inside)`}>
          {liquids.length > 0 ? (
            <>
              <rect
                x={area.x}
                y={surface}
                width={area.width}
                height={bottom - surface + 2}
                fill={`url(#${uid}-liquid)`}
              />
              <ellipse
                className="vessel-surface"
                cx={center}
                cy={surface}
                rx={area.width / 2 - 1}
                ry={kind === "erlenmeyer" ? 5 : 3.4}
                fill={topColour}
              />
              <ellipse cx={center} cy={surface + 1.4} rx={area.width * 0.28} ry="1.2" fill="#ffffff" fillOpacity="0.55" />
            </>
          ) : null}
          {solids.map((solid, index) => (
            <path
              key={solid.id}
              d={`M${area.x + 3} ${bottom - index * 7} Q ${center} ${bottom - 24 - index * 6} ${area.x + area.width - 3} ${bottom - index * 7} Z`}
              fill={solid.solidColor || solid.color}
              opacity={0.92}
            />
          ))}
          {solids.length > 0
            ? Array.from({ length: 16 }, (_, index) => {
                const solid = solids[index % solids.length];
                return (
                  <circle
                    key={index}
                    cx={area.x + 7 + ((index * 19) % Math.max(8, area.width - 14))}
                    cy={bottom - 5 - (index % 4) * 4}
                    r={1.1 + (index % 3) * 0.45}
                    fill={solid.solidColor || solid.color}
                    stroke="#4d645c"
                    strokeWidth="0.35"
                  />
                );
              })
            : null}
          {gases.map((gas, index) => (
            <ellipse
              key={gas.id}
              className="vessel-gas"
              cx={center}
              cy={area.y + 22 + index * 16}
              rx={Math.min(18, area.width * 0.28)}
              ry="7"
              fill={gas.color}
              opacity="0.35"
            />
          ))}
          {pouring && isLiquid(pouring) ? (
            <line
              className="vessel-pour"
              x1={center}
              x2={center}
              y1={area.y + 2}
              y2={Math.max(area.y + 18, surface)}
              stroke={pourColour}
              strokeWidth="3.2"
              strokeLinecap="round"
            />
          ) : null}
          {pouring && !isLiquid(pouring)
            ? Array.from({ length: 5 }, (_, index) => (
                <circle
                  key={index}
                  className="vessel-pour"
                  cx={center + (index - 2) * 2.5}
                  cy={area.y + 14 + index * 12}
                  r="2"
                  fill={pourColour}
                />
              ))
            : null}
        </g>
        <ReactionVesselEffects
          presentation={presentation}
          geometry={geometry}
          clipId={`${uid}-inside`}
          surfaceY={liquids.length > 0 ? surface : bottom - 20}
          active={Boolean(presentation && presentation.channels.length > 0)}
          startedAt={reactionAt}
        />
        <path className="vessel-rim" d={geometry.rim} fill="#f7fbfc" stroke="#89aab4" strokeWidth="1.15" />
        <path
          d={`M${area.x + 8} ${area.y + 10} v${Math.max(16, area.height * 0.4)}`}
          fill="none"
          stroke="#ffffff"
          strokeWidth="2.6"
          strokeLinecap="round"
          opacity="0.72"
        />
      </svg>
      <ul className="vessel-contents">
        {contents.map((chemical) => (
          <li key={chemical.id}>
            <strong>{chemical.formula}</strong>
            <span>{chemical.name}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
