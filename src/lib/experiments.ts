import { getChemicalById } from "./chemicals";
import { getHeatingReaction, getReaction } from "./reactions";
import type { ReactionConditions, ReactionMode, ReactionResult } from "./reactionTypes";

export type ExperimentBadge = "gas" | "precipitate" | "flame" | "color" | "heat";

export interface Experiment {
  id: string;
  name: string;
  description: string;
  subject: "chemistry";
  chemicalIds: string[];
  stepLabels: string[];
  expected: string;
  badge: ExperimentBadge;
  equations: string[];
  mode: ReactionMode;
  context?: ReactionConditions;
  heating: boolean;
  conditions: string[];
  status: ReactionResult["status"];
  note?: string;
}

interface ExperimentSetup {
  id: string;
  name: string;
  description: string;
  chemicalIds: [string] | [string, string];
  badge: ExperimentBadge;
  mode?: ReactionMode;
  context?: ReactionConditions;
  note?: string;
}

/** These setups retain the twenty-two chemistry lesson IDs from simlab. */
const setups: ExperimentSetup[] = [
  {
    id: "exp-mg-hcl", name: "Magnesium and hydrochloric acid",
    description: "Model hydrogen evolution from a metal and a dilute acid.",
    chemicalIds: ["hcl", "mg"], badge: "gas",
  },
  {
    id: "exp-hcl-zn", name: "Zinc and hydrochloric acid",
    description: "Observe zinc being consumed as hydrogen is produced.",
    chemicalIds: ["hcl", "zn"], badge: "gas",
  },
  {
    id: "exp-cuso4-naoh", name: "Copper(II) hydroxide precipitation",
    description: "Mix copper(II) sulfate and sodium hydroxide to form a blue solid.",
    chemicalIds: ["cuso4", "naoh"], badge: "precipitate",
  },
  {
    id: "exp-caco3-hcl", name: "Calcium carbonate and hydrochloric acid",
    description: "Observe carbon dioxide evolution from an acid-carbonate reaction.",
    chemicalIds: ["caco3", "hcl"], badge: "gas",
  },
  {
    id: "exp-agno3-nacl", name: "Silver chloride precipitation",
    description: "Mix silver nitrate and sodium chloride to form a white solid.",
    chemicalIds: ["agno3", "nacl"], badge: "precipitate",
  },
  {
    id: "exp-bacl2-na2so4", name: "Barium sulfate precipitation",
    description: "Mix barium chloride and sodium sulfate to form a white precipitate.",
    chemicalIds: ["bacl2", "na2so4"], badge: "precipitate",
  },
  {
    id: "exp-feso4-kmno4", name: "Acidified permanganate and iron(II)",
    description: "Model the oxidation of iron(II) in a sulfuric-acid medium.",
    chemicalIds: ["feso4", "kmno4"], badge: "color", context: { acidified: true },
    note: "Sulfuric acid is an additional reagent assumption, not a consequence of mixing these two salts.",
  },
  {
    id: "exp-fecl3-kscn", name: "Iron(III) and thiocyanate",
    description: "Inspect the source complex-formation entry and its incomplete equation.",
    chemicalIds: ["fecl3", "kscn"], badge: "color",
    note: "The source reaction equation is incomplete; this lesson is explicitly unverified.",
  },
  {
    id: "exp-pbno32-ki", name: "Lead(II) iodide precipitation",
    description: "Model the yellow precipitate formed from lead(II) nitrate and potassium iodide.",
    chemicalIds: ["pbno32", "ki"], badge: "precipitate",
  },
  {
    id: "exp-h2o2-mno2", name: "Catalytic decomposition of hydrogen peroxide",
    description: "Observe oxygen evolution with manganese(IV) oxide as a catalyst.",
    chemicalIds: ["h2o2", "mno2"], badge: "gas",
  },
  {
    id: "exp-etanol-heat", name: "Ethanol combustion in air",
    description: "Model ethanol combustion with oxygen supplied by the surrounding air.",
    chemicalIds: ["etanol"], badge: "flame", mode: "ignited",
  },
  {
    id: "exp-mg-burn", name: "Magnesium combustion in air",
    description: "Distinguish bright magnesium combustion and white MgO aerosol from a pressure pulse.",
    chemicalIds: ["mg"], badge: "flame", mode: "ignited",
  },
  {
    id: "exp-quytim-naoh", name: "Litmus in sodium hydroxide",
    description: "Observe the indicator color in a basic solution.",
    chemicalIds: ["quytim", "naoh"], badge: "color",
    note: "The displayed relation describes an indicator response, not a balanced molecular equation.",
  },
  {
    id: "exp-nh3-hcl", name: "Aqueous ammonia and hydrochloric acid",
    description: "Model ammonium chloride formation in dilute solution without a white fume.",
    chemicalIds: ["nh3", "hcl"], badge: "heat",
  },
  {
    id: "exp-fe-cuso4", name: "Iron displaces copper",
    description: "Observe copper deposition and the solution color change.",
    chemicalIds: ["fe", "cuso4"], badge: "color",
  },
  {
    id: "exp-caco3-heat", name: "Thermal decomposition of calcium carbonate",
    description: "Model calcium oxide and carbon dioxide formation under sufficient heating.",
    chemicalIds: ["caco3"], badge: "gas", mode: "heated",
  },
  {
    id: "exp-iot-tinhbot", name: "Iodine and starch",
    description: "Observe the blue-violet starch indicator complex.",
    chemicalIds: ["i2", "tinh_bot"], badge: "color",
    note: "The displayed relation describes complex formation rather than a quantitative molecular equation.",
  },
  {
    id: "exp-cu-hno3", name: "Copper and concentrated nitric acid",
    description: "Model copper dissolution and brown nitrogen dioxide formation.",
    chemicalIds: ["cu", "hno3"], badge: "gas", mode: "concentrated",
  },
  {
    id: "exp-cu-h2so4", name: "Copper and hot concentrated sulfuric acid",
    description: "Observe the source reaction only when concentration and heating are supplied.",
    chemicalIds: ["cu", "h2so4"], badge: "gas", mode: "concentrated-heated",
  },
  {
    id: "exp-al-naoh", name: "Aluminium and sodium hydroxide",
    description: "Model aluminium consumption and hydrogen evolution in alkaline solution.",
    chemicalIds: ["al", "naoh"], badge: "gas",
  },
  {
    id: "exp-cuoh2-acid", name: "Copper(II) hydroxide and sulfuric acid",
    description: "Observe acid-base reaction of the solid hydroxide with dilute sulfuric acid.",
    chemicalIds: ["cuoh2", "h2so4"], badge: "color",
  },
  {
    id: "exp-al-cucl2", name: "Aluminium displaces copper",
    description: "Model copper deposition from copper(II) chloride solution.",
    chemicalIds: ["al", "cucl2"], badge: "precipitate",
  },
];

export const experiments: Experiment[] = setups.map((setup) => {
  const heating = setup.chemicalIds.length === 1;
  const mode = setup.mode ?? (heating ? "heated" : "room");
  const context = setup.context ? { ...setup.context } : undefined;
  const result = heating
    ? getHeatingReaction(setup.chemicalIds[0], context ?? mode)
    : getReaction(setup.chemicalIds[0], setup.chemicalIds[1], context ?? mode);
  if (!result) throw new Error(`Missing chemistry data for experiment ${setup.id}`);
  return {
    ...setup, subject: "chemistry", mode, context, heating,
    chemicalIds: [...setup.chemicalIds],
    stepLabels: setup.chemicalIds.map((id) => {
      const chemical = getChemicalById(id);
      if (!chemical) throw new Error(`Unknown experiment reagent: ${id}`);
      return chemical.formula;
    }),
    equations: [result.equation], conditions: [...result.conditions],
    expected: result.observations.join(" "), status: result.status,
  };
});

export function getExperimentById(id: string): Experiment | undefined {
  return experiments.find((experiment) => experiment.id === id);
}
