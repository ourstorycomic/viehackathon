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
  topic: string;
  prompt: string;
  options: readonly [string, string, string, string];
  correctAnswer: number;
  explanation: string;
};

// Keep IDs and choices stable: saved answers refer to these IDs and option indexes.
export const CHEMISTRY_QUESTIONS: readonly ChemistryQuestion[] = [
  {
    id: "atom-proton", topic: "Cấu tạo nguyên tử",
    prompt: "Hạt nào trong nguyên tử mang điện tích dương?",
    options: ["Electron", "Proton", "Neutron", "Cả electron và neutron"], correctAnswer: 1,
    explanation: "Proton mang điện tích +1, electron mang điện tích −1, còn neutron không mang điện.",
  },
  {
    id: "atomic-number", topic: "Cấu tạo nguyên tử",
    prompt: "Số hiệu nguyên tử của một nguyên tố bằng đại lượng nào?",
    options: ["Số neutron", "Tổng số proton và neutron", "Số proton", "Số lớp electron"], correctAnswer: 2,
    explanation: "Số hiệu nguyên tử Z bằng số proton trong hạt nhân. Với nguyên tử trung hòa, Z cũng bằng số electron.",
  },
  {
    id: "neutral-oxygen", topic: "Cấu tạo nguyên tử",
    prompt: "Nguyên tử oxygen trung hòa có 8 proton. Nó có bao nhiêu electron?",
    options: ["4", "8", "16", "10"], correctAnswer: 1,
    explanation: "Nguyên tử trung hòa có số electron bằng số proton, nên nguyên tử oxygen này có 8 electron.",
  },
  {
    id: "isotopes", topic: "Cấu tạo nguyên tử",
    prompt: "Các đồng vị của cùng một nguyên tố khác nhau về số hạt nào?",
    options: ["Proton", "Electron trong nguyên tử trung hòa", "Điện tích hạt nhân", "Neutron"], correctAnswer: 3,
    explanation: "Các đồng vị có cùng số proton nhưng khác số neutron, vì thế có số khối khác nhau.",
  },
  {
    id: "mass-number", topic: "Cấu tạo nguyên tử",
    prompt: "Hạt nhân có 11 proton và 12 neutron. Số khối của nguyên tử là bao nhiêu?",
    options: ["23", "11", "12", "1"], correctAnswer: 0,
    explanation: "Số khối A = số proton + số neutron = 11 + 12 = 23.",
  },
  {
    id: "water-formula", topic: "Công thức hóa học",
    prompt: "Công thức hóa học của nước là gì?",
    options: ["H₂O₂", "CO₂", "H₂O", "O₂"], correctAnswer: 2,
    explanation: "Mỗi phân tử nước gồm 2 nguyên tử hydrogen và 1 nguyên tử oxygen, nên có công thức H₂O.",
  },
  {
    id: "salt-formula", topic: "Công thức hóa học",
    prompt: "Thành phần chính của muối ăn có công thức hóa học nào?",
    options: ["NaCl", "NaOH", "Na₂CO₃", "KOH"], correctAnswer: 0,
    explanation: "Thành phần chính của muối ăn là sodium chloride (natri clorua), có công thức NaCl.",
  },
  {
    id: "carbon-dioxide", topic: "Công thức hóa học",
    prompt: "Một phân tử CO₂ chứa tổng cộng bao nhiêu nguyên tử?",
    options: ["1", "2", "4", "3"], correctAnswer: 3,
    explanation: "CO₂ gồm 1 nguyên tử carbon và 2 nguyên tử oxygen, tổng cộng 3 nguyên tử.",
  },
  {
    id: "calcium-carbonate", topic: "Công thức hóa học",
    prompt: "Chất nào là thành phần chính của đá vôi?",
    options: ["CaO", "CaCO₃", "CaCl₂", "Ca(OH)₂"], correctAnswer: 1,
    explanation: "Đá vôi có thành phần chính là calcium carbonate, công thức CaCO₃.",
  },
  {
    id: "sulfuric-acid", topic: "Công thức hóa học",
    prompt: "Công thức hóa học của sulfuric acid (axit sulfuric) là gì?",
    options: ["HCl", "HNO₃", "H₂SO₄", "H₂SO₃"], correctAnswer: 2,
    explanation: "Sulfuric acid có công thức H₂SO₄, gồm 2 nguyên tử H, 1 nguyên tử S và 4 nguyên tử O.",
  },
  {
    id: "acid-ph", topic: "Acid và base",
    prompt: "Ở 25 °C, dung dịch có pH = 3 thuộc môi trường nào?",
    options: ["Acid", "Trung tính", "Base", "Không thể xác định"], correctAnswer: 0,
    explanation: "Ở 25 °C, dung dịch có pH < 7 mang tính acid, pH = 7 trung tính và pH > 7 mang tính base.",
  },
  {
    id: "litmus-base", topic: "Acid và base",
    prompt: "Dung dịch NaOH làm quỳ tím chuyển sang màu gì?",
    options: ["Đỏ", "Vàng", "Không đổi màu", "Xanh"], correctAnswer: 3,
    explanation: "NaOH là base mạnh. Dung dịch base làm quỳ tím chuyển xanh.",
  },
  {
    id: "neutralization", topic: "Acid và base",
    prompt: "Sản phẩm của phản ứng HCl + NaOH → là gì?",
    options: ["Na₂O + H₂", "NaCl + H₂O", "NaCl + O₂", "NaH + Cl₂"], correctAnswer: 1,
    explanation: "Phản ứng trung hòa: HCl + NaOH → NaCl + H₂O. Acid phản ứng với base tạo muối và nước.",
  },
  {
    id: "neutral-water", topic: "Acid và base",
    prompt: "Nước tinh khiết ở 25 °C có pH xấp xỉ bao nhiêu?",
    options: ["0", "3", "7", "14"], correctAnswer: 2,
    explanation: "Ở 25 °C, nước tinh khiết có nồng độ H⁺ bằng OH⁻ và pH xấp xỉ 7.",
  },
  {
    id: "identify-base", topic: "Acid và base",
    prompt: "Chất nào sau đây là một base?",
    options: ["HCl", "CO₂", "NaCl", "Ca(OH)₂"], correctAnswer: 3,
    explanation: "Calcium hydroxide Ca(OH)₂ là base. HCl là acid, CO₂ là oxide acid, còn NaCl là muối.",
  },
  {
    id: "balance-water", topic: "Phản ứng hóa học",
    prompt: "Hệ số nguyên tối giản của H₂, O₂ và H₂O trong phản ứng tạo nước lần lượt là gì?",
    options: ["2, 1, 2", "1, 1, 1", "1, 2, 1", "2, 2, 1"], correctAnswer: 0,
    explanation: "Phương trình cân bằng: 2H₂ + O₂ → 2H₂O. Hai vế đều có 4 nguyên tử H và 2 nguyên tử O.",
  },
  {
    id: "zinc-acid", topic: "Phản ứng hóa học",
    prompt: "Khi Zn phản ứng với dung dịch HCl loãng, khí nào được tạo ra?",
    options: ["O₂", "H₂", "CO₂", "Cl₂"], correctAnswer: 1,
    explanation: "Zn + 2HCl → ZnCl₂ + H₂. Kẽm đẩy hydrogen ra khỏi dung dịch acid.",
  },
  {
    id: "carbonate-acid", topic: "Phản ứng hóa học",
    prompt: "Khí nào thoát ra khi CaCO₃ phản ứng với dung dịch HCl?",
    options: ["H₂", "O₂", "CO₂", "N₂"], correctAnswer: 2,
    explanation: "CaCO₃ + 2HCl → CaCl₂ + CO₂ + H₂O. Muối carbonate tác dụng với acid giải phóng CO₂.",
  },
  {
    id: "copper-precipitate", topic: "Phản ứng hóa học",
    prompt: "Trộn dung dịch CuSO₄ và NaOH tạo kết tủa có màu gì?",
    options: ["Trắng", "Đen", "Đỏ nâu", "Xanh lam"], correctAnswer: 3,
    explanation: "CuSO₄ + 2NaOH → Cu(OH)₂↓ + Na₂SO₄. Kết tủa Cu(OH)₂ có màu xanh lam.",
  },
  {
    id: "silver-chloride", topic: "Phản ứng hóa học",
    prompt: "Kết tủa hình thành khi trộn dung dịch AgNO₃ và NaCl là chất nào?",
    options: ["AgCl", "NaNO₃", "Ag₂O", "Na₂O"], correctAnswer: 0,
    explanation: "AgNO₃ + NaCl → AgCl↓ + NaNO₃. AgCl là kết tủa trắng.",
  },
  {
    id: "molar-water", topic: "Mol và tính toán",
    prompt: "Lấy H = 1, O = 16. Khối lượng mol của H₂O bằng bao nhiêu?",
    options: ["16 g/mol", "17 g/mol", "18 g/mol", "20 g/mol"], correctAnswer: 2,
    explanation: "M(H₂O) = 2 × 1 + 16 = 18 g/mol.",
  },
  {
    id: "moles-nacl", topic: "Mol và tính toán",
    prompt: "Cho M(NaCl) = 58,5 g/mol. 11,7 g NaCl tương ứng bao nhiêu mol?",
    options: ["2 mol", "0,2 mol", "0,5 mol", "5 mol"], correctAnswer: 1,
    explanation: "Số mol n = m/M = 11,7/58,5 = 0,2 mol.",
  },
  {
    id: "molarity", topic: "Mol và tính toán",
    prompt: "Hòa tan 0,5 mol NaCl thành 2 lít dung dịch. Nồng độ mol của dung dịch là bao nhiêu?",
    options: ["1 mol/L", "2,5 mol/L", "4 mol/L", "0,25 mol/L"], correctAnswer: 3,
    explanation: "Nồng độ mol C = n/V = 0,5/2 = 0,25 mol/L; V là thể tích dung dịch tính bằng lít.",
  },
  {
    id: "mass-conservation", topic: "Mol và tính toán",
    prompt: "Trong hệ kín, tổng khối lượng các chất sau phản ứng so với trước phản ứng như thế nào?",
    options: ["Bằng nhau", "Luôn tăng", "Luôn giảm", "Bằng một nửa"], correctAnswer: 0,
    explanation: "Theo định luật bảo toàn khối lượng, trong hệ kín tổng khối lượng các chất được bảo toàn.",
  },
  {
    id: "mass-percent", topic: "Mol và tính toán",
    prompt: "Hòa tan 10 g muối vào 90 g nước. Nồng độ phần trăm khối lượng của dung dịch là bao nhiêu?",
    options: ["9%", "11,1%", "10%", "90%"], correctAnswer: 2,
    explanation: "Khối lượng dung dịch = 10 + 90 = 100 g. C% = 10/100 × 100% = 10%.",
  },
  {
    id: "periodic-group", topic: "Bảng tuần hoàn",
    prompt: "Nguyên tố nào thuộc nhóm kim loại kiềm?",
    options: ["Ca", "Na", "Al", "Fe"], correctAnswer: 1,
    explanation: "Na (sodium) thuộc nhóm 1, là kim loại kiềm. Ca thuộc nhóm 2, Al nhóm 13, Fe nhóm 8.",
  },
  {
    id: "noble-gas", topic: "Bảng tuần hoàn",
    prompt: "Nguyên tố nào sau đây là khí hiếm?",
    options: ["Oxygen", "Hydrogen", "Chlorine", "Neon"], correctAnswer: 3,
    explanation: "Neon (Ne) là khí hiếm thuộc nhóm 18, có lớp electron ngoài cùng bền vững.",
  },
  {
    id: "iron-symbol", topic: "Bảng tuần hoàn",
    prompt: "Ký hiệu hóa học của sắt là gì?",
    options: ["Fe", "Cu", "Ag", "Al"], correctAnswer: 0,
    explanation: "Sắt có ký hiệu Fe, từ tên Latin ferrum. Cu là đồng, Ag là bạc, Al là nhôm.",
  },
  {
    id: "halogen", topic: "Bảng tuần hoàn",
    prompt: "Nguyên tố nào thuộc nhóm halogen?",
    options: ["Na", "Mg", "Cl", "Ne"], correctAnswer: 2,
    explanation: "Chlorine (Cl) thuộc nhóm 17, tức nhóm halogen, cùng với fluorine, bromine và iodine.",
  },
  {
    id: "period-electrons", topic: "Bảng tuần hoàn",
    prompt: "Nguyên tử ở trạng thái cơ bản của nguyên tố thuộc chu kỳ 3 có bao nhiêu lớp electron?",
    options: ["1", "3", "2", "8"], correctAnswer: 1,
    explanation: "Số thứ tự chu kỳ bằng số lớp electron có electron của nguyên tử ở trạng thái cơ bản.",
  },
  {
    id: "ionic-bond", topic: "Liên kết và dung dịch",
    prompt: "Liên kết chủ yếu giữa các ion trong tinh thể NaCl là loại nào?",
    options: ["Cộng hóa trị không phân cực", "Liên kết hydrogen", "Liên kết kim loại", "Liên kết ion"], correctAnswer: 3,
    explanation: "Tinh thể NaCl được giữ bởi lực hút tĩnh điện giữa các ion Na⁺ và Cl⁻ trái dấu, tạo liên kết ion.",
  },
  {
    id: "covalent-hydrogen", topic: "Liên kết và dung dịch",
    prompt: "Trong phân tử H₂, hai nguyên tử hydrogen liên kết bằng cách nào?",
    options: ["Dùng chung một cặp electron", "Trao đổi proton", "Dùng chung neutron", "Một nguyên tử mất cả hạt nhân"], correctAnswer: 0,
    explanation: "Hai nguyên tử H dùng chung một cặp electron, tạo liên kết cộng hóa trị không phân cực.",
  },
  {
    id: "salt-dissolving", topic: "Liên kết và dung dịch",
    prompt: "Khi NaCl tan trong nước, các ion chủ yếu tạo thành là gì?",
    options: ["Na²⁺ và Cl²⁻", "Na⁺ và Cl⁻", "Na⁻ và Cl⁺", "H⁺ và OH⁻"], correctAnswer: 1,
    explanation: "NaCl là chất điện li mạnh, phân li trong nước thành ion Na⁺ và ion Cl⁻.",
  },
  {
    id: "electrolyte", topic: "Liên kết và dung dịch",
    prompt: "Dung dịch nào sau đây dẫn điện tốt nhờ các ion hòa tan?",
    options: ["Nước đường", "Dung dịch ethanol trong nước", "Dung dịch NaCl", "Nước tinh khiết"], correctAnswer: 2,
    explanation: "Dung dịch NaCl có các ion Na⁺ và Cl⁻ chuyển động tự do, giúp dẫn điện tốt hơn các dung dịch còn lại.",
  },
  {
    id: "oxidation-number", topic: "Liên kết và dung dịch",
    prompt: "Số oxi hóa của oxygen trong H₂O là bao nhiêu?",
    options: ["+2", "0", "−1", "−2"], correctAnswer: 3,
    explanation: "Trong H₂O, mỗi H có số oxi hóa +1. Phân tử trung hòa nên oxygen có số oxi hóa −2.",
  },
  {
    id: "co2-limewater", topic: "Nhận biết chất",
    prompt: "Dẫn một lượng nhỏ CO₂ vào nước vôi trong dư gây hiện tượng gì?",
    options: ["Xuất hiện kết tủa trắng", "Dung dịch chuyển xanh", "Xuất hiện kim loại", "Có ngọn lửa"], correctAnswer: 0,
    explanation: "CO₂ + Ca(OH)₂ → CaCO₃↓ + H₂O. Kết tủa CaCO₃ trắng làm nước vôi trong bị vẩn đục.",
  },
  {
    id: "oxygen-combustion", topic: "Nhận biết chất",
    prompt: "Khí nào duy trì sự cháy của nhiều chất?",
    options: ["CO₂", "N₂", "O₂", "He"], correctAnswer: 2,
    explanation: "Oxygen (O₂) duy trì sự cháy và là chất oxi hóa trong nhiều phản ứng cháy thông thường.",
  },
  {
    id: "rusting", topic: "Nhận biết chất",
    prompt: "Sắt dễ bị gỉ trong điều kiện nào sau đây?",
    options: ["Khí nitrogen khô", "Không khí ẩm có oxygen", "Dầu khan không có oxygen", "Chân không khô"], correctAnswer: 1,
    explanation: "Nước và oxygen trong không khí ẩm thúc đẩy quá trình ăn mòn sắt, hình thành gỉ.",
  },
  {
    id: "copper-sulfate-color", topic: "Nhận biết chất",
    prompt: "Dung dịch CuSO₄ thông thường có màu gì?",
    options: ["Đỏ", "Vàng", "Không màu", "Xanh lam"], correctAnswer: 3,
    explanation: "Dung dịch CuSO₄ có màu xanh lam do các ion đồng(II) được hydrate hóa trong nước.",
  },
  {
    id: "physical-change", topic: "Nhận biết chất",
    prompt: "Quá trình nào sau đây là biến đổi vật lý?",
    options: ["Nước đá tan thành nước", "Sắt bị gỉ", "Đốt cháy magnesium", "HCl phản ứng với NaOH"], correctAnswer: 0,
    explanation: "Nước đá tan chỉ thay đổi trạng thái, chất vẫn là H₂O. Các quá trình còn lại tạo chất mới.",
  },
];

