import {
  buildChemistryQuestions,
  type ChemistryQuestion,
} from "./dailyQuestionBank";
import { shuffled, variationHash } from "./questionVariation";
export type { ChemistryQuestion, QuizChoice } from "./dailyQuestionBank";

export const DAILY_QUESTION_COUNT = 5;
export const STUDY_TIME_ZONE = "Asia/Ho_Chi_Minh";
export const DAILY_STORAGE_PREFIX = "simlab:daily-questions:v1:";
export const LEGACY_DAILY_STORAGE_KEY = "chemistry-lab:daily-questions:v1";

export const dailyProgressKey = (person: string) =>
  `${DAILY_STORAGE_PREFIX}${encodeURIComponent(person)}`;

export interface DailyQuestionStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

// IDs only: recognize earned days from earlier quiz releases without retaining authored equations.
const LEGACY_GENERAL_QUESTION_IDS = [
  "atom-proton",
  "atomic-number",
  "neutral-oxygen",
  "isotopes",
  "mass-number",
  "water-formula",
  "salt-formula",
  "carbon-dioxide",
  "calcium-carbonate",
  "sulfuric-acid",
  "acid-ph",
  "litmus-base",
  "neutralization",
  "neutral-water",
  "identify-base",
  "balance-water",
  "zinc-acid",
  "carbonate-acid",
  "copper-precipitate",
  "silver-chloride",
  "molar-water",
  "moles-nacl",
  "molarity",
  "mass-conservation",
  "mass-percent",
  "periodic-group",
  "noble-gas",
  "iron-symbol",
  "halogen",
  "period-electrons",
  "ionic-bond",
  "covalent-hydrogen",
  "salt-dissolving",
  "electrolyte",
  "oxidation-number",
  "co2-limewater",
  "oxygen-combustion",
  "rusting",
  "copper-sulfate-color",
  "physical-change",
] as const;
const LEGACY_EQUATION_QUESTION_IDS = [
  "eq-products-water",
  "eq-products-magnesium-oxide",
  "eq-products-carbon-dioxide",
  "eq-products-sulfur-dioxide",
  "eq-products-copper-oxide",
  "eq-products-sodium-chloride",
  "eq-products-iron-sulfide",
  "eq-products-slaked-lime",
  "eq-products-sodium-hydroxide",
  "eq-products-limewater",
  "eq-products-neutralization",
  "eq-products-sulfate-salt",
  "eq-products-calcium-chloride",
  "eq-products-zinc-acid",
  "eq-products-magnesium-acid",
  "eq-products-iron-acid",
  "eq-products-limestone-acid",
  "eq-products-sodium-carbonate-acid",
  "eq-products-iron-copper-sulfate",
  "eq-products-copper-hydroxide",
  "eq-balance-water",
  "eq-balance-magnesium-oxide",
  "eq-balance-aluminium-oxide",
  "eq-balance-sodium-chloride",
  "eq-balance-iron-oxide",
  "eq-balance-neutralization",
  "eq-balance-sulfate-salt",
  "eq-balance-calcium-chloride",
  "eq-balance-zinc-acid",
  "eq-balance-aluminium-acid",
  "eq-balance-iron-copper-sulfate",
  "eq-balance-copper-hydroxide",
  "eq-balance-silver-chloride",
  "eq-balance-limestone-decomposition",
  "eq-balance-potassium-chlorate",
  "eq-balance-hydrogen-peroxide",
  "eq-balance-methane",
  "eq-balance-ethylene",
  "eq-balance-limestone-acid",
  "eq-balance-iron-hydroxide",
] as const;

export const CHEMISTRY_QUESTIONS = buildChemistryQuestions();

export type DayAnswers = Record<string, number>;
export type DailyProgress = {
  version: 1;
  seed?: string;
  forms?: Record<string, string[]>;
  days: Record<string, DayAnswers>;
  completedDays?: string[];
};

const DAY_MS = 86_400_000;
const dateFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: STUDY_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

export function getStudyDate(now = new Date()): string {
  const parts = dateFormatter.formatToParts(now);
  return ["year", "month", "day"]
    .map((type) => parts.find((part) => part.type === type)!.value)
    .join("-");
}

function isDateKey(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return (
    Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value
  );
}

export function shiftDate(date: string, days: number): string {
  return new Date(Date.parse(`${date}T00:00:00Z`) + days * DAY_MS)
    .toISOString()
    .slice(0, 10);
}

function previousDailySelection<T>(items: readonly T[], date: string): T[] {
  if (!isDateKey(date)) throw new Error("Invalid study date");
  if (items.length < DAILY_QUESTION_COUNT) return [];
  const day = Math.floor(Date.parse(`${date}T00:00:00Z`) / DAY_MS);
  // A deterministic rotation gives five unique questions and survives reloads.
  const count = items.length;
  const offset = (((day * DAILY_QUESTION_COUNT) % count) + count) % count;
  return Array.from(
    { length: DAILY_QUESTION_COUNT },
    (_, index) => items[(offset + index) % count],
  );
}

