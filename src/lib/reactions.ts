import { getChemicalById, type Chemical } from "./chemicals";
import { formatEquationHtml, reactionPairKey } from "./equationFormat";
import { reactionDefinitions } from "./reactionData";
import { heatingDefinitions } from "./heatingData";
import { reactionGasLabels, isReactionGas } from "./reactionPresentation";
import type {
  ReactionConditions, ReactionDefinition, ReactionMode, ReactionResult,
} from "./reactionTypes";

export type {
  ReactionConditions, ReactionDefinition, ReactionEffect, ReactionMode,
  ReactionResult, ReactionType, HeatChange,
} from "./reactionTypes";
export { reactionModes } from "./reactionTypes";

export type ChemicalReference = string | { id: string };

const pairDefinitions = new Map(reactionDefinitions.map((definition) => [
  reactionPairKey(...definition.reactants), definition,
]));
const heatingById = new Map(heatingDefinitions.map((definition) => [definition.chemicalId, definition]));

const modeConditions: Record<ReactionMode, ReactionConditions> = {
  room: {},
  heated: { heated: true },
  concentrated: { concentrated: true },
  "concentrated-heated": { concentrated: true, heated: true },
  ignited: { ignited: true },
};

function resolveChemical(reference: ChemicalReference | null | undefined): Chemical | undefined {
  const id = typeof reference === "string" ? reference : reference?.id;
  return typeof id === "string" ? getChemicalById(id) : undefined;
}

function readConditions(context: ReactionMode | ReactionConditions): ReactionConditions | null {
  if (typeof context === "string") {
    return Object.prototype.hasOwnProperty.call(modeConditions, context) ? modeConditions[context] : null;
  }
  if (!context || typeof context !== "object" || Array.isArray(context)) return null;
  for (const key of ["heated", "ignited", "concentrated", "alkaline", "acidified"] as const) {
    if (context[key] !== undefined && typeof context[key] !== "boolean") return null;
  }
  if (context.catalysts !== undefined && (
    !Array.isArray(context.catalysts) || !context.catalysts.every((id) => typeof id === "string")
  )) return null;
  return context;
}

/** Missing records are uncertainty, not evidence that two reagents cannot react. */
export function unverifiedReaction(
  left: ChemicalReference | null | undefined,
  right: ChemicalReference | null | undefined,
  reason = "No verified reaction data is available for this pair under these conditions.",
): ReactionResult {
  const a = resolveChemical(left);
  const b = resolveChemical(right);
  const ordered = a && b ? [a, b].sort((first, second) => first.id < second.id ? -1 : first.id > second.id ? 1 : 0) : [];
  const equation = ordered.length ? `${ordered[0].formula} + ${ordered[1].formula}: no verified equation available` : "No verified equation available";
  return {
    type: "none", status: "unverified", unverified: true,
    equation, equationHtml: formatEquationHtml(equation), description: reason,
    products: [], observations: ["Missing data does not establish that no reaction occurs."],
    heatChange: "none", conditions: [], effects: [],
  };
}

function observationsFor(definition: Pick<ReactionDefinition, "type" | "products" | "effects" | "heatChange">): string[] {
  if (definition.type === "none") return ["No visible reaction is recorded under the modeled conditions."];
  const observations: string[] = [];
  for (const id of definition.products) {
    if (isReactionGas(id)) observations.push(`${reactionGasLabels[id]} gas is produced.`);
  }
  if (definition.products.includes("no")) observations.push("NO is initially colorless and may turn brown as it oxidizes in air.");
  if (definition.effects.some((effect) => effect.type === "precipitate")) observations.push("A solid product forms or is deposited.");
  if (definition.effects.some((effect) => effect.type === "mix")) observations.push("The color of the mixture changes.");
  if (definition.effects.some((effect) => effect.type === "dissolve")) observations.push("The reagent is consumed as the reaction proceeds.");
  if (definition.effects.some((effect) => effect.type === "flame")) observations.push("A flame appears at the reaction site.");
  if (definition.heatChange === "exothermic") observations.push("Heat is released.");
  if (definition.heatChange === "endothermic") observations.push("Heat must be supplied for this process.");
  return observations.length ? observations : ["The reaction forms the products shown in the equation."];
}

/** Materialize fresh arrays so consumers cannot change future lookup results. */
export function resultFromDefinition(
  definition: Omit<ReactionDefinition, "reactants">,
  conditions: string[] = [],
): ReactionResult {
  const incomplete = /\.\.\.|…/.test(definition.equation);
  return {
    type: definition.type,
    status: incomplete ? "unverified" : definition.type === "none" ? "no-reaction" : "recorded",
    equation: definition.equation,
    equationHtml: formatEquationHtml(definition.equation),
    description: incomplete ? "The source equation is incomplete and has not been verified." :
      definition.type === "none" ? "No reaction is recorded under the modeled conditions." : "Reaction under the stated conditions.",
    products: incomplete ? [] : [...definition.products],
    observations: incomplete ? ["An incomplete equation must not be treated as a checked reaction."] : observationsFor(definition),
    heatChange: incomplete ? "none" : definition.heatChange,
    conditions: [...conditions],
    effects: incomplete || definition.type === "none" ? [] : definition.effects.map((effect) => ({ ...effect })),
    ...(incomplete ? { unverified: true } : {}),
  };
}

