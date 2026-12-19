import {
  experiments,
  getExperimentById,
  getReaction,
  getHeatingReaction,
  getChemicalById,
} from "@/lib/chemistry";

export type QuizChoice = { label: string; value: string };
export type ChemistryQuestion = {
  id: string;
  experimentId: string;
  kind: "products" | "balance" | "ratio" | "evidence";
  topic: string;
  prompt: string;
  reactants: string;
  skeleton: string;
  condition: string;
  options: readonly [QuizChoice, QuizChoice, QuizChoice, QuizChoice];
  correctAnswer: number;
  explanation: string;
  equation: string;
  equationHtml: string;
};

type Experiment = (typeof experiments)[number];
type Result = NonNullable<ReturnType<typeof getReaction>>;
type Term = { original: string; formula: string; coefficient: number };
type Equation = {
  left: Term[];
  right: Term[];
  arrow: string;
  skeleton: string;
};

const modes = [
  "room",
  "heated",
  "concentrated",
  "concentrated-heated",
  "ignited",
] as const;
// Catalog lookups supply distractor formulas, never a second authored equation.
const distractorIds = ["water", "nacl", "naoh", "o2", "co2", "h2"];

function recorded(result: Result | null | undefined): result is Result {
  return (
    !!result &&
    result.unverified !== true &&
    result.pendingConditions !== true &&
    result.status === "recorded" &&
    !/\.\.\.|…/.test(result.equation)
  );
}

function molecularFormula(formula: string): boolean {
  const plain = formula.replace(/[₀-₉]/g, (digit) =>
    String("₀₁₂₃₄₅₆₇₈₉".indexOf(digit)),
  );
  const tokens = plain.match(/[A-Z][a-z]?|\d+|[()]/g);
  if (!tokens || tokens.join("") !== plain || !/^[A-Z(]/.test(plain))
    return false;
  let depth = 0;
  for (const token of tokens) {
    if (token === "(") depth++;
    if (token === ")" && --depth < 0) return false;
  }
  return depth === 0;
}

function term(original: string): Term | null {
  const match = original.trim().match(/^(\d+)?(.+)$/);
  if (!match) return null;
  const formula = match[2]
    .replace(/(?:\((?:concentrated|dilute|aq|s|l|g)\)|[↑↓])/g, "")
    .trim();
  const coefficient = Number(match[1] ?? 1);
  return molecularFormula(formula) &&
    Number.isSafeInteger(coefficient) &&
    coefficient > 0
    ? { original, formula, coefficient }
    : null;
}

function withoutCoefficient(original: string): string {
  return original.replace(/^(\s*)\d+/, "$1");
}

function parseEquation(equation: string): Equation | null {
  const sides = equation.match(/^([^→]+)(→(?:\([^)]*\))?)([^→]+)$/);
  if (!sides) return null;
  const left = sides[1].split("+").map(term);
  const right = sides[3].split("+").map(term);
  if (left.some((value) => !value) || right.some((value) => !value))
    return null;
  return {
    left: left as Term[],
    right: right as Term[],
    arrow: sides[2],
    skeleton:
      sides[1].split("+").map(withoutCoefficient).join("+") +
      sides[2] +
      sides[3].split("+").map(withoutCoefficient).join("+"),
  };
}

function productKey(terms: Term[]): string {
  return terms
    .map((value) => value.formula)
    .sort()
    .join(" + ");
}

function hash(value: string): number {
  let result = 2166136261;
  for (let index = 0; index < value.length; index++)
    result = Math.imul(result ^ value.charCodeAt(index), 16777619);
  return result >>> 0;
}

function sourceKey(experiment: Experiment, result: Result): string {
  const context = Object.entries(experiment.context ?? {}).sort(([a], [b]) =>
    a < b ? -1 : a > b ? 1 : 0,
  );
  return JSON.stringify([
    experiment.id,
    experiment.mode,
    context,
    result.equation,
    result.equationHtml,
  ]);
}

