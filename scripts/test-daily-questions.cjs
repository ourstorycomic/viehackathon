const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const ts = require("typescript");
const { equationAtomCounts } = require("./chemistry-equations.cjs");

// Load the real library and support isolated chemistry API fixtures without new dependencies.
function loadLibrary(entry, api, cache = new Map()) {
  const filename = path.resolve(__dirname, "../src/lib", entry);
  if (cache.has(filename)) return cache.get(filename).exports;
  const loaded = { exports: {} };
  cache.set(filename, loaded);
  const compiled = ts.transpileModule(fs.readFileSync(filename, "utf8"), {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
    },
  }).outputText;
  const localRequire = (name) => {
    if (name === "@/lib/chemistry")
      return api ?? loadLibrary("chemistry.ts", undefined, cache);
    if (name.startsWith("."))
      return loadLibrary(
        path.resolve(path.dirname(filename), name + ".ts"),
        api,
        cache,
      );
    return require(name);
  };
  vm.runInThisContext(`(function(module, exports, require) { ${compiled}\n})`, {
    filename,
  })(loaded, loaded.exports, localRequire);
  return loaded.exports;
}
const chemistry = loadLibrary("chemistry.ts");
const loaded = { exports: loadLibrary("dailyQuestions.ts", chemistry) };
const { buildChemistryQuestions, expandBalanceChoice } = loadLibrary(
  "dailyQuestionBank.ts",
  chemistry,
);
const {
  CHEMISTRY_QUESTIONS,
  DAILY_QUESTION_COUNT,
  emptyProgress,
  getStudyDate,
  shiftDate,
  getDailyQuestions,
  parseProgress,
  mergeProgress,
  recordAnswer,
  getDaySummary,
  getStreakSummary,
  dailyProgressKey,
  readDailyProgress,
  saveDailyProgress,
  LEGACY_DAILY_STORAGE_KEY,
} = loaded.exports;

function finishDay(progress, date, count = DAILY_QUESTION_COUNT) {
  return getDailyQuestions(date)
    .slice(0, count)
    .reduce(
      (result, question) =>
        recordAnswer(
          result,
          date,
          question.id,
          (question.correctAnswer + 1) % 4,
        ),
      progress,
    );
}
test("question bank has unique IDs and four valid choices per question", () => {
  assert.equal(
    new Set(CHEMISTRY_QUESTIONS.map((q) => q.id)).size,
    CHEMISTRY_QUESTIONS.length,
  );
  assert.ok(CHEMISTRY_QUESTIONS.length >= DAILY_QUESTION_COUNT);
  for (const question of CHEMISTRY_QUESTIONS) {
    assert.equal(question.options.length, 4);
    assert.equal(
      new Set(question.options.map((choice) => choice.label)).size,
      4,
    );
    assert.equal(
      new Set(question.options.map((choice) => choice.value)).size,
      4,
    );
    assert.ok(
      Number.isInteger(question.correctAnswer) &&
        question.correctAnswer >= 0 &&
        question.correctAnswer < 4,
    );
    assert.ok(question.prompt && question.topic && question.explanation);
  }
});
test("the Vietnamese day changes exactly at 17:00 UTC, independently of host timezone", () => {
  assert.equal(
    getStudyDate(new Date("2026-12-31T16:59:59.999Z")),
    "2026-12-31",
  );
  assert.equal(
    getStudyDate(new Date("2026-12-31T17:00:00.000Z")),
    "2027-01-01",
  );
});

