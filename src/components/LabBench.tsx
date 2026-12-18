"use client";

import { useEffect, useRef, useState } from "react";
import ChemicalShelf from "@/components/chemical-shelf/ChemicalShelf";
import ChemistryBenchWelcome from "@/components/chemical-shelf/ChemistryBenchWelcome";
import { shelfChemicals } from "@/components/chemical-shelf/catalog";
import { CHEMICAL_DRAG_TYPE, type ShelfChemical } from "@/components/chemical-shelf/types";

export type GlasswareKind = "test-tube" | "beaker" | "erlenmeyer";

type BenchCondition = "room";

export type BenchReaction = {
  equation: string;
  equationHtml: string;
};

const GLASSWARE: Array<{ id: GlasswareKind; label: string }> = [
  { id: "test-tube", label: "Test tube" },
  { id: "beaker", label: "Beaker" },
  { id: "erlenmeyer", label: "Flask" },
];

/**
 * Stand-in for `getReaction` from `@/lib/chemistry`.
 * Returns null until the chemistry branch publishes a checked pair.
 * This bench does not invent an equation.
 */
function getReaction(
  _left: ShelfChemical,
  _right: ShelfChemical,
  _condition: BenchCondition,
): BenchReaction | null {
  return null;
}

function isLiquid(chemical: ShelfChemical) {
  return chemical.state === "liquid" || chemical.state === "aqueous";
}

export default function LabBench() {
  const [slot1, setSlot1] = useState<ShelfChemical | null>(null);
  const [slot2, setSlot2] = useState<ShelfChemical | null>(null);
  const [glassware, setGlassware] = useState<GlasswareKind>("test-tube");
  const [dragOver, setDragOver] = useState(false);
  const [pouring, setPouring] = useState<ShelfChemical | null>(null);
  const [reaction, setReaction] = useState<BenchReaction | null>(null);
  const pourTimer = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (pourTimer.current) window.clearTimeout(pourTimer.current);
    };
  }, []);

  function startPour(chemical: ShelfChemical) {
    if (pourTimer.current) window.clearTimeout(pourTimer.current);
    setPouring(chemical);
    pourTimer.current = window.setTimeout(() => setPouring(null), 700);
  }

  function placeChemical(chemical: ShelfChemical) {
    if (slot1?.id === chemical.id) {
      setSlot1(slot2);
      setSlot2(null);
      setReaction(null);
      return;
    }
    if (slot2?.id === chemical.id) {
      setSlot2(null);
      setReaction(null);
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
      setReaction(getReaction(slot1, chemical, "room"));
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
    setDragOver(false);
  }

  function dropChemical(event: React.DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragOver(false);
    const id = event.dataTransfer.getData(CHEMICAL_DRAG_TYPE);
    const chemical = shelfChemicals.find((item) => item.id === id);
    if (chemical) placeChemical(chemical);
  }

  const contents = [slot1, slot2].filter((item): item is ShelfChemical => item !== null);
  const liquids = contents.filter(isLiquid);
  const fill = liquids.at(-1)?.liquidColor ?? "transparent";
  const fillHeight = liquids.length === 0 ? "0%" : liquids.length === 1 ? "42%" : "68%";
  const equationText =
    reaction?.equation ??
    (contents.length === 0 ? "—" : contents.map((chemical) => chemical.formula).join(" + "));

  return (
    <main className="lab-shell">
      <ChemicalShelf
        chemicals={shelfChemicals}
        slot1={slot1}
        slot2={slot2}
        onSelect={placeChemical}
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
          <button type="button" onClick={resetBench} disabled={contents.length === 0 && !pouring}>
            Reset bench
          </button>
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
              fill={fill}
              fillHeight={fillHeight}
              pouring={pouring}
              contents={contents}
            />
          )}
        </div>
        <section className="reaction-result-note" aria-label="Equation">
          <header>
            <div>
              <span>RESULT</span>
              <h2>
                {contents.length < 2
                  ? "Waiting for a reaction"
                  : reaction
                    ? "Checked equation"
                    : "No checked equation yet"}
              </h2>
            </div>
          </header>
          <div className="reaction-result-content">
            <div className="reaction-equation">
              <span>Equation</span>
              <strong>{equationText}</strong>
            </div>
            {contents.length === 2 && !reaction ? (
              <p className="reaction-pending">
                This pair is not in the chemistry catalog on this branch yet.
              </p>
            ) : null}
          </div>
        </section>
      </section>
    </main>
  );
}

function Vessel({
  kind,
  fill,
  fillHeight,
  pouring,
  contents,
}: {
  kind: GlasswareKind;
  fill: string;
  fillHeight: string;
  pouring: ShelfChemical | null;
  contents: ShelfChemical[];
}) {
  return (
    <div className={`vessel vessel-${kind}`}>
      <svg viewBox={kind === "beaker" ? "0 0 140 110" : "0 0 120 170"} aria-hidden="true">
        {kind === "test-tube" && (
          <path d="M42 16 H78 V128 Q60 156 42 128 Z" />
        )}
        {kind === "beaker" && (
          <path d="M28 16 H112 V78 Q70 98 28 78 Z M18 16 H36 L28 28" />
        )}
        {kind === "erlenmeyer" && (
          <path d="M48 14 H72 L104 132 Q60 154 16 132 Z" />
        )}
      </svg>
      <div className="vessel-fill" style={{ background: fill, height: fillHeight }} />
      {pouring ? (
        <span
          className={`pour-stream ${isLiquid(pouring) ? "pour-liquid" : "pour-solid"}`}
          style={{ background: isLiquid(pouring) ? pouring.liquidColor : pouring.solidColor || pouring.color }}
        />
      ) : null}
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
