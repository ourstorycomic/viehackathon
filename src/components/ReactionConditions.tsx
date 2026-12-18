"use client";

import React from "react";
import { CONDITION_MODES, type ConditionMode } from "@/lib/reactionModes";
export { conditionsForMode, type ConditionMode } from "@/lib/reactionModes";

export default function ReactionConditions({ value, onChange, disabled = false }: {
  value: ConditionMode;
  onChange: (mode: ConditionMode) => void;
  disabled?: boolean;
}) {
  return <div className="reaction-condition-controls" role="group" aria-label="Điều kiện phản ứng" aria-disabled={disabled}>
    <span>Điều kiện khảo sát</span>
    {CONDITION_MODES.map(([mode, label]) => (
      <button type="button" key={mode} aria-pressed={value === mode} disabled={disabled} onClick={() => onChange(mode)}>{label}</button>
    ))}
  </div>;
}