function legacySelection(items: readonly string[], date: string): string[] {
  const day = Math.floor(Date.parse(`${date}T00:00:00Z`) / DAY_MS);
  const offset =
    (((day * DAILY_QUESTION_COUNT) % items.length) + items.length) %
    items.length;
  return Array.from(
    { length: DAILY_QUESTION_COUNT },
    (_, index) => items[((offset + index) * 17) % items.length],
  );
}

export function getDailyQuestions(
  date: string,
  progress: Pick<DailyProgress, "seed" | "forms"> = {},
): ChemistryQuestion[] {
  return selectDailyQuestions(date, progress);
}

const byId = new Map(
  CHEMISTRY_QUESTIONS.map((question) => [question.id, question]),
);
function withOrder(
  question: ChemistryQuestion,
  order: number[],
): ChemistryQuestion {
  return {
    ...question,
    id: question.id + "@" + order.join(""),
    options: order.map(
      (index) => question.options[index],
    ) as unknown as ChemistryQuestion["options"],
    correctAnswer: order.indexOf(question.correctAnswer),
  };
}
function resolveQuestion(id: string): ChemistryQuestion | undefined {
  const exact = byId.get(id);
  if (exact) return exact;
  const split = id.lastIndexOf("@");
  if (split < 0) return;
  const base = byId.get(id.slice(0, split));
  const digits = id.slice(split + 1);
  if (!base || !/^[0-3]{4}$/.test(digits) || new Set(digits).size !== 4) return;
  return withOrder(base, digits.split("").map(Number));
}
export function selectDailyQuestions(
  date: string,
  progress: Pick<DailyProgress, "seed" | "forms"> = {},
): ChemistryQuestion[] {
  if (!isDateKey(date)) throw new Error("Invalid study date");
  const stored = progress.forms?.[date];
  if (stored) {
    const resolved = stored.map(resolveQuestion);
    return resolved.length === DAILY_QUESTION_COUNT && resolved.every(Boolean)
      ? (resolved as ChemistryQuestion[])
      : [];
  }
  const groups = new Map<string, ChemistryQuestion[]>();
  for (const question of CHEMISTRY_QUESTIONS) {
    const list = groups.get(question.experimentId) || [];
    list.push(question);
    groups.set(question.experimentId, list);
  }
  const seed = progress.seed || "shared";
  const deck = shuffled([...groups.keys()].sort(), `daily-v2:${seed}`);
  if (deck.length < DAILY_QUESTION_COUNT) return [];
  const day = Math.floor(Date.parse(date + "T00:00:00Z") / DAY_MS);
  const offset =
    (((day * DAILY_QUESTION_COUNT) % deck.length) + deck.length) % deck.length;
  const kinds = shuffled(
    ["ratio", "evidence", "balance", "ratio", "products"],
    `${seed}:${date}:skills`,
  );
  return Array.from({ length: DAILY_QUESTION_COUNT }, (_, index) => {
    const options = groups.get(deck[(offset + index) % deck.length])!;
    const matching = options.filter(
      (question) => question.kind === kinds[index],
    );
    const candidates = matching.length ? matching : options;
    const question =
      candidates[
        variationHash(`${seed}:${date}:${index}:item`) % candidates.length
      ];
    return withOrder(
      question,
      shuffled([0, 1, 2, 3], `${seed}:${date}:${question.id}:options`),
    );
  });
}

