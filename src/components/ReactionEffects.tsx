"use client";

import React from "react";
import type { ReactionPresentation, VisualKind } from "../lib/glassware";
import "./ReactionEffects.css";

export const observationLabels: Record<VisualKind, string> = {
  bubbles: "Gas bubbles", plume: "Visible gas or aerosol", flame: "Flame",
  sparks: "Sparks", flash: "Brief flash", burst: "Local pressure pulse",
  precipitate: "Precipitate forms and settles", mix: "Solution colour changes", dissolve: "Solid dissolves",
};
export function gasObservation(presentation: ReactionPresentation): string | null {
  if (!presentation.gasLabel) return null;
  const formula = presentation.gasLabel.split(/\s*·\s*/).filter((part) => /^[A-Z][A-Za-z0-9₀-₉()⁺⁻]*$/.test(part)).join(", ");
  return `${formula ? formula + ": " : ""}${presentation.gasIsColorless ? "Colourless gas" : "Gas product"}`;
}
export default function ReactionEffects({ presentation }: { presentation: ReactionPresentation | null }) {
  if (!presentation || !presentation.channels.length) return null;
  const kinds = Array.from(new Set(presentation.channels.map((channel) => channel.kind)));
  const gas = gasObservation(presentation);
  return <div className="dat-observations" role="status" aria-label="Simulated observations">
    {kinds.map((kind) => <span key={kind}>{observationLabels[kind]}</span>)}
    {gas && <span>{gas}</span>}
  </div>;
}
