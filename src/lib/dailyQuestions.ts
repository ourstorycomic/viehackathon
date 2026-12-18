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

export type ChemistryQuestion = {
  id: string;
  kind: "products" | "balance";
  topic: string;
  prompt: string;
  options: readonly [string, string, string, string];
  correctAnswer: number;
  explanation: string;
  equation: string;
};

// Existing completed days can be recognized without retaining the old general quiz.
const LEGACY_GENERAL_QUESTION_IDS = [
  "atom-proton", "atomic-number", "neutral-oxygen", "isotopes", "mass-number",
  "water-formula", "salt-formula", "carbon-dioxide", "calcium-carbonate", "sulfuric-acid",
  "acid-ph", "litmus-base", "neutralization", "neutral-water", "identify-base",
  "balance-water", "zinc-acid", "carbonate-acid", "copper-precipitate", "silver-chloride",
  "molar-water", "moles-nacl", "molarity", "mass-conservation", "mass-percent",
  "periodic-group", "noble-gas", "iron-symbol", "halogen", "period-electrons",
  "ionic-bond", "covalent-hydrogen", "salt-dissolving", "electrolyte", "oxidation-number",
  "co2-limewater", "oxygen-combustion", "rusting", "copper-sulfate-color", "physical-change",
] as const;

function productQuestion(
  id: string, left: string, options: ChemistryQuestion["options"], correctAnswer: number, condition?: string,
): ChemistryQuestion {
  const equation = `${left} → ${options[correctAnswer]}`;
  return {
    id: `eq-products-${id}`, kind: "products", topic: "Hoàn thành phương trình",
    prompt: `Chọn sản phẩm đúng: ${left} → ?${condition ? ` (${condition})` : ""}`,
    options, correctAnswer, equation,
    explanation: `Phương trình đúng: ${equation}.${condition ? ` Điều kiện: ${condition}.` : ""}`,
  };
}

function balanceQuestion(
  id: string, skeleton: string, options: ChemistryQuestion["options"], correctAnswer: number, condition?: string,
): ChemistryQuestion {
  const coefficients = options[correctAnswer].split(",").map(Number);
  let index = 0;
  const equation = skeleton.split("→").map((side) => side.split("+").map((term) => {
    const coefficient = coefficients[index++];
    return `${coefficient === 1 ? "" : coefficient}${term.trim()}`;
  }).join(" + ")).join(" → ");
  return {
    id: `eq-balance-${id}`, kind: "balance", topic: "Cân bằng phương trình",
    prompt: `Chọn hệ số nguyên tối giản theo thứ tự các chất: ${skeleton}${condition ? ` (${condition})` : ""}`,
    options, correctAnswer, equation,
    explanation: `Phương trình cân bằng: ${equation}. Hệ số lần lượt là ${options[correctAnswer]}.${condition ? ` Điều kiện: ${condition}.` : ""}`,
  };
}