export function emptyProgress(): DailyProgress {
  return { version: 1, days: {} };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function parseProgress(serialized: string | null): DailyProgress {
  const progress = emptyProgress();
  if (!serialized) return progress;
  let parsed: unknown;
  try {
    parsed = JSON.parse(serialized);
  } catch {
    return progress;
  }
  if (!isRecord(parsed) || parsed.version !== 1 || !isRecord(parsed.days))
    return progress;
  if (
    typeof parsed.seed === "string" &&
    /^[A-Za-z0-9_-]{8,96}$/.test(parsed.seed)
  )
    progress.seed = parsed.seed;
  const forms: Record<string, string[]> = {};
  if (isRecord(parsed.forms))
    for (const [date, ids] of Object.entries(parsed.forms)) {
      if (
        isDateKey(date) &&
        Array.isArray(ids) &&
        ids.length === DAILY_QUESTION_COUNT &&
        new Set(ids).size === DAILY_QUESTION_COUNT &&
        ids.every((id) => typeof id === "string" && !!resolveQuestion(id))
      )
        forms[date] = ids as string[];
    }
  if (Object.keys(forms).length) progress.forms = forms;
  const completedDays = new Set<string>(
    Array.isArray(parsed.completedDays)
      ? parsed.completedDays.filter(
          (date): date is string => typeof date === "string" && isDateKey(date),
        )
      : [],
  );
  for (const [date, values] of Object.entries(parsed.days)) {
    if (!isDateKey(date) || !isRecord(values)) continue;
    const previous = previousDailySelection(
      CHEMISTRY_QUESTIONS.filter(
        (question) =>
          question.kind === "products" || question.kind === "balance",
      ),
      date,
    );
    if (
      !progress.forms?.[date] &&
      previous.length === DAILY_QUESTION_COUNT &&
      previous.some((question) => typeof values[question.id] === "number")
    ) {
      progress.forms = {
        ...progress.forms,
        [date]: previous.map((question) => question.id),
      };
    }
    // A new bank must not erase streaks earned with the earlier general questions.
    // Only a full set of five valid old answers can migrate a completed day.
    const legacyCompleted = [
      LEGACY_GENERAL_QUESTION_IDS,
      LEGACY_EQUATION_QUESTION_IDS,
    ].some((ids) =>
      legacySelection(ids, date).every((id) => {
        const choice = values[id];
        return (
          typeof choice === "number" &&
          Number.isInteger(choice) &&
          choice >= 0 &&
          choice < 4
        );
      }),
    );
    if (legacyCompleted) completedDays.add(date);
    const answers: DayAnswers = {};
    for (const question of getDailyQuestions(date, progress)) {
      const choice = values[question.id];
      if (
        typeof choice === "number" &&
        Number.isInteger(choice) &&
        choice >= 0 &&
        choice < question.options.length
      ) {
        answers[question.id] = choice;
      }
    }
    progress.days[date] = answers;
  }
  if (completedDays.size)
    progress.completedDays = Array.from(completedDays).sort();
  return progress;
}

export function readDailyProgress(
  storage: DailyQuestionStorage,
  person: string,
): DailyProgress {
  const saved = storage.getItem(dailyProgressKey(person));
  // The earlier bench prototype had no accounts. Its history belongs to guests.
  const legacy =
    saved === null && person === "guest"
      ? storage.getItem(LEGACY_DAILY_STORAGE_KEY)
      : null;
  return parseProgress(saved ?? legacy);
}

export function saveDailyProgress(
  storage: DailyQuestionStorage,
  person: string,
  progress: DailyProgress,
): void {
  storage.setItem(dailyProgressKey(person), JSON.stringify(progress));
}

export function mergeProgress(...records: DailyProgress[]): DailyProgress {
  const merged = emptyProgress();
  const seed = records.find((record) => record.seed)?.seed;
  if (seed) merged.seed = seed;
  const forms: Record<string, string[]> = {};
  const completedDays = new Set<string>();
  for (const record of records) {
    for (const [date, ids] of Object.entries(record.forms || {}))
      if (!forms[date]) forms[date] = ids;
    record.completedDays?.forEach((date) => completedDays.add(date));
    for (const [date, answers] of Object.entries(record.days)) {
      merged.days[date] = { ...merged.days[date], ...answers };
    }
  }
  if (completedDays.size)
    merged.completedDays = Array.from(completedDays).sort();
  if (Object.keys(forms).length) merged.forms = forms;
  return merged;
}

export function getDaySummary(progress: DailyProgress, date: string) {
  const questions = getDailyQuestions(date, progress);
  const answers = progress.days[date] ?? {};
  const answered = questions.filter((question) => {
    const choice = answers[question.id];
    return (
      Number.isInteger(choice) &&
      choice >= 0 &&
      choice < question.options.length
    );
  }).length;
  const correct = questions.filter(
    (question) => answers[question.id] === question.correctAnswer,
  ).length;
  return { answered, correct, completed: answered === DAILY_QUESTION_COUNT };
}

export function recordAnswer(
  progress: DailyProgress,
  date: string,
  questionId: string,
  choice: number,
): DailyProgress {
  const questions = getDailyQuestions(date, progress);
  const question = questions.find((item) => item.id === questionId);
  if (
    !question ||
    !Number.isInteger(choice) ||
    choice < 0 ||
    choice >= question.options.length
  )
    return progress;
  if (progress.days[date]?.[questionId] !== undefined) return progress;
  const updated: DailyProgress = {
    ...progress,
    forms: {
      ...progress.forms,
      [date]: questions.map((question) => question.id),
    },
    days: {
      ...progress.days,
      [date]: { ...progress.days[date], [questionId]: choice },
    },
  };
  if (getDaySummary(updated, date).completed) {
    updated.completedDays = Array.from(
      new Set([...(progress.completedDays ?? []), date]),
    ).sort();
  }
  return updated;
}

export function getStreakSummary(progress: DailyProgress, today: string) {
  const completedDates = Array.from(
    new Set([
      ...(progress.completedDays ?? []),
      ...Object.keys(progress.days).filter(
        (date) => isDateKey(date) && getDaySummary(progress, date).completed,
      ),
    ]),
  )
    .filter((date) => isDateKey(date) && date <= today)
    .sort();
  const completed = new Set(completedDates);
  let cursor = completed.has(today) ? today : shiftDate(today, -1);
  let current = 0;
  while (completed.has(cursor)) {
    current += 1;
    cursor = shiftDate(cursor, -1);
  }
  let longest = 0;
  let run = 0;
  let previous: string | undefined;
  for (const date of completedDates) {
    run = previous && shiftDate(previous, 1) === date ? run + 1 : 1;
    longest = Math.max(longest, run);
    previous = date;
  }
  return { current, longest, completedDates };
}
