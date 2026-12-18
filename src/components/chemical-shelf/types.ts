export type ShelfCategory =
  | "acid"
  | "base"
  | "indicator"
  | "metal"
  | "salt"
  | "gas"
  | "organic"
  | "other";

export type ShelfState = "liquid" | "solid" | "gas" | "aqueous";

export const CHEMICAL_DRAG_TYPE = "application/viehackathon-chemical";

/** Fields the shelf draws. The chemistry branch owns equations and hazards. */
export type ShelfChemical = {
  id: string;
  name: string;
  formula: string;
  category: ShelfCategory;
  state: ShelfState;
  color: string;
  liquidColor: string;
  solidColor?: string;
  solidType?: "crystal" | "metal" | "powder" | "chunk";
  /** Shown on the safety gate. The chemistry branch can replace these flags. */
  hazard?: boolean;
  corrosive?: boolean;
  toxic?: boolean;
  flammable?: boolean;
};
