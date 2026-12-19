/** Shared entry point for the bench, vessel views, and equation panel. */
export {
  labChemicals, getChemicalById, chemicalCategories,
} from "./chemicals";
export type {
  Chemical, ChemicalCategory, ChemicalState, SolidKind,
} from "./chemicals";

export {
  getReaction, getHeatingReaction, unverifiedReaction, reactionModes,
} from "./reactions";
export type { ChemicalReference } from "./reactions";
export type {
  ReactionResult, ReactionType, ReactionConditions, ReactionMode,
  ReactionEffect, HeatChange,
} from "./reactionTypes";

export {
  reactionPresentation, channelActivity, reactionEffectTypes, reactionGasLabels,
  isReactionEffectType, isReactionGas,
} from "./reactionPresentation";
export type {
  ReactionPresentation, ReactionEffectType, ReactionGas, VisualChannel, VisualKind,
} from "./reactionPresentation";

export { experiments, getExperimentById } from "./experiments";
export type { Experiment, ExperimentBadge } from "./experiments";
