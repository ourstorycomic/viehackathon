const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const ts = require("typescript");
const { equationAtomCounts } = require("./chemistry-equations.cjs");

// Load the pure TypeScript module without adding a test runtime dependency.
const filename = path.join(__dirname, "../src/lib/dailyQuestions.ts");
const compiled = ts.transpileModule(fs.readFileSync(filename, "utf8"), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
}).outputText;
const loaded = { exports: {} };
vm.runInThisContext(`(function(module, exports) { ${compiled}\n})`, { filename })(loaded, loaded.exports);
const {
  CHEMISTRY_QUESTIONS, DAILY_QUESTION_COUNT, emptyProgress, getStudyDate,
  shiftDate, getDailyQuestions, parseProgress, mergeProgress, recordAnswer,
  getDaySummary, getStreakSummary, dailyProgressKey, readDailyProgress, saveDailyProgress, LEGACY_DAILY_STORAGE_KEY,
} = loaded.exports;

function finishDay(progress, date, count = DAILY_QUESTION_COUNT) {
    return getDailyQuestions(date).slice(0, count).reduce((result, question) => recordAnswer(result, date, question.id, (question.correctAnswer + 1) % 4), progress);
}
test("question bank has unique IDs and four valid choices per question", () => {
    assert.equal(new Set(CHEMISTRY_QUESTIONS.map((q) => q.id)).size, CHEMISTRY_QUESTIONS.length);
    assert.equal(CHEMISTRY_QUESTIONS.length % DAILY_QUESTION_COUNT, 0);
    for (const question of CHEMISTRY_QUESTIONS) {
        assert.equal(question.options.length, 4);
        assert.equal(new Set(question.options).size, 4);
        assert.ok(Number.isInteger(question.correctAnswer) && question.correctAnswer >= 0 && question.correctAnswer < 4);
        assert.ok(question.prompt && question.topic && question.explanation);
    }
});
test("the Vietnamese day changes exactly at 17:00 UTC, independently of host timezone", () => {
    assert.equal(getStudyDate(new Date("2026-12-31T16:59:59.999Z")), "2026-12-31");
    assert.equal(getStudyDate(new Date("2026-12-31T17:00:00.000Z")), "2027-01-01");
});

