"use client";

import { useMemo, useState } from "react";
import ChemicalSampleIllustration from "./ChemicalSampleIllustration";
import { CHEMICAL_DRAG_TYPE, type ShelfCategory, type ShelfChemical } from "./types";

const CATEGORIES: Array<{ id: ShelfCategory | "all"; label: string }> = [
  { id: "all", label: "All" },
  { id: "acid", label: "Acids" },
  { id: "base", label: "Bases" },
  { id: "salt", label: "Salts" },
  { id: "metal", label: "Metals" },
  { id: "gas", label: "Gases" },
  { id: "indicator", label: "Indicators" },
  { id: "organic", label: "Organic" },
  { id: "other", label: "Other" },
];

const SUBSCRIPTS = "₀₁₂₃₄₅₆₇₈₉";

function fold(value: string) {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[₀-₉]/g, (digit) => String(SUBSCRIPTS.indexOf(digit)));
}

export default function ChemicalShelf({
  chemicals,
  slot1,
  slot2,
  onSelect,
  onReset,
}: {
  chemicals: ShelfChemical[];
  slot1: ShelfChemical | null;
  slot2: ShelfChemical | null;
  onSelect: (chemical: ShelfChemical) => void;
  onReset: () => void;
}) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<ShelfCategory | "all">("all");
  const foldedQuery = fold(query.trim());

  const visible = useMemo(() => {
    return chemicals.filter((chemical) => {
      if (category !== "all" && chemical.category !== category) return false;
      if (!foldedQuery) return true;
      const haystack = `${fold(chemical.name)} ${fold(chemical.formula)} ${chemical.id}`;
      return haystack.includes(foldedQuery);
    });
  }, [chemicals, category, foldedQuery]);

  return (
    <aside className="chemical-register" aria-label="Chemical shelf">
      <div className="chemical-register-heading">
        <div className="chemical-register-title">
          <h2>Chemicals</h2>
          <span>
            {visible.length} / {chemicals.length}
          </span>
        </div>
        <input
          className="chemical-search"
          type="search"
          aria-label="Search by name or formula"
          placeholder="Name or formula"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <div className="chemical-categories" role="group" aria-label="Category">
          {CATEGORIES.map((item) => (
            <button
              key={item.id}
              type="button"
              aria-pressed={category === item.id}
              onClick={() => setCategory(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>
        <div className="chemical-slots">
          <span>
            01 <b>{slot1?.formula || "Empty"}</b>
          </span>
          <span>
            02 <b>{slot2?.formula || "Empty"}</b>
          </span>
          <button type="button" onClick={onReset} disabled={!slot1 && !slot2}>
            Clear
          </button>
        </div>
      </div>
      <ul className="chemical-register-body">
        {visible.length === 0 ? (
          <li className="lab-slot">No chemical matches that search.</li>
        ) : (
          visible.map((chemical) => {
            const picked =
              slot1?.id === chemical.id ? "slot-1" : slot2?.id === chemical.id ? "slot-2" : "";
            return (
              <li key={chemical.id}>
                <button
                  type="button"
                  className={`chemical-row ${picked}`}
                  draggable
                  onDragStart={(event) => {
                    event.dataTransfer.setData(CHEMICAL_DRAG_TYPE, chemical.id);
                    event.dataTransfer.effectAllowed = "copy";
                  }}
                  onClick={() => onSelect(chemical)}
                >
                  <ChemicalSampleIllustration chemical={chemical} />
                  <span>
                    <strong>{chemical.name}</strong>
                    <em>{chemical.formula}</em>
                  </span>
                </button>
              </li>
            );
          })
        )}
      </ul>
    </aside>
  );
}