test("all exercises are four-choice equations with balanced correct answers", () => {
  for (const question of CHEMISTRY_QUESTIONS) {
    assert.ok(
      ["products", "balance", "ratio", "evidence"].includes(question.kind),
    );
    assert.ok(question.skeleton.includes("→"));
    const { left, right } = equationAtomCounts(question.equation);
    assert.deepEqual(left, right, question.id);
    if (question.kind === "products") {
      assert.equal(
        question.options[question.correctAnswer].value,
        question.equation,
      );
    } else if (question.kind === "balance") {
      const selected = question.options[question.correctAnswer].label
        .split(",")
        .map(Number);
      const gcd = (a, b) => (b ? gcd(b, a % b) : a);
      assert.ok(
        selected.every(
          (coefficient) => Number.isInteger(coefficient) && coefficient >= 1,
        ),
      );
      assert.equal(
        selected.reduce(gcd),
        1,
        question.id + " uses smallest coefficients",
      );
      assert.equal(
        expandBalanceChoice(question, question.correctAnswer),
        question.equation,
      );
    }
  }
});
test("date arithmetic handles leap days, month ends, and year ends", () => {
  assert.equal(shiftDate("2028-02-28", 1), "2028-02-29");
  assert.equal(shiftDate("2028-02-29", 1), "2028-03-01");
  assert.equal(shiftDate("2027-01-01", -1), "2026-12-31");
});
test("every day has exactly five stable, unique questions", () => {
  const questions = getDailyQuestions("2026-12-18");
  assert.equal(questions.length, 5);
  assert.equal(new Set(questions.map((q) => q.id)).size, 5);
  assert.deepEqual(getDailyQuestions("2026-12-18"), questions);
  assert.throws(() => getDailyQuestions("2026-02-30"));
});
test("adjacent days use distinct setups and the deck visits every setup", () => {
  const seen = new Set();
  let previous = [];
  for (let day = 0; day < 60; day++) {
    const questions = getDailyQuestions(shiftDate("2026-12-28", day), {
      seed: "student-variation-123",
    });
    const ids = questions.map((question) => question.experimentId);
    assert.equal(new Set(ids).size, 5);
    assert.ok(ids.every((id) => !previous.includes(id)));
    ids.forEach((id) => seen.add(id));
    previous = ids;
  }
  assert.equal(
    seen.size,
    new Set(CHEMISTRY_QUESTIONS.map((question) => question.experimentId)).size,
  );
});