// Keep IDs and option order stable: saved answers refer to these IDs and indexes.
// All questions are introductory, single-answer multiple-choice equation exercises.
export const CHEMISTRY_QUESTIONS: readonly ChemistryQuestion[] = [
  productQuestion("water", "2H₂ + O₂", ["2H₂O", "2H₂O₂", "H₂O", "H₂ + 2O₂"], 0, "đốt cháy"),
  productQuestion("magnesium-oxide", "2Mg + O₂", ["MgO₂", "2MgO", "Mg₂O", "2Mg + O₂"], 1, "đốt cháy"),
  productQuestion("carbon-dioxide", "C + O₂", ["CO", "C₂O", "CO₂", "CO₃"], 2, "đốt cháy trong oxygen dư"),
  productQuestion("sulfur-dioxide", "S + O₂", ["SO₃", "S₂O", "H₂S", "SO₂"], 3, "đốt cháy"),
  productQuestion("copper-oxide", "2Cu + O₂", ["2CuO", "CuO₂", "Cu₂O", "CuSO₄"], 0, "đun nóng"),
  productQuestion("sodium-chloride", "2Na + Cl₂", ["NaCl₂", "2NaCl", "Na₂Cl", "2NaOH"], 1),
  productQuestion("iron-sulfide", "Fe + S", ["FeSO₄", "FeS₂", "FeS", "Fe₂S₃"], 2, "đun nóng"),
  productQuestion("slaked-lime", "CaO + H₂O", ["CaH₂ + O₂", "CaCO₃", "CaO₂ + H₂", "Ca(OH)₂"], 3),
  productQuestion("sodium-hydroxide", "Na₂O + H₂O", ["2NaOH", "NaOH", "Na₂CO₃", "2NaH + O₂"], 0),
  productQuestion("limewater", "CO₂ + Ca(OH)₂", ["CaO + H₂O", "CaCO₃ + H₂O", "CaCl₂ + H₂", "CaCO₃ + H₂"], 1, "nước vôi trong dư"),
  productQuestion("neutralization", "HCl + NaOH", ["NaCl + H₂", "NaCl + O₂", "NaCl + H₂O", "Na₂O + H₂O"], 2),
  productQuestion("sulfate-salt", "H₂SO₄ + 2NaOH", ["Na₂SO₃ + 2H₂O", "Na₂SO₄ + H₂", "Na₂SO₄ + H₂O", "Na₂SO₄ + 2H₂O"], 3),
  productQuestion("calcium-chloride", "2HCl + Ca(OH)₂", ["CaCl₂ + 2H₂O", "CaCl₂ + H₂", "CaCl₂ + H₂O", "CaO + 2H₂O"], 0),
  productQuestion("zinc-acid", "Zn + 2HCl", ["ZnCl₂ + H₂O", "ZnCl₂ + H₂", "ZnCl + H₂", "ZnO + H₂"], 1, "dung dịch HCl loãng"),
  productQuestion("magnesium-acid", "Mg + 2HCl", ["MgO + H₂", "MgCl₂ + H₂O", "MgCl₂ + H₂", "MgCl + H₂"], 2, "dung dịch HCl loãng"),
  productQuestion("iron-acid", "Fe + 2HCl", ["FeCl₃ + H₂", "FeO + H₂", "FeCl₂ + H₂O", "FeCl₂ + H₂"], 3, "dung dịch HCl loãng"),
  productQuestion("limestone-acid", "CaCO₃ + 2HCl", ["CaCl₂ + CO₂ + H₂O", "CaCl₂ + H₂", "CaO + CO₂", "CaCl₂ + CO + H₂O"], 0),
  productQuestion("sodium-carbonate-acid", "Na₂CO₃ + 2HCl", ["2NaCl + H₂", "2NaCl + CO₂ + H₂O", "NaCl + CO₂ + H₂O", "2NaCl + CO + H₂O"], 1),
  productQuestion("iron-copper-sulfate", "Fe + CuSO₄", ["Fe₂(SO₄)₃ + Cu", "FeO + Cu", "FeSO₄ + Cu", "FeS + CuO"], 2),
  productQuestion("copper-hydroxide", "CuSO₄ + 2NaOH", ["CuO + Na₂SO₄", "Cu + Na₂SO₄", "Cu(OH)₂ + NaCl", "Cu(OH)₂ + Na₂SO₄"], 3),

  balanceQuestion("water", "H₂ + O₂ → H₂O", ["2, 1, 2", "1, 1, 1", "1, 2, 1", "2, 2, 1"], 0, "đốt cháy"),
  balanceQuestion("magnesium-oxide", "Mg + O₂ → MgO", ["1, 1, 1", "2, 1, 2", "1, 2, 2", "2, 2, 1"], 1, "đốt cháy"),
  balanceQuestion("aluminium-oxide", "Al + O₂ → Al₂O₃", ["2, 1, 1", "2, 3, 2", "4, 3, 2", "4, 2, 3"], 2, "đốt cháy"),
  balanceQuestion("sodium-chloride", "Na + Cl₂ → NaCl", ["1, 1, 1", "1, 2, 1", "2, 2, 1", "2, 1, 2"], 3),
  balanceQuestion("iron-oxide", "Fe + O₂ → Fe₃O₄", ["3, 2, 1", "1, 1, 1", "3, 1, 2", "2, 3, 1"], 0, "đốt cháy"),
  balanceQuestion("neutralization", "HCl + NaOH → NaCl + H₂O", ["2, 1, 1, 1", "1, 1, 1, 1", "1, 2, 1, 1", "1, 1, 1, 2"], 1),
  balanceQuestion("sulfate-salt", "H₂SO₄ + NaOH → Na₂SO₄ + H₂O", ["1, 1, 1, 1", "2, 1, 1, 2", "1, 2, 1, 2", "1, 2, 2, 1"], 2),
  balanceQuestion("calcium-chloride", "HCl + Ca(OH)₂ → CaCl₂ + H₂O", ["1, 1, 1, 1", "1, 2, 1, 2", "2, 1, 2, 1", "2, 1, 1, 2"], 3),
  balanceQuestion("zinc-acid", "Zn + HCl → ZnCl₂ + H₂", ["1, 2, 1, 1", "1, 1, 1, 1", "2, 1, 1, 2", "1, 2, 2, 1"], 0, "dung dịch HCl loãng"),
  balanceQuestion("aluminium-acid", "Al + HCl → AlCl₃ + H₂", ["1, 3, 1, 1", "2, 6, 2, 3", "2, 3, 2, 3", "1, 6, 2, 3"], 1, "dung dịch HCl loãng"),
  balanceQuestion("iron-copper-sulfate", "Fe + CuSO₄ → FeSO₄ + Cu", ["2, 1, 1, 1", "1, 2, 1, 1", "1, 1, 1, 1", "1, 1, 2, 1"], 2),
  balanceQuestion("copper-hydroxide", "CuSO₄ + NaOH → Cu(OH)₂ + Na₂SO₄", ["1, 1, 1, 1", "2, 1, 1, 2", "1, 2, 2, 1", "1, 2, 1, 1"], 3),
  balanceQuestion("silver-chloride", "AgNO₃ + NaCl → AgCl + NaNO₃", ["1, 1, 1, 1", "2, 1, 1, 1", "1, 2, 1, 1", "1, 1, 1, 2"], 0),
  balanceQuestion("limestone-decomposition", "CaCO₃ → CaO + CO₂", ["2, 1, 1", "1, 1, 1", "1, 2, 1", "1, 1, 2"], 1, "nung nóng"),
  balanceQuestion("potassium-chlorate", "KClO₃ → KCl + O₂", ["1, 1, 1", "2, 3, 2", "2, 2, 3", "3, 2, 2"], 2, "đun nóng, xúc tác MnO₂"),
  balanceQuestion("hydrogen-peroxide", "H₂O₂ → H₂O + O₂", ["1, 1, 1", "1, 2, 2", "2, 1, 2", "2, 2, 1"], 3, "xúc tác MnO₂"),
  balanceQuestion("methane", "CH₄ + O₂ → CO₂ + H₂O", ["1, 2, 1, 2", "1, 1, 1, 1", "2, 1, 2, 1", "1, 2, 2, 1"], 0, "đốt cháy hoàn toàn"),
  balanceQuestion("ethylene", "C₂H₄ + O₂ → CO₂ + H₂O", ["1, 2, 2, 2", "1, 3, 2, 2", "2, 3, 2, 2", "1, 3, 1, 2"], 1, "đốt cháy hoàn toàn"),
  balanceQuestion("limestone-acid", "CaCO₃ + HCl → CaCl₂ + CO₂ + H₂O", ["1, 1, 1, 1, 1", "2, 1, 1, 1, 1", "1, 2, 1, 1, 1", "1, 2, 2, 1, 1"], 2),
  balanceQuestion("iron-hydroxide", "FeCl₃ + NaOH → Fe(OH)₃ + NaCl", ["1, 1, 1, 1", "1, 2, 1, 2", "3, 1, 3, 1", "1, 3, 1, 3"], 3),
];

