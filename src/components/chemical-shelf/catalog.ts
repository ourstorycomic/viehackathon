import type { ShelfChemical } from "./types";

/**
 * Chemicals the shelf can show before the chemistry branch is merged.
 * Swap this array for `labChemicals` from `@/lib/chemistry` when that file exists.
 * Do not add reaction equations here.
 */
export const shelfChemicals: ShelfChemical[] = [
  { id: "hcl", name: "Hydrochloric acid", formula: "HCl", category: "acid", state: "aqueous", color: "#e8eef8", liquidColor: "rgba(232,238,248,0.95)", hazard: true, corrosive: true },
  { id: "h2so4", name: "Sulfuric acid", formula: "H₂SO₄", category: "acid", state: "aqueous", color: "#e7eef8", liquidColor: "rgba(220,232,248,0.95)", hazard: true, corrosive: true },
  { id: "hno3", name: "Nitric acid", formula: "HNO₃", category: "acid", state: "aqueous", color: "#fff4cc", liquidColor: "rgba(255,244,204,0.95)", hazard: true, corrosive: true },
  { id: "ch3cooh", name: "Acetic acid", formula: "CH₃COOH", category: "acid", state: "aqueous", color: "#f7f3ea", liquidColor: "rgba(247,243,234,0.95)", hazard: true, corrosive: true },
  { id: "naoh", name: "Sodium hydroxide", formula: "NaOH", category: "base", state: "aqueous", color: "#f4f7fb", liquidColor: "rgba(244,247,251,0.95)", hazard: true, corrosive: true },
  { id: "koh", name: "Potassium hydroxide", formula: "KOH", category: "base", state: "aqueous", color: "#f3f6fb", liquidColor: "rgba(243,246,251,0.95)", hazard: true, corrosive: true },
  { id: "caoh2", name: "Calcium hydroxide", formula: "Ca(OH)₂", category: "base", state: "aqueous", color: "#f7f7f2", liquidColor: "rgba(247,247,242,0.9)", hazard: true, corrosive: true },
  { id: "nh3", name: "Ammonia solution", formula: "NH₃", category: "base", state: "aqueous", color: "#eef6f8", liquidColor: "rgba(220,236,242,0.9)", hazard: true, toxic: true },
  { id: "phenolphthalein", name: "Phenolphthalein", formula: "C₂₀H₁₄O₄", category: "indicator", state: "liquid", color: "#f8e8f2", liquidColor: "rgba(248,220,236,0.9)" },
  { id: "methyl-orange", name: "Methyl orange", formula: "C₁₄H₁₄N₃NaO₃S", category: "indicator", state: "aqueous", color: "#ff8a3d", liquidColor: "rgba(255,138,61,0.85)" },
  { id: "zn", name: "Zinc", formula: "Zn", category: "metal", state: "solid", color: "#c5ccd3", liquidColor: "transparent", solidColor: "#b7c0c8", solidType: "metal" },
  { id: "mg", name: "Magnesium", formula: "Mg", category: "metal", state: "solid", color: "#d5d8dc", liquidColor: "transparent", solidColor: "#cfd4d8", solidType: "metal" },
  { id: "fe", name: "Iron", formula: "Fe", category: "metal", state: "solid", color: "#8d9398", liquidColor: "transparent", solidColor: "#6e757b", solidType: "metal" },
  { id: "cu", name: "Copper", formula: "Cu", category: "metal", state: "solid", color: "#c47b45", liquidColor: "transparent", solidColor: "#b87333", solidType: "metal" },
  { id: "al", name: "Aluminium", formula: "Al", category: "metal", state: "solid", color: "#d7dde3", liquidColor: "transparent", solidColor: "#c5ced6", solidType: "metal" },
  { id: "nacl", name: "Sodium chloride", formula: "NaCl", category: "salt", state: "solid", color: "#f4f6f8", liquidColor: "transparent", solidColor: "#f2f4f6", solidType: "crystal" },
  { id: "cuso4", name: "Copper(II) sulfate", formula: "CuSO₄", category: "salt", state: "solid", color: "#3b82c4", liquidColor: "rgba(59,130,196,0.85)", solidColor: "#2f6fbe", solidType: "crystal", hazard: true, toxic: true },
  { id: "agno3", name: "Silver nitrate", formula: "AgNO₃", category: "salt", state: "solid", color: "#f7f7f5", liquidColor: "transparent", solidColor: "#f3f3f0", solidType: "crystal", hazard: true, corrosive: true },
  { id: "na2co3", name: "Sodium carbonate", formula: "Na₂CO₃", category: "salt", state: "solid", color: "#f6f4ee", liquidColor: "transparent", solidColor: "#efe8d8", solidType: "powder" },
  { id: "caco3", name: "Calcium carbonate", formula: "CaCO₃", category: "salt", state: "solid", color: "#f3f1ea", liquidColor: "transparent", solidColor: "#e7e2d6", solidType: "powder" },
  { id: "bacl2", name: "Barium chloride", formula: "BaCl₂", category: "salt", state: "solid", color: "#f5f7f4", liquidColor: "transparent", solidColor: "#eef2ee", solidType: "crystal", hazard: true, toxic: true },
  { id: "kmno4", name: "Potassium permanganate", formula: "KMnO₄", category: "salt", state: "solid", color: "#6d28d9", liquidColor: "rgba(109,40,217,0.75)", solidColor: "#5b21b6", solidType: "crystal", hazard: true },
  { id: "nahco3", name: "Sodium hydrogencarbonate", formula: "NaHCO₃", category: "salt", state: "solid", color: "#f7f6f2", liquidColor: "transparent", solidColor: "#f3f1ea", solidType: "powder" },
  { id: "fecl3", name: "Iron(III) chloride", formula: "FeCl₃", category: "salt", state: "solid", color: "#c2410c", liquidColor: "rgba(194,65,12,0.75)", solidColor: "#9a3412", solidType: "crystal", hazard: true, corrosive: true },
  { id: "h2", name: "Hydrogen", formula: "H₂", category: "gas", state: "gas", color: "#e8eef2", liquidColor: "transparent", solidColor: "#d5e3ea", hazard: true, flammable: true },
  { id: "o2", name: "Oxygen", formula: "O₂", category: "gas", state: "gas", color: "#e7f2ea", liquidColor: "transparent", solidColor: "#d7eadc" },
  { id: "co2", name: "Carbon dioxide", formula: "CO₂", category: "gas", state: "gas", color: "#e8eeea", liquidColor: "transparent", solidColor: "#d5e0d8" },
  { id: "cl2", name: "Chlorine", formula: "Cl₂", category: "gas", state: "gas", color: "#d9f99d", liquidColor: "transparent", solidColor: "#c6e87a", hazard: true, toxic: true },
  { id: "ethanol", name: "Ethanol", formula: "C₂H₅OH", category: "organic", state: "liquid", color: "#f8f5ee", liquidColor: "rgba(248,245,238,0.95)", hazard: true, flammable: true },
  { id: "glucose", name: "Glucose", formula: "C₆H₁₂O₆", category: "organic", state: "solid", color: "#f8f4ea", liquidColor: "transparent", solidColor: "#f3ead8", solidType: "powder" },
  { id: "water", name: "Water", formula: "H₂O", category: "other", state: "liquid", color: "#dbeafe", liquidColor: "rgba(191,219,254,0.85)" },
  { id: "h2o2", name: "Hydrogen peroxide", formula: "H₂O₂", category: "other", state: "aqueous", color: "#eef6ff", liquidColor: "rgba(226,238,252,0.95)", hazard: true, corrosive: true },
];