test("four answers do not complete a day or earn a streak", () => {
  const progress = finishDay(emptyProgress(), "2026-12-18", 4);
  assert.deepEqual(getDaySummary(progress, "2026-12-18"), {
    answered: 4,
    correct: 0,
    completed: false,
  });
  assert.equal(getStreakSummary(progress, "2026-12-18").current, 0);
});
test("five answers complete a day even if all are incorrect", () => {
  const progress = finishDay(emptyProgress(), "2026-12-18");
  assert.deepEqual(getDaySummary(progress, "2026-12-18"), {
    answered: 5,
    correct: 0,
    completed: true,
  });
  assert.equal(getStreakSummary(progress, "2026-12-18").current, 1);
});
test("answers cannot be changed and the same day cannot count twice", () => {
  const date = "2026-12-18";
  const progress = finishDay(emptyProgress(), date);
  const question = getDailyQuestions(date)[0];
  assert.strictEqual(
    recordAnswer(progress, date, question.id, question.correctAnswer),
    progress,
  );
  const repeated = finishDay(progress, date);
  assert.equal(getStreakSummary(repeated, date).current, 1);
  assert.equal(getStreakSummary(repeated, date).completedDates.length, 1);
});
test("invalid choices and questions outside today's set are rejected", () => {
  const progress = emptyProgress();
  const date = "2026-12-18";
  const question = getDailyQuestions(date)[0];
  for (const choice of [-1, 4, 1.5, NaN, "1", null]) {
    assert.strictEqual(
      recordAnswer(progress, date, question.id, choice),
      progress,
    );
  }
  const other = CHEMISTRY_QUESTIONS.find(
    (q) => !getDailyQuestions(date).includes(q),
  );
  assert.strictEqual(recordAnswer(progress, date, other.id, 0), progress);
});
test("consecutive completed days extend the streak across a year boundary", () => {
  let progress = emptyProgress();
  for (const date of ["2026-12-30", "2026-12-31", "2027-01-01"])
    progress = finishDay(progress, date);
  assert.equal(getStreakSummary(progress, "2027-01-01").current, 3);
  assert.equal(getStreakSummary(progress, "2027-01-01").longest, 3);
});
test("yesterday's streak remains while today's five questions are unfinished", () => {
  const progress = finishDay(
    finishDay(emptyProgress(), "2026-12-17"),
    "2026-12-18",
    4,
  );
  assert.equal(getStreakSummary(progress, "2026-12-18").current, 1);
  assert.equal(getDaySummary(progress, "2026-12-18").completed, false);
});
test("a missed day breaks the current streak but retains the personal best", () => {
  let progress = finishDay(
    finishDay(emptyProgress(), "2026-12-15"),
    "2026-12-16",
  );
  assert.equal(getStreakSummary(progress, "2026-12-18").current, 0);
  progress = finishDay(progress, "2026-12-18");
  assert.equal(getStreakSummary(progress, "2026-12-18").current, 1);
  assert.equal(getStreakSummary(progress, "2026-12-18").longest, 2);
});
test("future records cannot earn today's streak or inflate its best", () => {
  const progress = finishDay(
    finishDay(emptyProgress(), "2026-12-19"),
    "2026-12-20",
  );
  assert.deepEqual(getStreakSummary(progress, "2026-12-18"), {
    current: 0,
    longest: 0,
    completedDates: [],
  });
});
test("saved partial progress and completions survive serialization", () => {
  const progress = finishDay(
    finishDay(emptyProgress(), "2026-12-17"),
    "2026-12-18",
    2,
  );
  const restored = parseProgress(JSON.stringify(progress));
  assert.deepEqual(restored, progress);
  assert.equal(getDaySummary(restored, "2026-12-18").answered, 2);
  assert.equal(getStreakSummary(restored, "2026-12-18").current, 1);
});
test("corrupted storage, unsupported versions, and malformed answers are safe", () => {
  for (const value of [
    null,
    "",
    "{bad-json",
    "null",
    "[]",
    '{"version":2,"days":{}}',
  ]) {
    assert.deepEqual(parseProgress(value), emptyProgress());
  }
  const date = "2026-12-18";
  const questions = getDailyQuestions(date);
  const progress = parseProgress(
    JSON.stringify({
      version: 1,
      days: {
        "2026-02-30": {},
        __proto__: {},
        [date]: {
          [questions[0].id]: -1,
          [questions[1].id]: "0",
          [questions[2].id]: 4,
          [questions[3].id]: null,
          [questions[4].id]: 2,
          unknown: 0,
        },
      },
    }),
  );
  assert.deepEqual(Object.keys(progress.days), [date]);
  assert.deepEqual(progress.days[date], { [questions[4].id]: 2 });
  assert.equal(getStreakSummary(progress, date).current, 0);
});
test("merging tabs keeps distinct answers without mutating either snapshot", () => {
  const date = "2026-12-18";
  const [first, second] = getDailyQuestions(date);
  const tab1 = recordAnswer(emptyProgress(), date, first.id, 0);
  const tab2 = recordAnswer(emptyProgress(), date, second.id, 1);
  const merged = mergeProgress(tab1, tab2);
  assert.equal(getDaySummary(merged, date).answered, 2);
  assert.equal(getDaySummary(tab1, date).answered, 1);
  assert.equal(getDaySummary(tab2, date).answered, 1);
});
test("guest and different accounts have isolated progress keys", () => {
  const records = new Map();
  const storage = {
    getItem: (key) => records.get(key) ?? null,
    setItem: (key, value) => {
      records.set(key, value);
    },
  };
  const date = "2026-12-18";
  const alice = finishDay(emptyProgress(), date);
  saveDailyProgress(storage, "alice", alice);
  assert.deepEqual(readDailyProgress(storage, "alice"), alice);
  assert.deepEqual(readDailyProgress(storage, "bob"), emptyProgress());
  assert.deepEqual(readDailyProgress(storage, "guest"), emptyProgress());
  assert.notEqual(dailyProgressKey("a:b"), dailyProgressKey("a%3Ab"));
});
test("legacy bench history belongs only to guests and never overrides the new record", () => {
  const records = new Map();
  const storage = {
    getItem: (key) => records.get(key) ?? null,
    setItem: (key, value) => {
      records.set(key, value);
    },
  };
  const legacy = finishDay(emptyProgress(), "2026-12-17");
  records.set(LEGACY_DAILY_STORAGE_KEY, JSON.stringify(legacy));
  assert.deepEqual(readDailyProgress(storage, "guest"), legacy);
  assert.deepEqual(readDailyProgress(storage, "alice"), emptyProgress());
  const latest = finishDay(emptyProgress(), "2026-12-18", 2);
  saveDailyProgress(storage, "guest", latest);
  assert.deepEqual(readDailyProgress(storage, "guest"), latest);
});

