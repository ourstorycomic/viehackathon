# Daily exam and streak

The study desk shows a daily-exam card with current streak and today's answered count. The exam is also reachable through the studio navigation and the existing Daily Question button in the open lab.

## Daily variation

A random device profile seed is saved once. A reproducible shuffled deck chooses five different recorded reaction setups per day; consecutive days use distinct setups. Question types mix products, balancing, evidence reasoning, and mole ratios. Numerical amounts vary in the ratio questions. Options are independently shuffled, and the saved question ID includes its option permutation.

The packet is saved before answering. Reloading or reopening the exam does not reroll the day's work. The schedule uses midnight in Asia/Ho_Chi_Minh (UTC+7), displayed beside the date.

Only recorded chemistry is used. Mole-ratio questions scale actual equation coefficients, state complete conversion and excess other reactants, and include worked explanations. Evidence questions do not invent observations.

## Progress compatibility

Progress remains under `simlab:daily-questions:v1:guest` for compatibility. Optional `seed` and `forms` fields preserve the personal variant and exact packet. Answers are locked on submission. The older API packet is recognized and restored before any new seed is assigned, keeping both partial answers and completions. Earned days from older releases remain in `completedDays` even if an old definition becomes unavailable.

Completing all five earns the study day regardless of score. Yesterday's streak remains visible until today's work is complete; a missed day breaks the current run. Personal best and the last seven days remain available. This is self-study practice, not a supervised examination. Variation discourages position memorization; it is not an exam security guarantee.

## Guided lessons

Each new attempt shuffles prediction and transfer choices separately. Display letters refer to the current position. The authored choice index remains in the server attempt, so feedback, notebook history and scoring retain the correct meaning. Changing language or revisiting a locked prediction does not reshuffle it mid-attempt.

## Verification

Run `npm run test:daily` and `npm run test:e2e`. Tests exercise varied profiles and amounts, unique setups, stable reloads, option identity, old partial progress, earned streaks, midnight rollover, keyboard controls and mobile navigation.