function makeQuestion(
  experiment: Experiment,
  result: Result,
  parsed: Equation,
  kind: ChemistryQuestion["kind"],
  correctLabel: string,
  wrongLabels: string[],
): ChemistryQuestion | null {
  const uniqueWrong = Array.from(new Set(wrongLabels))
    .filter((label) => label !== correctLabel)
    .slice(0, 3);
  if (uniqueWrong.length !== 3) return null;
  const key = `${sourceKey(experiment, result)}:${kind}`;
  const correctAnswer = hash(key) % 4;
  const choices: QuizChoice[] = uniqueWrong.map((label) => ({
    label,
    value: `${kind}:${label}`,
  }));
  choices.splice(correctAnswer, 0, {
    label: correctLabel,
    value: result.equation,
  });
  const options = choices as unknown as ChemistryQuestion["options"];
  const context = experiment.context;
  const condition = [
    experiment.mode,
    context?.acidified ? "acidified" : "",
    context?.alkaline ? "alkaline" : "",
    context?.heated ? "heated" : "",
    context?.concentrated ? "concentrated" : "",
    context?.ignited ? "ignited" : "",
    ...(context?.catalysts ?? []).map(
      (id) => `catalyst: ${getChemicalById(id)?.formula ?? id}`,
    ),
  ]
    .filter(Boolean)
    .join(" · ");
  return {
    id: `api:${experiment.id}:${kind}:${hash(key + JSON.stringify(options)).toString(16)}`,
    experimentId: experiment.id,
    kind,
    topic: kind === "products" ? "Reaction products" : "Balancing equations",
    prompt:
      kind === "products"
        ? "Choose the correct products."
        : "Choose the smallest integer coefficients, in order.",
    reactants: parsed.left
      .map((value) => value.original)
      .join("+")
      .trim(),
    skeleton: parsed.skeleton,
    condition,
    options,
    correctAnswer,
    explanation:
      kind === "products"
        ? "These products come from the recorded chemistry result."
        : "These coefficients reproduce the recorded equation, with the same number of atoms on both sides.",
    equation: result.equation,
    equationHtml: result.equationHtml,
  };
}

function forbiddenProducts(
  experiment: Experiment,
  result: Result,
): Set<string> {
  const forbidden = new Set<string>();
  const add = (candidate: Result | null) => {
    if (!recorded(candidate)) return;
    const parsed = parseEquation(candidate.equation);
    if (parsed) forbidden.add(productKey(parsed.right));
  };
  add(result);
  // A different recorded condition for this pair must never become a distractor.
  for (const mode of modes) {
    add(
      experiment.heating
        ? getHeatingReaction(experiment.chemicalIds[0], mode)
        : getReaction(
            experiment.chemicalIds[0],
            experiment.chemicalIds[1],
            mode,
          ),
    );
  }
  return forbidden;
}

/** Expands a coefficient choice while preserving the API's exact notation and conditions. */
export function expandBalanceChoice(
  question: ChemistryQuestion,
  choice: number,
): string | null {
  if (question.kind !== "balance" || !question.options[choice]) return null;
  const parsed = parseEquation(question.equation);
  const values = question.options[choice].label.split(",").map(Number);
  if (
    !parsed ||
    values.length !== parsed.left.length + parsed.right.length ||
    !values.every((value) => Number.isSafeInteger(value) && value > 0)
  )
    return null;
  let index = 0;
  const expand = (terms: Term[]) =>
    terms
      .map(({ original }) =>
        original.replace(
          /^(\s*)(\d*)/,
          (_match, spaces: string, coefficient: string) => {
            const value = values[index++];
            return (
              spaces + (value === 1 && coefficient !== "1" ? "" : String(value))
            );
          },
        ),
      )
      .join("+");
  return expand(parsed.left) + parsed.arrow + expand(parsed.right);
}