test("replacing the general bank preserves earned streaks without reusing old choices", () => {
  const oldAnswers = {
    "molar-water": 0,
    rusting: 1,
    "identify-base": 2,
    "covalent-hydrogen": 3,
    "calcium-carbonate": 0,
  };
  const migrated = parseProgress(
    JSON.stringify({ version: 1, days: { "2026-12-17": oldAnswers } }),
  );
  assert.equal(getStreakSummary(migrated, "2026-12-18").current, 1);
  assert.equal(getDaySummary(migrated, "2026-12-17").answered, 0);
  const continued = finishDay(
    mergeProgress(emptyProgress(), migrated),
    "2026-12-18",
  );
  const restored = parseProgress(JSON.stringify(continued));
  assert.equal(getStreakSummary(restored, "2026-12-18").current, 2);
  assert.equal(getStreakSummary(restored, "2026-12-18").longest, 2);
});

test("partial or invalid old answers cannot migrate a completed day", () => {
  const oldAnswers = {
    "molar-water": 0,
    rusting: 1,
    "identify-base": 2,
    "covalent-hydrogen": 3,
  };
  for (const extra of [
    {},
    { "calcium-carbonate": 4 },
    { "calcium-carbonate": "0" },
  ]) {
    const progress = parseProgress(
      JSON.stringify({
        version: 1,
        days: { "2026-12-17": { ...oldAnswers, ...extra } },
      }),
    );
    assert.equal(getStreakSummary(progress, "2026-12-18").current, 0);
  }
});

function fixtureApi(
  setups,
  reaction = chemistry.getReaction,
  heating = chemistry.getHeatingReaction,
) {
  return {
    experiments: setups,
    getExperimentById: (id) =>
      setups.find((experiment) => experiment.id === id),
    getChemicalById: chemistry.getChemicalById,
    getReaction: reaction,
    getHeatingReaction: heating,
  };
}

test("every correct choice and rendered equation come unchanged from the chemistry API", () => {
  for (const question of CHEMISTRY_QUESTIONS) {
    const experiment = chemistry.getExperimentById(question.experimentId);
    assert.ok(experiment);
    const result = experiment.heating
      ? chemistry.getHeatingReaction(experiment.chemicalIds[0], experiment.mode)
      : chemistry.getReaction(
          experiment.chemicalIds[0],
          experiment.chemicalIds[1],
          experiment.context ?? experiment.mode,
        );
    assert.equal(result.status, "recorded");
    assert.notEqual(result.unverified, true);
    assert.notEqual(result.pendingConditions, true);
    assert.doesNotMatch(result.equation, /\.\.\.|\u2026/);
    assert.equal(question.equation, result.equation);
    assert.equal(question.equationHtml, result.equationHtml);
    assert.equal(
      question.options[question.correctAnswer].value,
      result.equation,
    );
    assert.equal(
      question.options.filter((choice) => choice.value === result.equation)
        .length,
      1,
    );
    for (const text of [
      question.prompt,
      question.topic,
      question.condition,
      question.explanation,
    ]) {
      assert.doesNotMatch(
        text,
        /[\u00c0-\u1ef9]/,
        "question copy must be English",
      );
    }
  }
});

