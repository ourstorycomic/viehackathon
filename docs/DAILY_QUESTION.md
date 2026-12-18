# Daily Question — chemistry/bench adapter

This variant is based on `feat/chemistry` at `4118d8a`. Open `/daily-question`
or use the lab toolbar's **Daily Question** link.

The quiz offers five chemistry questions per day, checks each answer with an
explanation, and records one streak day after all five questions are answered.
Question sets change at midnight in `Asia/Ho_Chi_Minh`. A missed day breaks the
current streak; the personal best and seven-day history are retained.

The bank has 40 questions in an eight-day rotation without overlap between
adjacent days. Keep question IDs and choice order stable for saved answers.

## Branch compatibility

- `src/lib/dailyQuestions.ts`, `DailyQuestions.tsx`, and `useDailyQuestions.ts`
  are identical to the SimLab `feat/view` integration.
- Only `DailyQuestionScreen.tsx` and the navigation adapter differ. The chemistry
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

Use either this patch for a chemistry/bench-based application or the SimLab view
patch for the full application. They implement the same feature and should not
both be applied to one branch.