export type DayAnswers = Record<string, number>;
export type DailyProgress = {
  version: 1;
  days: Record<string, DayAnswers>;
  completedDays?: string[];
};

const DAY_MS = 86_400_000;
const dateFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: STUDY_TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit",
});

export function getStudyDate(now = new Date()): string {
  const parts = dateFormatter.formatToParts(now);
  return ["year", "month", "day"].map((type) => parts.find((part) => part.type === type)!.value).join("-");
}

function isDateKey(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function shiftDate(date: string, days: number): string {
  return new Date(Date.parse(`${date}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);
}

function dailySelection<T>(items: readonly T[], date: string): T[] {
  if (!isDateKey(date)) throw new Error("Invalid study date");
  const day = Math.floor(Date.parse(`${date}T00:00:00Z`) / DAY_MS);
  // A fixed rotation prevents repeats on adjacent days and survives reloads.
  // The coprime stride mixes exercises while visiting every question in the bank.
  const count = items.length;
  const offset = ((day * DAILY_QUESTION_COUNT) % count + count) % count;
  return Array.from({ length: DAILY_QUESTION_COUNT }, (_, index) =>
    items[((offset + index) * 17) % count],
  );
}

export function getDailyQuestions(date: string): ChemistryQuestion[] {
  return dailySelection(CHEMISTRY_QUESTIONS, date);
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
  try { parsed = JSON.parse(serialized); } catch { return progress; }
  if (!isRecord(parsed) || parsed.version !== 1 || !isRecord(parsed.days)) return progress;
  const completedDays = new Set<string>(
    Array.isArray(parsed.completedDays)
      ? parsed.completedDays.filter((date): date is string => typeof date === "string" && isDateKey(date))
      : [],
  );
  for (const [date, values] of Object.entries(parsed.days)) {
    if (!isDateKey(date) || !isRecord(values)) continue;
    // A new bank must not erase streaks earned with the earlier general questions.
    // Only a full set of five valid old answers can migrate a completed day.
    const legacyCompleted = dailySelection(LEGACY_GENERAL_QUESTION_IDS, date).every((id) => {
      const choice = values[id];
      return typeof choice === "number" && Number.isInteger(choice) && choice >= 0 && choice < 4;
    });
    if (legacyCompleted) completedDays.add(date);
    const answers: DayAnswers = {};
    for (const question of getDailyQuestions(date)) {
      const choice = values[question.id];
      if (typeof choice === "number" && Number.isInteger(choice) && choice >= 0 && choice < question.options.length) {
        answers[question.id] = choice;
      }
    }
    progress.days[date] = answers;
  }
  if (completedDays.size) progress.completedDays = Array.from(completedDays).sort();
  return progress;
}

export function readDailyProgress(storage: DailyQuestionStorage, person: string): DailyProgress {
  const saved = storage.getItem(dailyProgressKey(person));
  // The earlier bench prototype had no accounts. Its history belongs to guests.
  const legacy = saved === null && person === "guest"
    ? storage.getItem(LEGACY_DAILY_STORAGE_KEY) : null;
  return parseProgress(saved ?? legacy);
}

export function saveDailyProgress(storage: DailyQuestionStorage, person: string, progress: DailyProgress): void {
  storage.setItem(dailyProgressKey(person), JSON.stringify(progress));
}

export function mergeProgress(...records: DailyProgress[]): DailyProgress {
  const merged = emptyProgress();
  const completedDays = new Set<string>();
  for (const record of records) {
    record.completedDays?.forEach((date) => completedDays.add(date));
    for (const [date, answers] of Object.entries(record.days)) {
      merged.days[date] = { ...merged.days[date], ...answers };
    }
  }
  if (completedDays.size) merged.completedDays = Array.from(completedDays).sort();
  return merged;
}

export function getDaySummary(progress: DailyProgress, date: string) {
  const questions = getDailyQuestions(date);
  const answers = progress.days[date] ?? {};
  const answered = questions.filter((question) => {
    const choice = answers[question.id];
    return Number.isInteger(choice) && choice >= 0 && choice < question.options.length;
  }).length;
  const correct = questions.filter((question) => answers[question.id] === question.correctAnswer).length;
  return { answered, correct, completed: answered === DAILY_QUESTION_COUNT };
}

export function recordAnswer(progress: DailyProgress, date: string, questionId: string, choice: number): DailyProgress {
  const question = getDailyQuestions(date).find((item) => item.id === questionId);
  if (!question || !Number.isInteger(choice) || choice < 0 || choice >= question.options.length) return progress;
  if (progress.days[date]?.[questionId] !== undefined) return progress;
  return {
    ...progress,
    days: { ...progress.days, [date]: { ...progress.days[date], [questionId]: choice } },
  };
}

export function getStreakSummary(progress: DailyProgress, today: string) {
  const completedDates = Array.from(new Set([
    ...(progress.completedDays ?? []),
    ...Object.keys(progress.days).filter((date) => isDateKey(date) && getDaySummary(progress, date).completed),
  ]))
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