test("heating uses mode and paired experiments preserve their full context", () => {
  const heating = {
    ...chemistry.getExperimentById("exp-caco3-heat"),
    context: { heated: false },
  };
  const paired = chemistry.getExperimentById("exp-feso4-kmno4");
  const calls = [];
  const api = fixtureApi(
    [heating, paired],
    (...args) => {
      calls.push(["pair", ...args]);
      return chemistry.getReaction(...args);
    },
    (...args) => {
      calls.push(["heating", ...args]);
      return chemistry.getHeatingReaction(...args);
    },
  );
  const questions = loadLibrary(
    "dailyQuestionBank.ts",
    api,
  ).buildChemistryQuestions();
  assert.ok(questions.some((question) => question.experimentId === heating.id));
  assert.ok(questions.some((question) => question.experimentId === paired.id));
  assert.deepEqual(calls[0], ["heating", heating.chemicalIds[0], heating.mode]);
  assert.ok(
    calls.some((call) => call[0] === "pair" && call[3] === paired.context),
  );
});

test("missing, uncertain, pending and incomplete API results never produce questions", () => {
  const experiment = chemistry.experiments[0];
  const recorded = chemistry.getReaction(
    experiment.chemicalIds[0],
    experiment.chemicalIds[1],
    experiment.mode,
  );
  for (const result of [
    null,
    { ...recorded, unverified: true },
    { ...recorded, pendingConditions: true },
    ...["unverified", "pending-conditions", "no-reaction"].map((status) => ({
      ...recorded,
      status,
    })),
    { ...recorded, equation: recorded.equation + " ..." },
    { ...recorded, equation: recorded.equation + "\u2026" },
  ]) {
    const api = fixtureApi(
      [experiment],
      () => result,
      () => result,
    );
    const quiz = loadLibrary("dailyQuestions.ts", api);
    assert.deepEqual(quiz.CHEMISTRY_QUESTIONS, []);
    assert.deepEqual(quiz.getDailyQuestions("2026-12-18"), []);
    assert.deepEqual(quiz.getDaySummary(quiz.emptyProgress(), "2026-12-18"), {
      answered: 0,
      correct: 0,
      completed: false,
    });
    assert.equal(
      quiz.getStreakSummary(quiz.emptyProgress(), "2026-12-18").current,
      0,
    );
  }
  assert.deepEqual(
    loadLibrary("dailyQuestions.ts", fixtureApi([])).getDailyQuestions(
      "2026-12-18",
    ),
    [],
  );
});

test("fewer than five eligible reaction setups leave the day empty", () => {
  const quiz = loadLibrary(
    "dailyQuestions.ts",
    fixtureApi([chemistry.experiments[0]]),
  );
  assert.ok(quiz.CHEMISTRY_QUESTIONS.length > 0);
  assert.equal(
    new Set(quiz.CHEMISTRY_QUESTIONS.map((question) => question.experimentId))
      .size,
    1,
  );
  assert.deepEqual(quiz.getDailyQuestions("2026-12-18"), []);
});

test("descriptive indicator relations never become invented molecular equations", () => {
  for (const id of ["exp-quytim-naoh", "exp-iot-tinhbot", "exp-fecl3-kscn"]) {
    assert.ok(
      !CHEMISTRY_QUESTIONS.some((question) => question.experimentId === id),
    );
  }
});

test("another recorded product for the same pair is excluded from wrong options", () => {
  const experiment = chemistry.experiments[0];
  const primary = chemistry.getReaction(
    experiment.chemicalIds[0],
    experiment.chemicalIds[1],
    experiment.mode,
  );
  const alternative = chemistry.getReaction("nh3", "hcl", "room");
  // Inject an alternate recorded mode to exercise exclusion, using API-owned formulas/equations.
  const api = fixtureApi([experiment], (_a, _b, mode) =>
    mode === "room"
      ? { ...primary, products: [...primary.products, "nh4cl"] }
      : alternative,
  );
  const questions = loadLibrary(
    "dailyQuestionBank.ts",
    api,
  ).buildChemistryQuestions();
  const question = questions.find((item) => item.kind === "products");
  assert.ok(question);
  const forbidden = chemistry.getChemicalById("nh4cl").formula;
  assert.ok(question.options.every((choice) => choice.label !== forbidden));
});