export function buildChemistryQuestions(): ChemistryQuestion[] {
  const questions: ChemistryQuestion[] = [];
  for (const experiment of experiments) {
    if (!getExperimentById(experiment.id)) continue;
    const result = experiment.heating
      ? getHeatingReaction(experiment.chemicalIds[0], experiment.mode)
      : getReaction(
          experiment.chemicalIds[0],
          experiment.chemicalIds[1],
          experiment.context ?? experiment.mode,
        );
    if (!recorded(result)) continue;
    const parsed = parseEquation(result.equation);
    // Descriptive indicator relations have no molecular products or integer balance.
    if (!parsed) continue;
    const forbidden = forbiddenProducts(experiment, result);
    const candidates = [
      ...result.products,
      ...experiment.chemicalIds,
      ...distractorIds,
    ]
      .map((id) => getChemicalById(id)?.formula)
      .filter(
        (formula): formula is string =>
          !!formula && molecularFormula(formula) && !forbidden.has(formula),
      );
    const products = makeQuestion(
      experiment,
      result,
      parsed,
      "products",
      parsed.right
        .map((value) => value.original)
        .join("+")
        .trim(),
      candidates,
    );
    if (products) questions.push(products);
    const coefficients = [...parsed.left, ...parsed.right].map(
      (value) => value.coefficient,
    );
    const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
    if (coefficients.reduce(gcd) !== 1) continue;
    const wrongCoefficients = [0, 1, 2].map((offset) =>
      coefficients
        .map(
          (value, index) =>
            value +
            (index === offset % coefficients.length
              ? 1 + Math.floor(offset / coefficients.length)
              : 0),
        )
        .join(", "),
    );
    const balance = makeQuestion(
      experiment,
      result,
      parsed,
      "balance",
      coefficients.join(", "),
      wrongCoefficients,
    );
    if (
      balance &&
      expandBalanceChoice(balance, balance.correctAnswer) === result.equation
    )
      questions.push(balance);
    // Use exact coefficient ratios and vary the amount; never invent a second equation.
    const reagent = parsed.left[0];
    const product = parsed.right[0];
    for (const factor of [0.25, 0.5, 1.5, 2.5, 4]) {
      const amount = reagent.coefficient * factor;
      const expected = product.coefficient * factor;
      const label = (value: number) => `${Number(value.toFixed(4))} mol`;
      const wrong = [
        expected + factor,
        expected + 2 * factor,
        expected * 2,
        Math.max(factor / 2, expected - factor),
        expected + 3 * factor,
      ].map(label);
      const ratio = makeQuestion(
        experiment,
        result,
        parsed,
        "ratio",
        label(expected),
        wrong,
      );
      if (ratio)
        questions.push({
          ...ratio,
          topic: "Amounts and mole ratios",
          prompt: `Assume complete conversion and all other reactants in excess. If ${amount} mol of ${reagent.formula} reacts, how many moles of ${product.formula} are formed?`,
          skeleton: result.equation,
          explanation: `The recorded equation gives ${product.coefficient} mol of ${product.formula} for ${reagent.coefficient} mol of ${reagent.formula}. Scale both amounts by ${factor}: ${amount} mol gives ${expected} mol.`,
        });
    }
    const solid = result.effects.some(
      (effect) => effect.type === "precipitate",
    );
    const gas =
      result.effects.some((effect) => effect.type === "bubbles") ||
      result.observations.some((value) => /gas is produced/i.test(value));
    const evidence = solid
      ? {
          correct: "Dissolved particles can combine to form a new solid phase.",
          wrong: [
            "Dissolved particles must remain dissolved after mixing.",
            "A solid appears because one element turns into another element.",
            "A colour change alone proves a gas must have formed.",
          ],
          explanation:
            "The recorded result includes a solid product or deposit. A new solid phase can form from species that were dissolved; an element does not change its identity.",
        }
      : gas
        ? {
            correct:
              "The recorded gas product accounts for bubbles leaving the mixture.",
            wrong: [
              "Bubbles always prove the mixture reached its boiling point.",
              "A gas product means every atom has disappeared from the vessel.",
              "Gas formation proves all metals react with every acid in the same way.",
            ],
            explanation:
              "The recorded result identifies a gaseous product. Bubbles alone do not establish boiling, the loss of atoms, or a universal rule about other metals and conditions.",
          }
        : null;
    if (evidence) {
      const question = makeQuestion(
        experiment,
        result,
        parsed,
        "evidence",
        evidence.correct,
        evidence.wrong,
      );
      if (question)
        questions.push({
          ...question,
          topic: "Evidence and reasoning",
          prompt:
            "Which explanation is consistent with this recorded reaction under the stated conditions?",
          skeleton:
            parsed.left.map((value) => value.formula).join(" + ") + " → ?",
          explanation: evidence.explanation,
        });
    }
  }
  return questions.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
}
