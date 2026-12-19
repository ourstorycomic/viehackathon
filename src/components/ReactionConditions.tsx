"use client";

import React from "react";
import "./ReactionConditions.css";

export type ConditionMode = "room" | "heated" | "concentrated" | "concentrated-heated" | "ignited";
export const CONDITION_MODES: readonly (readonly [ConditionMode, string])[] = [
  ["room", "Room temperature"], ["heated", "Heated"], ["concentrated", "Concentrated"],
  ["concentrated-heated", "Concentrated + heated"], ["ignited", "Ignited"],
];
export default function ReactionConditions({ value, onChange, disabled = false }: { value: ConditionMode; onChange: (mode: ConditionMode) => void; disabled?: boolean }) {
  return <div className="dat-conditions" role="group" aria-label="Reaction conditions">
    <span>Conditions</span>
    {CONDITION_MODES.map(([mode, label]) => <button key={mode} type="button" aria-pressed={value === mode} disabled={disabled} onClick={() => onChange(mode)}>{label}</button>)}
  </div>;
}
