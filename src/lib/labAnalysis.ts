import type { ReactionResult } from "./reactions";
import { reactionPresentation, type VisualKind } from "./reactionPresentation";

const observations: Record<VisualKind, string> = {
  bubbles: "Gas bubbles rise through the liquid.",
  plume: "A visible gas or aerosol plume leaves the vessel.",
  flame: "A flame appears at the reaction site.",
  sparks: "The reaction emits sparks.",
  flash: "A brief flash of light is visible.",
  burst: "A brief local pressure pulse is simulated.",
  precipitate: "A solid precipitate forms and settles.",
  mix: "The solution changes colour.",
  dissolve: "The solid gradually dissolves.",
};

/** English guidance from simulation data, available without an AI connection. */
export function localLabAnalysis(reaction: ReactionResult | null): string {
  if (!reaction) return "Select chemicals and run a simulation, then ask about the equation, observations, conditions or video sources.";
  if (reaction.unverified) return "This combination has no verified reaction data in the simulation. An equation or observable reaction cannot be confirmed.";
  if (reaction.pendingConditions) return "The selected conditions do not activate this reaction in the simulation. Compare the condition controls and run it again before interpreting any effects.";
  if (reaction.type === "none") return "No reaction is predicted under the selected conditions. The simulation does not show gas, a flame or a precipitate.";
  const plan = reactionPresentation(reaction);
  const lines = Array.from(new Set(plan.channels.map((channel) => observations[channel.kind])));
  if (plan.gasIsColorless) lines.push("The gas product is colourless; the gas itself has no visible colour.");
  lines.push(reaction.heatChange === "exothermic" ? "The process releases heat (exothermic)." : reaction.heatChange === "endothermic" ? "The process absorbs heat (endothermic)." : "The model does not specify a significant heat change.");
  lines.push("The equation displayed above comes directly from the simulation.");
  if (reaction.realVideo) lines.push(reaction.realVideo.match === "different-conditions" ? "The linked video uses different conditions. Compare its notes before interpreting its observations." : "A source video is linked below for comparison with the simulation.");
  else lines.push("An exact source video is not available for this combination.");
  return lines.map((line) => `- ${line}`).join("\n");
}
