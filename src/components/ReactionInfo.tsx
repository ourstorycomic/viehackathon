"use client";

import React from "react";
import type { ReactionPresentation } from "../lib/glassware";
import { observationLabels, gasObservation } from "./ReactionEffects";
import ReactionVideoPlayer, { matchCommonsClip, type VideoReference } from "./ReactionVideoPlayer";
import type { ConditionMode } from "./ReactionConditions";
import "./ReactionInfo.css";

export interface ReactionViewData {
  equation: string;
  equationHtml: string;
  type?: string;
  heatChange?: "none" | "exothermic" | "endothermic";
  pendingConditions?: boolean;
  unverified?: boolean;
  descriptionEn?: string;
  observationsEn?: readonly string[];
  conditionsEn?: readonly string[];
  presentation?: ReactionPresentation | null;
  realVideo?: VideoReference;
}

/** Only the host supplies equation text; model responses never enter this renderer. */
export function safeEquationHtml(html: string): string {
  return html.replace(/<[^>]*>/g, (tag) => {
    if (/^<\/(?:span|sub|sup|strong)>$/i.test(tag)) return tag;
    if (/^<(?:sub|sup|strong|br)\s*\/?>$/i.test(tag)) return tag;
    const span = /^<span(?:\s+class=["']([\w\s:-]+)["'])?\s*>$/i.exec(tag);
    return span ? `<span${span[1] ? ` class="${span[1]}"` : ""}>` : "";
  });
}
export function EquationHtml({ equation, equationHtml }: { equation: string; equationHtml: string }) {
  return <div className="dat-equation" aria-label="Simulation equation">
    <span>Simulation equation</span>
    {equationHtml ? <strong aria-label={equation} dangerouslySetInnerHTML={{ __html: safeEquationHtml(equationHtml) }}/> : <strong>{equation || "No equation supplied"}</strong>}
  </div>;
}
const reactionNames: Record<string, string> = {
  acid_base: "Acid–base reaction", metal_acid: "Metal–acid reaction", precipitation: "Precipitation",
  color_change: "Colour change", redox: "Oxidation–reduction", combustion: "Combustion",
  gas_evolution: "Gas evolution", complex: "Complex formation", none: "No reaction",
};
export function englishObservations(reaction: ReactionViewData, presentation?: ReactionPresentation | null): string[] {
  if (reaction.unverified) return ["This combination has no verified reaction data."];
  if (reaction.pendingConditions) return ["The reaction requires conditions that have not been selected."];
  if (reaction.observationsEn?.length) return Array.from(reaction.observationsEn);
  if (!presentation?.channels.length) return ["No visible effect is specified by the supplied simulation data."];
  const lines = Array.from(new Set(presentation.channels.map((channel) => observationLabels[channel.kind])));
  const gas = gasObservation(presentation);
  return gas ? [...lines, gas] : lines;
}

export default function ReactionInfo({ reaction, presentation = reaction.presentation, reactantIds, conditionMode = "room", video, onReset, onReplay, onOpenExperiments }: {
  reaction: ReactionViewData;
  presentation?: ReactionPresentation | null;
  reactantIds?: readonly string[];
  conditionMode?: ConditionMode;
  video?: VideoReference | null;
  onReset?: () => void;
  onReplay?: () => void;
  onOpenExperiments?: () => void;
}) {
  const selectedVideo = video || reaction.realVideo || (reactantIds ? matchCommonsClip(reactantIds, conditionMode) : null);
  return <section className="dat-reaction-info" id="reaction-details-area" aria-label="Reaction results">
    <header><div><span>EXPERIMENT RESULTS</span><h2>{reactionNames[reaction.type || ""] || "Reaction observations"}</h2></div><small>{reaction.heatChange === "exothermic" ? "Exothermic · heat released" : reaction.heatChange === "endothermic" ? "Endothermic · heat absorbed" : "No heat change specified"}</small></header>
    {reaction.descriptionEn && <p>{reaction.descriptionEn}</p>}
    <EquationHtml equation={reaction.equation} equationHtml={reaction.equationHtml}/>
    <h3>Observations</h3>
    <ol>{englishObservations(reaction, presentation).map((line, index) => <li key={index}>{line}</li>)}</ol>
    {!!reaction.conditionsEn?.length && <p><b>Conditions:</b> {reaction.conditionsEn.join(" · ")}</p>}
    <ReactionVideoPlayer video={selectedVideo}/>
    <footer>{onReset && <button type="button" onClick={onReset}>Clear bench</button>}{onReplay && <button type="button" onClick={onReplay}>Replay</button>}{onOpenExperiments && <button type="button" onClick={onOpenExperiments}>Choose experiment</button>}</footer>
  </section>;
}
