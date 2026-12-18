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