test("all exercises are four-choice equations with balanced correct answers", () => {
    for (const question of CHEMISTRY_QUESTIONS) {
        assert.ok(["products", "balance"].includes(question.kind));
        assert.ok(question.prompt.includes("→"));
        const { left, right } = equationAtomCounts(question.equation);
        assert.deepEqual(left, right, question.id);
        if (question.kind === "products") {
            assert.equal(question.equation.split("→")[1].trim(), question.options[question.correctAnswer]);
        } else {
            const selected = question.options[question.correctAnswer].split(",").map(Number);
            const gcd = (a, b) => b ? gcd(b, a % b) : a;
            assert.ok(selected.every((coefficient) => Number.isInteger(coefficient) && coefficient >= 1));
            assert.equal(selected.reduce(gcd), 1, question.id + " uses smallest coefficients");
            const equationCoefficients = question.equation.split(/[→+]/).map((term) => Number(term.trim().match(/^\d+/)?.[0] ?? 1));
            assert.deepEqual(selected, equationCoefficients, question.id);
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
test("adjacent days have no repeats and a rotation visits the entire bank", () => {
    const seen = new Set();
    let previous = [];
    for (let offset = 0; offset < CHEMISTRY_QUESTIONS.length / 5; offset++) {
        const ids = getDailyQuestions(shiftDate("2026-12-28", offset)).map((q) => q.id);
        assert.ok(ids.every((id) => !previous.includes(id)));
        ids.forEach((id) => seen.add(id));
        previous = ids;
    }
    assert.equal(seen.size, CHEMISTRY_QUESTIONS.length);
    const next = getDailyQuestions(shiftDate("2026-12-28", CHEMISTRY_QUESTIONS.length / 5));
    assert.ok(next.every((q) => !previous.includes(q.id)));
});
test("four answers do not complete a day or earn a streak", () => {
    const progress = finishDay(emptyProgress(), "2026-12-18", 4);
    assert.deepEqual(getDaySummary(progress, "2026-12-18"), { answered: 4, correct: 0, completed: false });
    assert.equal(getStreakSummary(progress, "2026-12-18").current, 0);
});
test("five answers complete a day even if all are incorrect", () => {
    const progress = finishDay(emptyProgress(), "2026-12-18");
    assert.deepEqual(getDaySummary(progress, "2026-12-18"), { answered: 5, correct: 0, completed: true });
    assert.equal(getStreakSummary(progress, "2026-12-18").current, 1);
});
test("answers cannot be changed and the same day cannot count twice", () => {
    const date = "2026-12-18";
    const progress = finishDay(emptyProgress(), date);
    const question = getDailyQuestions(date)[0];
    assert.strictEqual(recordAnswer(progress, date, question.id, question.correctAnswer), progress);
    const repeated = finishDay(progress, date);
    assert.equal(getStreakSummary(repeated, date).current, 1);
    assert.equal(getStreakSummary(repeated, date).completedDates.length, 1);
});
test("invalid choices and questions outside today's set are rejected", () => {
    const progress = emptyProgress();
    const date = "2026-12-18";
    const question = getDailyQuestions(date)[0];
    for (const choice of [-1, 4, 1.5, NaN, "1", null]) {
        assert.strictEqual(recordAnswer(progress, date, question.id, choice), progress);
    }
    const other = CHEMISTRY_QUESTIONS.find((q) => !getDailyQuestions(date).includes(q));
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
    const progress = finishDay(finishDay(emptyProgress(), "2026-12-17"), "2026-12-18", 4);
    assert.equal(getStreakSummary(progress, "2026-12-18").current, 1);
    assert.equal(getDaySummary(progress, "2026-12-18").completed, false);
});
test("a missed day breaks the current streak but retains the personal best", () => {
    let progress = finishDay(finishDay(emptyProgress(), "2026-12-15"), "2026-12-16");
    assert.equal(getStreakSummary(progress, "2026-12-18").current, 0);
    progress = finishDay(progress, "2026-12-18");
    assert.equal(getStreakSummary(progress, "2026-12-18").current, 1);
    assert.equal(getStreakSummary(progress, "2026-12-18").longest, 2);
});
test("future records cannot earn today's streak or inflate its best", () => {
    const progress = finishDay(finishDay(emptyProgress(), "2026-12-19"), "2026-12-20");
    assert.deepEqual(getStreakSummary(progress, "2026-12-18"), { current: 0, longest: 0, completedDates: [] });
});
test("saved partial progress and completions survive serialization", () => {
    const progress = finishDay(finishDay(emptyProgress(), "2026-12-17"), "2026-12-18", 2);
    const restored = parseProgress(JSON.stringify(progress));
    assert.deepEqual(restored, progress);
    assert.equal(getDaySummary(restored, "2026-12-18").answered, 2);
    assert.equal(getStreakSummary(restored, "2026-12-18").current, 1);
});
test("corrupted storage, unsupported versions, and malformed answers are safe", () => {
    for (const value of [null, "", "{bad-json", "null", "[]", '{"version":2,"days":{}}']) {
        assert.deepEqual(parseProgress(value), emptyProgress());
    }
    const date = "2026-12-18";
    const questions = getDailyQuestions(date);
    const progress = parseProgress(JSON.stringify({ version: 1, days: {
            "2026-02-30": {}, "__proto__": {}, [date]: {
                [questions[0].id]: -1, [questions[1].id]: "0", [questions[2].id]: 4,
                [questions[3].id]: null, [questions[4].id]: 2, unknown: 0,
            },
        } }));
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
    const storage = { getItem: (key) => records.get(key) ?? null, setItem: (key, value) => { records.set(key, value); } };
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
    const storage = { getItem: (key) => records.get(key) ?? null, setItem: (key, value) => { records.set(key, value); } };
    const legacy = finishDay(emptyProgress(), "2026-12-17");
    records.set(LEGACY_DAILY_STORAGE_KEY, JSON.stringify(legacy));
    assert.deepEqual(readDailyProgress(storage, "guest"), legacy);
    assert.deepEqual(readDailyProgress(storage, "alice"), emptyProgress());
    const latest = finishDay(emptyProgress(), "2026-12-18", 2);
    saveDailyProgress(storage, "guest", latest);
    assert.deepEqual(readDailyProgress(storage, "guest"), latest);
});

test("replacing the general bank preserves earned streaks without reusing old choices", () => {
    const oldAnswers = { "molar-water": 0, rusting: 1, "identify-base": 2, "covalent-hydrogen": 3, "calcium-carbonate": 0 };
    const migrated = parseProgress(JSON.stringify({ version: 1, days: { "2026-12-17": oldAnswers } }));
    assert.equal(getStreakSummary(migrated, "2026-12-18").current, 1);
    assert.equal(getDaySummary(migrated, "2026-12-17").answered, 0);
    const continued = finishDay(mergeProgress(emptyProgress(), migrated), "2026-12-18");
    const restored = parseProgress(JSON.stringify(continued));
    assert.equal(getStreakSummary(restored, "2026-12-18").current, 2);
    assert.equal(getStreakSummary(restored, "2026-12-18").longest, 2);
});

test("partial or invalid old answers cannot migrate a completed day", () => {
    const oldAnswers = { "molar-water": 0, rusting: 1, "identify-base": 2, "covalent-hydrogen": 3 };
    for (const extra of [{}, { "calcium-carbonate": 4 }, { "calcium-carbonate": "0" }]) {
        const progress = parseProgress(JSON.stringify({ version: 1, days: { "2026-12-17": { ...oldAnswers, ...extra } } }));
        assert.equal(getStreakSummary(progress, "2026-12-18").current, 0);
    }
});
