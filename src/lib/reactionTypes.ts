import type { ReactionEffectType } from "./reactionPresentation";

export const reactionModes = [
  "room", "heated", "concentrated", "concentrated-heated", "ignited",
] as const;

export type ReactionMode = (typeof reactionModes)[number];
export type ReactionType =
  | "acid_base" | "metal_acid" | "precipitation" | "color_change"
  | "redox" | "combustion" | "gas_evolution" | "complex" | "none";

export type HeatChange = "none" | "exothermic" | "endothermic";

export interface ReactionConditions {
  heated?: boolean;
  concentrated?: boolean;
  ignited?: boolean;
  /** Additional reagent context; none of the five modes implies an alkali. */
  alkaline?: boolean;
  acidified?: boolean;
  catalysts?: readonly string[];
}

export interface ReactionEffect {
  type: ReactionEffectType;
  intensity: "low" | "medium" | "high";
  duration: number;
  targetColor?: string;
  delayMs?: number;
  particleCount?: number;
}

export interface ReactionResult {
  type: ReactionType;
  status: "recorded" | "no-reaction" | "pending-conditions" | "unverified";
  equation: string;
  equationHtml: string;
  description: string;
  products: string[];
  observations: string[];
  heatChange: HeatChange;
  conditions: string[];
  effects: ReactionEffect[];
  medium?: "liquid" | "dry";
  pendingConditions?: boolean;
  unverified?: boolean;
}

/** Declarative reaction facts, separate from lookup and presentation logic. */
export interface ReactionDefinition {
  reactants: readonly [string, string];
  type: ReactionType;
  equation: string;
  products: readonly string[];
  heatChange: HeatChange;
  effects: readonly ReactionEffect[];
}

export interface HeatingDefinition extends Omit<ReactionDefinition, "reactants"> {
  chemicalId: string;
}