export function getReaction(
  left: ChemicalReference | null | undefined,
  right: ChemicalReference | null | undefined,
  context: ReactionMode | ReactionConditions = "room",
): ReactionResult | null {
  if (!left || !right) return null;
  const a = resolveChemical(left);
  const b = resolveChemical(right);
  if (!a || !b) return unverifiedReaction(left, right, "A reagent ID is not present in the chemical catalog.");
  const settings = readConditions(context);
  if (!settings) return unverifiedReaction(a, b, "The requested reaction conditions are not supported.");
  const definition = pairDefinitions.get(reactionPairKey(a.id, b.id));
  if (!definition) return unverifiedReaction(a, b);
  const pair = (x: string, y: string) => reactionPairKey(a.id, b.id) === reactionPairKey(x, y);

  // A dilute-acid record cannot be reused as a concentrated-acid prediction.
  const oxidizingAcid = [a.id, b.id].find((id) => id === "h2so4" || id === "hno3");
  if (settings.concentrated && oxidizingAcid && !pair("cu", oxidizingAcid) && !pair("ag", "hno3")) {
    return unverifiedReaction(a, b, "No matching concentrated-acid equation is recorded for this pair.");
  }

  let selected = definition;
  const conditions: string[] = [];
  const required: boolean[] = [];
  const requireCondition = (label: string, satisfied: boolean | undefined) => {
    conditions.push(label);
    required.push(satisfied === true);
  };
  if (pair("cu", "h2so4")) requireCondition("Concentrated sulfuric acid and heating are required.", settings.concentrated && settings.heated);
  if (pair("al", "fe2o3") || pair("al", "cuo")) requireCondition("Ignition is required; room-temperature mixing does not start thermite.", settings.ignited);
  if (definition.type === "combustion" && [a.id, b.id].includes("o2")) requireCondition("Ignition is required for combustion in oxygen.", settings.ignited);
  if (pair("fe", "cl2") || pair("cu", "cl2")) requireCondition("The metal must be heated or ignited.", settings.heated || settings.ignited);
  if (pair("h2", "cl2")) requireCondition("Light activation or ignition is required; use the ignition mode.", settings.ignited);
  if (pair("lipid", "naoh") || pair("ch3cooc2h5", "naoh") || pair("kclo3", "mno2")) requireCondition("Heating is required.", settings.heated);
  if (pair("ch3cooh", "etanol")) {
    requireCondition("Heating with concentrated sulfuric acid as a catalyst is required.", settings.heated && settings.concentrated && settings.catalysts?.includes("h2so4"));
  }
  if (pair("feso4", "kmno4")) requireCondition("A sulfuric-acid medium is required.", settings.acidified);
  if (pair("protein", "cuso4")) requireCondition("An additional alkaline medium is required for the biuret test.", settings.alkaline);
  if (pair("h2so4", "zn") || pair("h2so4", "fe") || pair("h2so4", "mg") || pair("h2so4", "al")) conditions.push("The recorded equation assumes dilute sulfuric acid.");
  if (pair("hno3", "fe") || pair("hno3", "al")) conditions.push("The recorded equation assumes dilute nitric acid.");
  if (pair("hno3", "ag")) requireCondition("The source equation assumes concentrated nitric acid.", settings.concentrated);

  if (pair("cu", "hno3")) {
    if (settings.concentrated) conditions.push("Concentrated nitric acid produces NO₂ in this model.");
    else {
      conditions.push("Dilute nitric acid produces initially colorless NO in this model.");
      selected = {
        ...definition, equation: "3Cu + 8HNO₃ (dilute) → 3Cu(NO₃)₂ + 2NO↑ + 4H₂O",
        products: ["cu_no32", "no", "water"],
        effects: [
          { type: "bubbles", intensity: "medium", duration: 5000 },
          { type: "mix", intensity: "medium", duration: 5000, targetColor: "#2688b8" },
        ],
      };
    }
  }

  const result = resultFromDefinition(selected, conditions);
  result.medium = [a, b].some((chemical) => chemical.state === "liquid" || chemical.state === "aqueous") ? "liquid" : "dry";
  if (result.unverified) return result;
  if (required.some((satisfied) => !satisfied)) {
    return {
      ...result, type: "none", status: "pending-conditions", pendingConditions: true,
      effects: [], products: [], heatChange: "none",
      description: "The recorded reaction requires conditions that have not been supplied.",
      observations: ["No reaction effects are shown until the required conditions are satisfied."],
    };
  }
  if (pair("nh3", "hcl")) {
    conditions.push(settings.concentrated ? "Concentrated reagents are assumed for the ammonium chloride aerosol." : "The reagents are dilute aqueous solutions; no white fume is modeled.");
    result.conditions = [...conditions];
    if (!settings.concentrated) result.effects = result.effects.filter((effect) => effect.type !== "plume");
  }
  return result;
}

/** Calling without a mode explicitly requests the recorded heating case. */
export function getHeatingReaction(
  reference: ChemicalReference | null | undefined,
  context: ReactionMode | ReactionConditions = "heated",
): ReactionResult | null {
  const chemical = resolveChemical(reference);
  if (!chemical) return null;
  const definition = heatingById.get(chemical.id);
  if (!definition) return null;
  const settings = readConditions(context);
  if (!settings) return unverifiedReaction(chemical, null, "The requested heating conditions are not supported.");
  const combustion = definition.type === "combustion";
  const conditions = [combustion
    ? "Heating or ignition in air is assumed; oxygen is supplied by the surrounding atmosphere."
    : "Sufficient heating for the recorded thermal decomposition is required."];
  if (chemical.id === "cuo") conditions.push("The recorded CuO decomposition requires a temperature above 1000 °C.");
  const result = resultFromDefinition(definition, conditions);
  result.medium = chemical.state === "liquid" || chemical.state === "aqueous" ? "liquid" : "dry";
  if (settings.heated || (combustion && settings.ignited)) return result;
  return {
    ...result, type: "none", status: "pending-conditions", pendingConditions: true,
    effects: [], products: [], heatChange: "none",
    description: "The requested heating or ignition has not been supplied.",
    observations: ["No thermal reaction is shown at room temperature."],
  };
}