export type DayAnswers = Record<string, number>;
export type DailyProgress = { version: 1; days: Record<string, DayAnswers> };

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

export function getDailyQuestions(date: string): ChemistryQuestion[] {
  if (!isDateKey(date)) throw new Error("Invalid study date");
  const day = Math.floor(Date.parse(`${date}T00:00:00Z`) / DAY_MS);
  // A fixed rotation prevents repeats on adjacent days and survives reloads.
  // The coprime stride mixes topics while visiting every question in the bank.
  const count = CHEMISTRY_QUESTIONS.length;
  const offset = ((day * DAILY_QUESTION_COUNT) % count + count) % count;
  return Array.from({ length: DAILY_QUESTION_COUNT }, (_, index) =>
    CHEMISTRY_QUESTIONS[((offset + index) * 17) % count],
  );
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
  for (const [date, values] of Object.entries(parsed.days)) {
    if (!isDateKey(date) || !isRecord(values)) continue;
    const answers: DayAnswers = {};
    for (const question of getDailyQuestions(date)) {
      const choice = values[question.id];
      if (typeof choice === "number" && Number.isInteger(choice) && choice >= 0 && choice < question.options.length) {
        answers[question.id] = choice;
      }
    }
    progress.days[date] = answers;
  }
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
  for (const record of records) {
    for (const [date, answers] of Object.entries(record.days)) {
      merged.days[date] = { ...merged.days[date], ...answers };
    }
  }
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
    version: 1,
    days: { ...progress.days, [date]: { ...progress.days[date], [questionId]: choice } },
  };
}

export function getStreakSummary(progress: DailyProgress, today: string) {
  const completedDates = Object.keys(progress.days)
    .filter((date) => isDateKey(date) && date <= today && getDaySummary(progress, date).completed)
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
