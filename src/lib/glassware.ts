/** Presentation contracts only. Reaction lookup and equations belong to the host. */
export type GlasswareType = "test-tube" | "beaker" | "erlenmeyer";
export type TransactionType = "pour" | "drop" | "none";
export interface ChemicalSample {
  id: string;
  name?: string;
  formula: string;
  state: "solid" | "liquid" | "aqueous" | "gas";
  color?: string;
  liquidColor?: string;
  solidColor?: string;
  solidType?: "powder" | "crystal" | "metal" | "chunk";
}
export type VisualKind = "bubbles" | "plume" | "flame" | "sparks" | "flash" | "burst" | "precipitate" | "mix" | "dissolve";
export interface VisualChannel {
  kind: VisualKind;
  color: string;
  intensity: "low" | "medium" | "high";
  durationMs: number;
  delayMs: number;
  label?: string;
}
/** Accepts the host's reactionPresentation result without generating chemistry. */
export interface ReactionPresentation {
  channels: readonly VisualChannel[];
  durationMs: number;
  liquidColor?: string | null;
  sedimentColor?: string | null;
  gasLabel?: string | null;
  gasIsColorless?: boolean;
}
export interface GlasswareGeometry {
  width: number;
  height: number;
  viewBox: string;
  body: string;
  interior: string;
  rim: string;
  contentArea: { x: number; y: number; width: number; height: number };
}
export const glasswareNames: Record<GlasswareType, string> = {
  "test-tube": "Test tube", beaker: "Beaker", erlenmeyer: "Erlenmeyer flask",
};
export const glasswareDescriptions: Record<GlasswareType, string> = {
  "test-tube": "Small samples and colour observations",
  beaker: "Mixing, dissolving and collecting precipitates",
  erlenmeyer: "Swirling and observing gas evolution",
};
export const glasswareGeometries: Record<GlasswareType, GlasswareGeometry> = {
  "test-tube": {
    width: 108, height: 220, viewBox: "0 0 108 220",
    body: "M24 24V171C24 209 84 209 84 171V24Z",
    interior: "M29 30V171C29 202 79 202 79 171V30Z",
    rim: "M20 23H88V30H20Z",
    contentArea: { x: 29, y: 33, width: 50, height: 160 },
  },
  beaker: {
    width: 166, height: 180, viewBox: "0 0 166 180",
    body: "M22 28H126L146 19L142 36V150Q142 164 128 164H36Q22 164 22 150Z",
    interior: "M28 35H136V149Q136 158 127 158H37Q28 158 28 149Z",
    rim: "M19 25H125L147 16L150 22L129 33H19Z",
    contentArea: { x: 28, y: 39, width: 108, height: 115 },
  },
  erlenmeyer: {
    width: 154, height: 206, viewBox: "0 0 154 206",
    body: "M57 22H97V73L139 169Q146 190 124 191H30Q8 190 15 169L57 73Z",
    interior: "M63 30H91V75L133 171Q138 184 123 185H31Q16 184 21 171L63 75Z",
    rim: "M52 20H102V28H52Z",
    contentArea: { x: 20, y: 75, width: 114, height: 108 },
  },
};
export function getTransactionType(chemical: ChemicalSample | null): TransactionType {
  return chemical ? chemical.state === "solid" ? "drop" : "pour" : "none";
}
export function suggestGlassware(first: ChemicalSample | null, second: ChemicalSample | null, presentation?: ReactionPresentation | null): GlasswareType {
  if (presentation?.channels.some((channel) => channel.kind === "bubbles" || channel.kind === "plume")) return "erlenmeyer";
  if (first?.state === "solid" || second?.state === "solid") return "beaker";
  return "test-tube";
}
