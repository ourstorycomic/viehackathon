import assert from "node:assert/strict";
import {
  finishGuide,
  guideProgressKey,
  migrateLegacyGuides,
  readGuideProgress,
  type GuideStorage,
} from "../src/lib/guideProgress";
import {
  guides,
  dashboardGuides,
  physicsPracticeGuides,
} from "../src/lib/guideCatalog";
import { PHYSICS_2D_LESSONS } from "../src/lib/physics2dCatalog";

const data = new Map<string, string>();
const storage = (): GuideStorage => ({
  getItem: (key) => data.get(key) ?? null,
  setItem: (key, value) => {
    data.set(key, value);
  },
});
assert.equal(readGuideProgress(storage(), "alice", "home"), null);
assert.equal(
  data.size,
  0,
  "reading/opening an unseen guide never marks it finished",
);
for (const outcome of ["completed", "skipped"] as const) {
  finishGuide(storage(), "alice", outcome, outcome, 12345);
  assert.deepEqual(
    readGuideProgress(storage(), "alice", outcome),
    { outcome, finishedAt: 12345 },
    "new storage adapter after page recreation still reads terminal outcome",
  );
  assert.equal(
    readGuideProgress(storage(), "bob", outcome),
    null,
    "another account still gets its own guide",
  );
  assert.equal(
    readGuideProgress(storage(), "guest", outcome),
    null,
    "guest state stays separate from signed-in state",
  );
}
finishGuide(storage(), "alice", "chemistry", "skipped");
assert.equal(
  readGuideProgress(storage(), "alice", "biology-cell"),
  null,
  "dismissing one subject does not hide a different subject",
);
finishGuide(storage(), "guest", "home", "completed");
assert.equal(readGuideProgress(storage(), "bob", "home"), null);
data.set(
  guideProgressKey("alice", "bad"),
  '{"outcome":"opened","finishedAt":3}',
);
assert.equal(readGuideProgress(storage(), "alice", "bad"), null);
data.set(guideProgressKey("alice", "bad"), "broken-json");
assert.equal(readGuideProgress(storage(), "alice", "bad"), null);
assert.notEqual(
  guideProgressKey("a:b", "c"),
  guideProgressKey("a", "b:c"),
  "ids cannot collide at the separator",
);
const blocked: GuideStorage = {
  getItem: () => {
    throw new Error("blocked");
  },
  setItem: () => {
    throw new Error("full");
  },
};
assert.equal(readGuideProgress(blocked, "alice", "home"), null);
assert.doesNotThrow(() => finishGuide(blocked, "alice", "home", "skipped"));

data.set("simlab-biology-tour", "1");
data.set("simlab_walkthrough_done", JSON.stringify({ legacyStudent: true }));
migrateLegacyGuides(storage(), "legacyStudent");
for (const id of ["biology-cell", "biology-human", "biology-organs"])
  assert.equal(
    readGuideProgress(storage(), "legacyStudent", id)?.outcome,
    "skipped",
  );
assert.equal(
  readGuideProgress(storage(), "legacyStudent", "chemistry")?.outcome,
  "completed",
);
migrateLegacyGuides(storage(), "newStudent");
assert.equal(
  readGuideProgress(storage(), "newStudent", "biology-cell"),
  null,
  "old browser-wide flag belongs only to the migrated account",
);
finishGuide(storage(), "legacyStudent", "biology-cell", "completed", 99);
migrateLegacyGuides(storage(), "legacyStudent");
assert.equal(
  readGuideProgress(storage(), "legacyStudent", "biology-cell")?.finishedAt,
  99,
  "migration never overwrites an explicit new outcome",
);

const allGuides = [
  ...Object.values(guides),
  ...Object.values(dashboardGuides),
  ...Object.values(physicsPracticeGuides),
];
assert.equal(
  new Set(allGuides.map((guide) => guide.id)).size,
  allGuides.length,
  "every area has a separate stable guide id",
);
for (const lesson of PHYSICS_2D_LESSONS)
  assert.ok(physicsPracticeGuides[lesson.id]?.steps.length >= 3);
for (const guide of allGuides) {
  assert.ok(guide.steps.length >= 2, guide.id);
  for (const step of guide.steps)
    assert.ok(step.target && step.title && step.description);
}
assert.equal(
  guides.gamePlay.auto,
  false,
  "timed play never starts an automatic tour",
);
console.log(
  `PASS ${allGuides.length} guides: all physics lessons, major pages and role-specific classroom sections`,
);
console.log(
  "PASS completed/skipped survive page recreation, account/guest/section isolation, legacy migration, corrupt and blocked storage",
);
