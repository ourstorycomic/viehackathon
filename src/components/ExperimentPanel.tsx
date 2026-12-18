"use client";

export type ExperimentBadge = "gas" | "precipitate" | "flame" | "color" | "heat";

export type BenchExperiment = {
  id: string;
  name: string;
  description: string;
  chemicalIds: string[];
  stepLabels: string[];
  expected: string;
  badge: ExperimentBadge;
  subject: "chemistry";
};

/** Chemistry setups the bench can load. Physics and biology stay out of this list. */
export const chemistryExperiments: BenchExperiment[] = [
  {
    id: "hcl-zn",
    name: "Zinc and hydrochloric acid",
    description: "Add zinc to hydrochloric acid and watch the vessel.",
    chemicalIds: ["hcl", "zn"],
    stepLabels: ["HCl", "Zn"],
    expected: "The acid meets the metal. The checked equation appears only when the chemistry catalog has this pair.",
    badge: "gas",
    subject: "chemistry",
  },
  {
    id: "hcl-mg",
    name: "Magnesium and hydrochloric acid",
    description: "Add magnesium to hydrochloric acid.",
    chemicalIds: ["hcl", "mg"],
    stepLabels: ["HCl", "Mg"],
    expected: "Both chemicals sit in the vessel. This list does not invent the equation.",
    badge: "gas",
    subject: "chemistry",
  },
  {
    id: "caco3-hcl",
    name: "Calcium carbonate and hydrochloric acid",
    description: "Add calcium carbonate to hydrochloric acid.",
    chemicalIds: ["caco3", "hcl"],
    stepLabels: ["CaCO₃", "HCl"],
    expected: "The shelf loads both formulas. The equation panel waits for a checked pair.",
    badge: "gas",
    subject: "chemistry",
  },
  {
    id: "cuso4-naoh",
    name: "Copper(II) sulfate and sodium hydroxide",
    description: "Mix copper(II) sulfate with sodium hydroxide.",
    chemicalIds: ["cuso4", "naoh"],
    stepLabels: ["CuSO₄", "NaOH"],
    expected: "The blue salt and the base are placed in order.",
    badge: "precipitate",
    subject: "chemistry",
  },
  {
    id: "agno3-nacl",
    name: "Silver nitrate and sodium chloride",
    description: "Add silver nitrate to sodium chloride.",
    chemicalIds: ["agno3", "nacl"],
    stepLabels: ["AgNO₃", "NaCl"],
    expected: "Both salts are loaded. No product is written here.",
    badge: "precipitate",
    subject: "chemistry",
  },
  {
    id: "fe-cuso4",
    name: "Iron and copper(II) sulfate",
    description: "Place iron with copper(II) sulfate.",
    chemicalIds: ["fe", "cuso4"],
    stepLabels: ["Fe", "CuSO₄"],
    expected: "The metal and the blue salt share the vessel.",
    badge: "color",
    subject: "chemistry",
  },
  {
    id: "nh3-hcl",
    name: "Ammonia and hydrochloric acid",
    description: "Bring ammonia solution together with hydrochloric acid.",
    chemicalIds: ["nh3", "hcl"],
    stepLabels: ["NH₃", "HCl"],
    expected: "Both solutions are selected. The safety gate still runs first.",
    badge: "gas",
    subject: "chemistry",
  },
  {
    id: "al-naoh",
    name: "Aluminium and sodium hydroxide",
    description: "Add aluminium to sodium hydroxide.",
    chemicalIds: ["al", "naoh"],
    stepLabels: ["Al", "NaOH"],
    expected: "The metal and the base are placed. The equation stays unchecked until the catalog says otherwise.",
    badge: "gas",
    subject: "chemistry",
  },
];

const BADGE_LABEL: Record<ExperimentBadge, string> = {
  gas: "Gas",
  precipitate: "Precipitate",
  flame: "Flame",
  color: "Color",
  heat: "Heat",
};

export default function ExperimentPanel({
  open,
  onClose,
  onRun,
}: {
  open: boolean;
  onClose: () => void;
  onRun: (experiment: BenchExperiment) => void;
}) {
  if (!open) return null;
  const experiments = chemistryExperiments.filter((experiment) => experiment.subject === "chemistry");

  return (
    <div className="experiment-panel" role="dialog" aria-modal="true" aria-label="Chemistry experiments">
      <button type="button" className="safety-backdrop" aria-label="Close experiments" onClick={onClose} />
      <aside>
        <header>
          <div>
            <p>Chemistry only</p>
            <h2>Experiments</h2>
          </div>
          <button type="button" onClick={onClose}>
            Close
          </button>
        </header>
        <ul>
          {experiments.map((experiment) => (
            <li key={experiment.id}>
              <div className="experiment-title">
                <h3>{experiment.name}</h3>
                <span>{BADGE_LABEL[experiment.badge]}</span>
              </div>
              <p>{experiment.description}</p>
              <p className="experiment-steps">{experiment.stepLabels.join(" + ")}</p>
              <p className="experiment-expected">{experiment.expected}</p>
              <button type="button" onClick={() => onRun(experiment)}>
                Load on the bench
              </button>
            </li>
          ))}
        </ul>
      </aside>
    </div>
  );
}
