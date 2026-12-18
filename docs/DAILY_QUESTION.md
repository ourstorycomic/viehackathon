# Daily Question — chemistry API quizzes

This feature stays on `feat/daily-question-chemistry`. Open `/daily-question`
or use the lab toolbar's **Daily Question** link.

The quiz offers five simple, single-answer multiple-choice equation questions
per day. Each question has four options (A–D): either choose the reaction
products or the smallest whole-number balancing coefficients. It checks each answer with an
explanation, and records one streak day after all five questions are answered.
Question sets change at midnight in `Asia/Ho_Chi_Minh`. A missed day breaks the
current streak; the personal best and seven-day history are retained.

## Chemistry source

`src/lib/dailyQuestionBank.ts` builds its questions from `@/lib/chemistry` using
only `experiments`, `getExperimentById`, `getReaction`, `getHeatingReaction`, and
`getChemicalById`. There is no handwritten equation bank.

For every experiment, heating calls `getHeatingReaction(chemicalIds[0], mode)`.
Paired experiments call
`getReaction(chemicalIds[0], chemicalIds[1], context ?? mode)`.
Results must exist, have `status: "recorded"`, have neither `unverified: true`
nor `pendingConditions: true`, and contain neither `...` nor `…` in the equation.
Descriptive indicator relations are also skipped because they cannot provide
molecular formulas and integer balancing coefficients.

Each correct choice's value is the exact `result.equation`. Product choices
display the product side; coefficient choices display integers whose expansion
reproduces that same equation, including its catalyst, condition and state notation.
After an answer, the page renders the API's `result.equationHtml` unchanged.
All quiz copy is English.

Product distractors use formulas returned by catalog lookups. Recorded products
for the same reagent pair under the supported modes are excluded from those
distractors. Incorrect coefficient choices alter one coefficient; the correct
coefficients are read from the recorded result and are never recalculated into
a different equation.

The eligible questions rotate deterministically with five unique questions per
day. If fewer than five are available, the page shows an empty day, with no
invented fallback equation and no new completed day.

## Progress and stable IDs

Question IDs include the experiment, question type and a deterministic fingerprint
of the API definition and choices. Experiment list reordering does not change IDs
or option order. Saved answers only match the same definition and choices.
Changed definitions cannot silently regrade an old choice as a new question.

Completed days from earlier quiz releases are preserved for streaks. The migration
retains only their IDs, not their old equations. Old partial answers do not answer
questions in the new API bank. Completed days are saved separately so later API
availability changes cannot erase an earned streak.

## Branch compatibility

- The quiz uses the shared chemistry API and is independent of application
  authentication. The chemistry
  branch has no authentication or shared workspace navbar, so it uses guest
  history and the existing `LabBench` toolbar.
- The reaction engine, chemistry API, catalog, experiments and LabBench are
  unchanged by this correction. The chemistry test compiler now resolves the
  same `@/` import alias as the application.
- Progress is local to this browser under `simlab:daily-questions:v1:guest`.
  The earlier bench storage key is supported for guests. Clearing site data
  removes progress; there is no cross-device synchronization.
- No dependency is added. The test harness uses the existing TypeScript compiler.

## Validation

```sh
npm ci
npm run test:daily
npm run test:chemistry
npm run typecheck
npm run build
```

Tests cover API dispatch and filtering, exact equations and HTML, alternate-mode
distractors, integer coefficient expansion, empty days, stable IDs, old progress,
Vietnam midnight, one answer per question, and streak behavior.
