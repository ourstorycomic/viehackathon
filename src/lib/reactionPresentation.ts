import type { ReactionResult, ReactionEffect } from "./reactionTypes";

/** Effect names shared by the chemistry data and the reaction view. */
export const reactionEffectTypes = [
  "bubbles",
  "plume",
  "flame",
  "sparks",
  "flash",
  "burst",
  "precipitate",
  "mix",
  "dissolve",
] as const;

export type ReactionEffectType = (typeof reactionEffectTypes)[number];

/** Display formulas for the gas identifiers supported by the effect model. */
export const reactionGasLabels = {
  h2: "H₂",
  co2: "CO₂",
  o2: "O₂",
  so2: "SO₂",
  no: "NO",
  no2: "NO₂",
  nh3: "NH₃",
  h2s: "H₂S",
  c2h2: "C₂H₂",
  cl2: "Cl₂",
} as const;

export type ReactionGas = keyof typeof reactionGasLabels;

export function isReactionEffectType(value: unknown): value is ReactionEffectType {
  return (
    typeof value === "string" &&
    reactionEffectTypes.some((effect) => effect === value)
  );
}

export function isReactionGas(value: unknown): value is ReactionGas {
  return (
    typeof value === "string" &&
    Object.prototype.hasOwnProperty.call(reactionGasLabels, value)
  );
}

export type VisualKind = ReactionEffectType;

export interface VisualChannel {
  kind: VisualKind;
  color: string;
  intensity: ReactionEffect["intensity"];
  durationMs: number;
  delayMs: number;
  label: string;
}

export interface ReactionPresentation {
  channels: VisualChannel[];
  durationMs: number;
  gasLabel: string | null;
  gasIsColorless: boolean;
  liquidColor: string | null;
  sedimentColor: string | null;
  sound: "bubbles" | "crackle" | "hiss" | "explosion" | null;
}

const gasColors: Partial<Record<ReactionGas, string>> = { no2: "#a34f27", cl2: "#a6b83b" };
const aerosolProducts = new Set(["nh4cl", "mgo", "p2o5", "fecl3", "cucl2", "c"]);
const effectLabels: Record<ReactionEffectType, string> = {
  bubbles: "Gas bubbles", plume: "Suspended aerosol particles", flame: "Flame at the reaction site",
  sparks: "Incandescent sparks", flash: "Brief light emission", burst: "Local pressure pulse",
  precipitate: "Solid product settling", mix: "Color change", dissolve: "Reagent consumed",
};

/** Produce finite channels that both the vessel and the equation view can share. */
export function reactionPresentation(reaction: ReactionResult | null | undefined): ReactionPresentation {
  const empty: ReactionPresentation = {
    channels: [], durationMs: 0, gasLabel: null, gasIsColorless: false,
    liquidColor: null, sedimentColor: null, sound: null,
  };
  if (!reaction || reaction.type === "none" || reaction.unverified || reaction.pendingConditions) return empty;
  const gases = Array.from(new Set(reaction.products.filter(isReactionGas)));
  const coloredGas = gases.find((gas) => gasColors[gas]);
  const colorless = gases.length > 0 && !coloredGas;
  const hasFlame = reaction.effects.some((effect) => effect.type === "flame");
  const hasBurst = reaction.effects.some((effect) => effect.type === "burst");
  const aerosol = reaction.products.some((id) => aerosolProducts.has(id));
  const channels: VisualChannel[] = [];

  for (const effect of reaction.effects) {
    if (!isReactionEffectType(effect.type)) continue;
    if (effect.type === "bubbles" && (reaction.type === "combustion" || reaction.medium === "dry" || !gases.length)) continue;
    if (effect.type === "plume" && colorless && !aerosol) continue;
    if (effect.type === "sparks" && !hasFlame) continue;
    if (effect.type === "flash" && !hasFlame && !hasBurst) continue;
    let color = effect.targetColor || "#ffffff";
    let label = effectLabels[effect.type];
    if (effect.type === "bubbles") color = "#d6ecf0";
    if (effect.type === "plume") {
      color = (coloredGas && gasColors[coloredGas]) || effect.targetColor || "#d6dadd";
      if (coloredGas) label = `${reactionGasLabels[coloredGas]} gas`;
    }
    if (effect.type === "sparks") color = "#ffc36a";
    if (effect.type === "flame") {
      if (reaction.products.includes("mgo")) color = "#f6f8ff";
      else color = effect.targetColor || (/C₂H₅OH/.test(reaction.equation) ? "#51a7ff" : /\bNa\b/.test(reaction.equation) ? "#ffce42" : "#ff9c42");
    }
    const limit = effect.type === "flash" ? 450 : effect.type === "burst" ? 650 : Infinity;
    channels.push({
      kind: effect.type, color, label, intensity: effect.intensity,
      durationMs: Math.min(effect.duration, limit), delayMs: effect.delayMs ?? 0,
    });
  }
  if (coloredGas && !channels.some((channel) => channel.kind === "plume")) {
    channels.push({
      kind: "plume", color: gasColors[coloredGas]!, label: `${reactionGasLabels[coloredGas]} gas`,
      intensity: "medium", durationMs: 5000, delayMs: 0,
    });
  }
  if (hasFlame && reaction.products.includes("mgo") && !channels.some((channel) => channel.kind === "plume")) {
    channels.push({
      kind: "plume", color: "#dce0e5", label: "White MgO aerosol",
      intensity: "medium", durationMs: 5000, delayMs: 400,
    });
  }
  const has = (kind: VisualKind) => channels.some((channel) => channel.kind === kind);
  return {
    channels,
    durationMs: Math.max(0, ...channels.map((channel) => channel.delayMs + channel.durationMs)),
    gasLabel: gases.map((gas) => `${reactionGasLabels[gas]}${gas === "no" ? " (initially colorless; oxidizes in air)" : gasColors[gas] ? " (colored gas)" : " (colorless gas)"}`).join(" · ") || null,
    gasIsColorless: colorless,
    liquidColor: channels.find((channel) => channel.kind === "mix")?.color || null,
    sedimentColor: channels.find((channel) => channel.kind === "precipitate")?.color || null,
    sound: has("burst") ? "explosion" : has("flame") || has("sparks") ? "crackle" : has("bubbles") ? "bubbles" : has("plume") ? "hiss" : null,
  };
}

/** Shared activity envelope; delayed channels stop emitting at their deadline. */
export function channelActivity(channel: VisualChannel, elapsedMs: number): number {
  if (!Number.isFinite(elapsedMs) || !Number.isFinite(channel.durationMs) || !Number.isFinite(channel.delayMs) || channel.durationMs <= 0) return 0;
  const age = elapsedMs - channel.delayMs;
  if (age < 0 || age >= channel.durationMs) return 0;
  return Math.max(0, Math.min(1, age / 220) * Math.min(1, (channel.durationMs - age) / 650));
}