test("API order changes do not change question ids, option order or saved answers", () => {
  const reordered = loadLibrary(
    "dailyQuestions.ts",
    fixtureApi([...chemistry.experiments].reverse()),
  );
  assert.deepEqual(reordered.CHEMISTRY_QUESTIONS, CHEMISTRY_QUESTIONS);
  const date = "2026-12-18";
  const question = getDailyQuestions(date)[0];
  const progress = recordAnswer(
    emptyProgress(),
    date,
    question.id,
    question.correctAnswer,
  );
  assert.deepEqual(reordered.parseProgress(JSON.stringify(progress)), progress);
});

test("the daily bank imports only the approved chemistry API exports", () => {
  const file = path.join(__dirname, "../src/lib/dailyQuestionBank.ts");
  const source = ts.createSourceFile(
    file,
    fs.readFileSync(file, "utf8"),
    ts.ScriptTarget.Latest,
    true,
  );
  const imports = source.statements.filter(ts.isImportDeclaration);
  assert.equal(imports.length, 1);
  assert.equal(imports[0].moduleSpecifier.text, "@/lib/chemistry");
  const names = imports[0].importClause.namedBindings.elements
    .map((element) => element.name.text)
    .sort();
  assert.deepEqual(
    names,
    [
      "experiments",
      "getExperimentById",
      "getReaction",
      "getHeatingReaction",
      "getChemicalById",
    ].sort(),
  );
});

test("completed days from the previous equation release survive the API transition", () => {
  const oldAnswers = {
    "eq-balance-water": 0,
    "eq-balance-ethylene": 1,
    "eq-products-magnesium-acid": 2,
    "eq-balance-copper-hydroxide": 3,
    "eq-products-sodium-hydroxide": 0,
  };
  const progress = parseProgress(
    JSON.stringify({ version: 1, days: { "2026-12-17": oldAnswers } }),
  );
  assert.equal(getStreakSummary(progress, "2026-12-18").current, 1);
  assert.equal(getDaySummary(progress, "2026-12-17").answered, 0);
});

test("a later empty API bank does not erase a legitimately completed day", () => {
  const progress = finishDay(emptyProgress(), "2026-12-17");
  const unavailable = loadLibrary("dailyQuestions.ts", fixtureApi([]));
  const restored = unavailable.parseProgress(JSON.stringify(progress));
  assert.equal(unavailable.getStreakSummary(restored, "2026-12-18").current, 1);
  assert.deepEqual(unavailable.getDailyQuestions("2026-12-18"), []);
  assert.equal(
    unavailable.getDaySummary(restored, "2026-12-18").completed,
    false,
  );
});

function renderQuiz(quiz, progress = quiz.emptyProgress()) {
  const React = require("react");
  const { renderToStaticMarkup } = require("react-dom/server");
  const filename = path.join(
    __dirname,
    "../src/components/daily-question/DailyQuestions.tsx",
  );
  const compiled = ts.transpileModule(fs.readFileSync(filename, "utf8"), {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
      jsx: ts.JsxEmit.ReactJSX,
      esModuleInterop: true,
    },
  }).outputText;
  const loaded = { exports: {} };
  const localRequire = (name) => {
    if (name === "@/lib/dailyQuestions") return quiz;
    if (name === "./useDailyQuestions")
      return {
        useDailyQuestions: () => ({
          today: "2026-12-18",
          progress,
          storageUnavailable: false,
          announcement: "",
          submitAnswer: () => {},
        }),
      };
    if (name === "next/link")
      return {
        __esModule: true,
        default: ({ href, children, ...props }) =>
          React.createElement("a", { href, ...props }, children),
      };
    return require(name);
  };
  vm.runInThisContext(`(function(module, exports, require) { ${compiled}\n})`, {
    filename,
  })(loaded, loaded.exports, localRequire);
  return renderToStaticMarkup(
    React.createElement(loaded.exports.default, { person: "guest" }),
  );
}

