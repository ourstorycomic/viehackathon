const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const ts = require("typescript");
const { equationAtomCounts } = require("./chemistry-equations.cjs");
const cache = new Map();
function load(name) {
  const filename = path.resolve(__dirname, "../src/lib", name);
  if (cache.has(filename)) return cache.get(filename).exports;
  const mod = { exports: {} };
  cache.set(filename, mod);
  const compiled = ts.transpileModule(fs.readFileSync(filename, "utf8"), {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
    },
  }).outputText;
  const localRequire = (name) =>
    name.startsWith(".")
      ? load(path.resolve(path.dirname(filename), name + ".ts"))
      : require(name);
  vm.runInThisContext(`(function(module,exports,require){${compiled}\n})`, {
    filename,
  })(mod, mod.exports, localRequire);
  return mod.exports;
}
const {
  missions,
  getMission,
  missionReaction,
  isAttemptInput,
  assessAttempt,
  learningSummary,
} = load("learning.ts");
function input(missionId = "blue-mystery", overrides = {}) {
  const m = getMission(missionId);
  return {
    id: require("node:crypto").randomUUID(),
    missionId,
    prediction: m.answer,
    confidence: 75,
    transfer: m.transfer.answer,
    transferConfidence: 75,
    explanation: "The observation supports my revised explanation.",
    locale: "en",
    ...overrides,
  };
}

test("all six bilingual missions have balanced recorded chemistry or an explicit no-reaction result", () => {
  assert.equal(missions.length, 6);
  assert.equal(new Set(missions.map((m) => m.id)).size, 6);
  for (const m of missions) {
    const result = missionReaction(m);
    assert.ok(result);
    assert.ok(["recorded", "no-reaction"].includes(result.status), m.id);
    assert.equal(m.options.length, 4);
    assert.equal(m.transfer.options.length, 4);
    for (const content of [
      m.title,
      m.subtitle,
      m.question,
      m.observation,
      m.explanation,
      m.reflect,
      m.hint,
      ...m.options,
      m.transfer.question,
      m.transfer.explanation,
      ...m.transfer.options,
    ])
      assert.ok(content.en.trim() && content.vi.trim(), m.id);
    if (result.status === "recorded") {
      const { left, right } = equationAtomCounts(result.equation);
      assert.deepEqual(left, right, m.id);
    }
    assert.ok(m.answer >= 0 && m.answer < 4);
    assert.ok(m.transfer.answer >= 0 && m.transfer.answer < 4);
  }
});
test("validation rejects malformed evidence instead of coercing values", () => {
  assert.equal(isAttemptInput(input()), true);
  for (const invalid of [
    null,
    [],
    {},
    input("blue-mystery", { prediction: "0" }),
    input("blue-mystery", { transfer: 4 }),
    input("blue-mystery", { confidence: NaN }),
    input("blue-mystery", { confidence: 101 }),
    input("blue-mystery", { transferConfidence: 0 }),
    input("blue-mystery", { explanation: "short" }),
    input("blue-mystery", { explanation: "x".repeat(2001) }),
    input("blue-mystery", { locale: "fr" }),
    input("blue-mystery", { id: "../../other-user" }),
    { ...input(), missionId: "fake" },
  ])
    assert.equal(isAttemptInput(invalid), false);
});
test("a wrong prediction followed by a correct transfer check records growth without changing the original prediction", () => {
  const original = input("blue-mystery", {
    prediction: 1,
    confidence: 100,
    transferConfidence: 100,
  });
  const result = assessAttempt(original, new Date("2026-12-18T12:00:00Z"));
  assert.equal(result.predictionCorrect, false);
  assert.equal(result.transferCorrect, true);
  assert.equal(result.insight, "growing");
  assert.equal(result.prediction, 1);
  assert.equal(result.calibration, 50);
  assert.equal(result.createdAt, "2026-12-18T12:00:00.000Z");
});
test("confidence mismatch is identified without awarding fabricated mastery", () => {
  const result = assessAttempt(
    input("blue-mystery", {
      prediction: 1,
      transfer: 0,
      confidence: 100,
      transferConfidence: 100,
    }),
  );
  assert.equal(result.insight, "reconsider");
  assert.equal(result.calibration, 0);
  assert.equal(result.transferCorrect, false);
});
test("the latest attempt replaces older evidence and a retake cannot inflate mission totals", () => {
  const earlier = assessAttempt(input(), new Date("2026-12-17"));
  const later = assessAttempt(
    input("blue-mystery", { transfer: 0 }),
    new Date("2026-12-18"),
  );
  const summary = learningSummary([earlier, later]);
  assert.equal(summary.completed, 1);
  assert.equal(summary.applied, 0);
  assert.equal(summary.next.id, "silver-lining");
  assert.equal(summary.focus.id, "blue-mystery");
});
test("new learners get a clear starting point and completed learners get a valid next mission", () => {
  assert.equal(learningSummary([]).next.id, "blue-mystery");
  assert.equal(learningSummary([]).calibration, null);
  const summary = learningSummary(
    missions.map((m) => assessAttempt(input(m.id))),
  );
  assert.equal(summary.completed, 6);
  assert.equal(summary.applied, 6);
  assert.ok(getMission(summary.next.id));
});
