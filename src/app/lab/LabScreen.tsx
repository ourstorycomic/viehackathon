"use client";

import { useState } from "react";
import ChemicalSampleIllustration from "@/components/chemical-shelf/ChemicalSampleIllustration";
import ChemicalShelf from "@/components/chemical-shelf/ChemicalShelf";
import ChemistryBenchWelcome from "@/components/chemical-shelf/ChemistryBenchWelcome";
import { shelfChemicals } from "@/components/chemical-shelf/catalog";
import type { ShelfChemical } from "@/components/chemical-shelf/types";

export default function LabScreen() {
  const [slot1, setSlot1] = useState<ShelfChemical | null>(null);
  const [slot2, setSlot2] = useState<ShelfChemical | null>(null);

  function selectChemical(chemical: ShelfChemical) {
    if (slot1?.id === chemical.id) {
      setSlot1(slot2);
      setSlot2(null);
      return;
    }
    if (slot2?.id === chemical.id) {
      setSlot2(null);
      return;
    }
    if (!slot1) {
      setSlot1(chemical);
      return;
    }
    if (!slot2) {
      setSlot2(chemical);
      return;
    }
    setSlot1(chemical);
  }

  const selected = [slot1, slot2].filter((item): item is ShelfChemical => item !== null);

  return (
    <main className="lab-shell">
      <ChemicalShelf
        chemicals={shelfChemicals}
        slot1={slot1}
        slot2={slot2}
        onSelect={selectChemical}
        onReset={() => {
          setSlot1(null);
          setSlot2(null);
        }}
      />
      <section className="lab-stage" aria-label="Bench">
        <div className="lab-beaker-slot">
          {selected.length === 0 ? (
            <ChemistryBenchWelcome />
          ) : (
            <div className="bench-selection">
              {selected.map((chemical) => (
                <figure key={chemical.id}>
                  <ChemicalSampleIllustration chemical={chemical} />
                  <figcaption>
                    <strong>{chemical.name}</strong>
                    <span>{chemical.formula}</span>
                  </figcaption>
                </figure>
              ))}
            </div>
          )}
        </div>
        <section className="reaction-result-note" aria-label="Equation">
          <header>
            <div>
              <span>RESULT</span>
              <h2>
                {selected.length === 2
                  ? "Two chemicals on the bench"
                  : "Waiting for a reaction"}
              </h2>
            </div>
          </header>
          <div className="reaction-result-content">
            <div className="reaction-equation">
              <span>Selected</span>
              <strong>
                {selected.length === 0
                  ? "—"
                  : selected.map((chemical) => chemical.formula).join(" + ")}
              </strong>
            </div>
          </div>
        </section>
      </section>
    </main>
  );
}
