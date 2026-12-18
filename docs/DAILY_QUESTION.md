# Daily Question

Daily Question lives at `/daily-question`. The shared `WorkspaceNavbar` exposes
the page from the subject labs and home page; `WorkspaceShell` exposes it from
student and teacher dashboards.

## Behavior

- Five unique chemistry questions per Vietnamese calendar day (`Asia/Ho_Chi_Minh`, UTC+7).
- Answers are checked individually and include explanations. Completing all five
  counts as a completed day, regardless of score. Repeating the day never adds
  another streak day.
- Consecutive completed days extend the current streak. Yesterday's streak remains
  active while today's questions are unfinished; a missed day breaks the streak.
  The longest streak and the recent seven-day history remain visible.
- The question set changes at midnight even if the page stays open. A submission
  made after midnight refreshes the question set rather than answering yesterday's
  question in the new day.
- The 40-question bank follows an eight-day rotation with no repeated question on
  adjacent days. Keep IDs and option order stable to preserve saved answers.

## Application integration

`src/lib/dailyQuestions.ts` is a framework-independent module. It has no dependency
on reaction lookup, AI, authentication, or a database. It does not replace the
chemistry catalog or the equation engine maintained by the chemistry branch.

`DailyQuestionScreen` uses the application's existing `getCurrentUser` and
`onDataChange` APIs. Remounting the quiz by person isolates in-memory answers when
logging in, switching accounts, or logging out. The existing storage adapter now
refreshes its session cache for cross-tab events as well; its regression test
covers cross-tab login and logout.

Progress is stored locally under
`simlab:daily-questions:v1:<encoded-user-id-or-guest>`. Guest history stays separate
from signed-in history. The earlier bench prototype's unscoped storage key is
read only for guests. Open tabs merge distinct answers for the same identity.
Storage errors fall back to memory and display a warning.

The daily-question streak is separate from the existing experiment/XP streak in
`UserProgress`: only five daily answers complete a daily-question day. No schema,
XP, leaderboard, or Supabase changes are required. Data stays in the current
browser and does not synchronize between devices. Clearing site storage removes
the local daily-question history.

## Files

| Area | Files |
| --- | --- |
| Route and styles | `src/app/daily-question/page.tsx`, `daily-question.css` |
| UI and persistence hook | `src/components/daily-question/` |
| Question bank, dates, scores, streaks, storage keys | `src/lib/dailyQuestions.ts` |
| Navigation | `src/components/workspace/WorkspaceNavbar.tsx`, `WorkspaceShell.tsx` |
| Shared session refresh | `src/lib/storage.ts` |
| Regression tests | `scripts/test-daily-questions.ts`, `scripts/test-auth-events.ts` |

## Validation

```sh
npm ci
npm run test:daily
npm run test:guides
npm run test:view
npm test
npm run typecheck
npm run build
```

For a browser check, open `/daily-question`, complete a question, reload, then
complete all five. Confirm the streak is one day after another reload. Check
guest/account separation, two open tabs, midnight rollover, blocked browser
storage, and a phone viewport.

The inherited MediaPipe regression checks require byte-exact runtime assets.
On Windows, use a clone with `core.autocrlf=false` to keep their pinned checksums
unchanged; translating the shipped JavaScript assets to CRLF changes their hashes.