test("the empty-day UI has English copy, no answers and no completed-day message", () => {
  const quiz = loadLibrary("dailyQuestions.ts", fixtureApi([]));
  const html = renderQuiz(quiz);
  assert.ok(html.includes("No recorded equations available"));
  assert.ok(html.includes('lang="en"'));
  assert.ok(!html.includes('type="radio"'));
  assert.ok(!html.includes("Another day of chemistry!"));
  assert.doesNotMatch(html, /[\u00c0-\u1ef9]/);
});

test("the explanation renders the exact API equationHtml after an answer", () => {
  const question = getDailyQuestions("2026-12-18")[0];
  const progress = recordAnswer(
    emptyProgress(),
    "2026-12-18",
    question.id,
    question.correctAnswer,
  );
  const html = renderQuiz(loaded.exports, progress);
  assert.ok(html.includes(question.equationHtml));
  assert.ok(html.includes("Correct!"));
  assert.equal((html.match(/type="radio"/g) ?? []).length, 20);
});

test("personal variants are stable on reload and differ between learners", () => {
  const date = "2026-12-18";
  const a = { seed: "learner-one-123" };
  const b = { seed: "learner-two-456" };
  assert.deepEqual(getDailyQuestions(date, a), getDailyQuestions(date, a));
  assert.notDeepEqual(getDailyQuestions(date, a), getDailyQuestions(date, b));
  const distribution = new Set();
  for (let i = 0; i < 30; i++)
    getDailyQuestions(shiftDate(date, i), a).forEach((question) =>
      distribution.add(question.correctAnswer),
    );
  assert.deepEqual([...distribution].sort(), [0, 1, 2, 3]);
});
test("ratio variations follow the recorded coefficients for every amount", () => {
  const ratios = CHEMISTRY_QUESTIONS.filter(
    (question) => question.kind === "ratio",
  );
  assert.ok(ratios.length > 30);
  for (const question of ratios) {
    const amount = Number(question.prompt.match(/If (\d+(?:\.\d+)?) mol/)[1]);
    const [left, right] = question.equation.replace(/→\([^)]*\)/,"→").split("→");
    const coefficient = (side) => Number(side.trim().match(/^\d+/)?.[0] || 1);
    const expected = Number(
      ((amount * coefficient(right)) / coefficient(left)).toFixed(4),
    );
    assert.equal(
      question.options[question.correctAnswer].label,
      expected + " mol",
    );
    assert.equal(question.skeleton, question.equation);
  }
});
test("saved packets retain option identity when a profile seed changes", () => {
  const date = "2026-12-18";
  const profile = { ...emptyProgress(), seed: "learner-one-123" };
  const [first] = getDailyQuestions(date, profile);
  const partial = recordAnswer(profile, date, first.id, first.correctAnswer);
  const restored = parseProgress(
    JSON.stringify({ ...partial, seed: "learner-two-456" }),
  );
  assert.equal(getDaySummary(restored, date).correct, 1);
  assert.deepEqual(
    getDailyQuestions(date, restored).map((question) => question.id),
    getDailyQuestions(date, partial).map((question) => question.id),
  );
});
test("old API packets retain partial answers and earned streaks", () => {
  const date = "2026-12-18";
  const old = CHEMISTRY_QUESTIONS.filter(
    (question) => question.kind === "products" || question.kind === "balance",
  );
  const day = Math.floor(Date.parse(date + "T00:00:00Z") / 86400000);
  const offset = (day * 5) % old.length;
  const packet = Array.from(
    { length: 5 },
    (_, i) => old[(offset + i) % old.length],
  );
  const answers = Object.fromEntries(
    packet.map((question) => [question.id, question.correctAnswer]),
  );
  const restored = parseProgress(
    JSON.stringify({ version: 1, days: { [date]: answers } }),
  );
  assert.equal(getDaySummary(restored, date).correct, 5);
  assert.equal(getStreakSummary(restored, date).current, 1);
  assert.deepEqual(
    getDailyQuestions(date, restored).map((question) => question.id),
    packet.map((question) => question.id),
  );
  const partial = parseProgress(
    JSON.stringify({
      version: 1,
      days: { [date]: { [packet[0].id]: packet[0].correctAnswer } },
    }),
  );
  assert.equal(getDaySummary(partial, date).answered, 1);
});
