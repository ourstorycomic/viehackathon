# Daily Question — chemistry/bench adapter

This variant is based on `feat/chemistry` at `4118d8a`. Open `/daily-question`
or use the lab toolbar's **Daily Question** link.

The quiz offers five simple, single-answer multiple-choice equation questions
per day. Each question has four options (A–D): either choose the reaction
products or the smallest whole-number balancing coefficients. It checks each answer with an
explanation, and records one streak day after all five questions are answered.
Question sets change at midnight in `Asia/Ho_Chi_Minh`. A missed day breaks the
current streak; the personal best and seven-day history are retained.

The bank has 40 basic equation questions in an eight-day rotation without overlap
between adjacent days. Explanations show the balanced equation. No free-text
answers or calculations with moles, concentrations, atomic structure, or
oxidation numbers are required. Keep IDs and option order stable for saved answers.

Completed days from the earlier general-question bank are preserved for streaks.
Old partial answers do not answer questions in the new equation bank.

## Branch compatibility

- The quiz modules remain independent of the reaction engine and application
  authentication so they can be reused in the shared application. The chemistry
  branch has no authentication or shared workspace navbar, so it uses guest
  history and the existing `LabBench` toolbar.
- The reaction engine, chemistry API, catalog, experiments, and their tests are
  unchanged. Daily questions do not call or replace `@/lib/chemistry`.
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

This implementation is maintained on `feat/daily-question-chemistry` in PR #4.
The earlier SimLab view handoff predates the simplified question bank.
