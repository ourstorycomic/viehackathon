import type { HeatingDefinition } from "./reactionTypes";

/** The fourteen single-reagent heating cases recorded in simlab. */
export const heatingDefinitions: readonly HeatingDefinition[] = [
  {
    chemicalId: "mg",
    type: "combustion",
    equation: "2Mg + O₂ → 2MgO",
    products: ["mgo"],
    heatChange: "exothermic",
    effects: [
      {"type":"flame","intensity":"high","duration":4000},
      {"type":"sparks","intensity":"high","duration":3000},
      {"type":"flash","intensity":"high","duration":1500},
    ],
  },
  {
    chemicalId: "agno3",
    type: "redox",
    equation: "2AgNO₃ →(t°) 2Ag↓ + 2NO₂↑ + O₂↑",
    products: ["ag","no2","o2"],
    heatChange: "endothermic",
    effects: [
      {"type":"bubbles","intensity":"high","duration":4000},
      {"type":"plume","intensity":"high","duration":4000},
      {"type":"sparks","intensity":"medium","duration":2500},
    ],
  },
  {
    chemicalId: "kmno4",
    type: "gas_evolution",
    equation: "2KMnO₄ →(t°) K₂MnO₄ + MnO₂ + O₂↑",
    products: ["k2mno4","mno2","o2"],
    heatChange: "endothermic",
    effects: [
      {"type":"bubbles","intensity":"high","duration":5000,"particleCount":35},
      {"type":"sparks","intensity":"medium","duration":2500},
    ],
  },
  {
    chemicalId: "caco3",
    type: "gas_evolution",
    equation: "CaCO₃ →(t°) CaO + CO₂↑",
    products: ["cao","co2"],
    heatChange: "endothermic",
    effects: [
      {"type":"bubbles","intensity":"low","duration":6000},
      {"type":"flash","intensity":"low","duration":2000},
    ],
  },
  {
    chemicalId: "cuoh2",
    type: "precipitation",
    equation: "Cu(OH)₂ →(t°) CuO + H₂O",
    products: ["cuo"],
    heatChange: "endothermic",
    effects: [
      {"type":"mix","intensity":"high","duration":3500,"targetColor":"#222222"},
      {"type":"plume","intensity":"low","duration":2500},
    ],
  },
  {
    chemicalId: "feoh3",
    type: "precipitation",
    equation: "2Fe(OH)₃ →(t°) Fe₂O₃ + 3H₂O",
    products: ["fe2o3"],
    heatChange: "endothermic",
    effects: [
      {"type":"mix","intensity":"high","duration":3500,"targetColor":"#8b2500"},
    ],
  },
  {
    chemicalId: "nh4cl",
    type: "gas_evolution",
    equation: "NH₄Cl ⇄(t°) NH₃↑ + HCl↑",
    products: ["nh3","hcl"],
    heatChange: "endothermic",
    effects: [
      {"type":"plume","intensity":"high","duration":4500},
    ],
  },
  {
    chemicalId: "h2o2",
    type: "gas_evolution",
    equation: "2H₂O₂ →(t°) 2H₂O + O₂↑",
    products: ["o2"],
    heatChange: "exothermic",
    effects: [
      {"type":"bubbles","intensity":"medium","duration":4000,"particleCount":20},
    ],
  },
  {
    chemicalId: "baco3",
    type: "gas_evolution",
    equation: "BaCO₃ →(t°) BaO + CO₂↑",
    products: ["bao","co2"],
    heatChange: "endothermic",
    effects: [
      {"type":"bubbles","intensity":"low","duration":5000},
    ],
  },
  {
    chemicalId: "etanol",
    type: "combustion",
    equation: "C₂H₅OH + 3O₂ → 2CO₂ + 3H₂O",
    products: ["co2"],
    heatChange: "exothermic",
    effects: [
      {"type":"flame","intensity":"high","duration":5000},
      {"type":"plume","intensity":"low","duration":3000},
    ],
  },
  {
    chemicalId: "cuo",
    type: "redox",
    equation: "4CuO →(>1000°C) 2Cu₂O + O₂↑",
    products: ["cu2o","o2"],
    heatChange: "endothermic",
    effects: [
      {"type":"mix","intensity":"high","duration":3500,"targetColor":"#c0392b"},
      {"type":"bubbles","intensity":"low","duration":2500},
    ],
  },
  {
    chemicalId: "s",
    type: "combustion",
    equation: "S + O₂ →(t°) SO₂↑",
    products: ["so2"],
    heatChange: "exothermic",
    effects: [
      {"type":"flame","intensity":"medium","duration":3500,"targetColor":"#38bdf8"},
      {"type":"plume","intensity":"medium","duration":3500},
      {"type":"bubbles","intensity":"low","duration":2500},
    ],
  },
  {
    chemicalId: "p",
    type: "combustion",
    equation: "4P + 5O₂ →(t°) 2P₂O₅",
    products: ["p2o5"],
    heatChange: "exothermic",
    effects: [
      {"type":"flash","intensity":"high","duration":3500},
      {"type":"flame","intensity":"high","duration":4000,"targetColor":"#fef08a"},
      {"type":"plume","intensity":"high","duration":5000},
      {"type":"sparks","intensity":"high","duration":3000},
    ],
  },
  {
    chemicalId: "c",
    type: "combustion",
    equation: "C + O₂ →(t°) CO₂↑",
    products: ["co2"],
    heatChange: "exothermic",
    effects: [
      {"type":"flame","intensity":"medium","duration":3500,"targetColor":"#ef4444"},
      {"type":"sparks","intensity":"high","duration":3000},
    ],
  },
];
