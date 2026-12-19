# VieHackathon

A chemistry workbook with six guided lessons, a virtual laboratory, and a personal notebook. Lessons are available in English and Vietnamese.

[Local setup](#local-setup) · [Vercel & Neon](docs/DEPLOYMENT.md) · [Demo script](docs/demo-script.md) · [Submission notes](docs/SUBMISSION.md) · [Tiếng Việt](docs/README.vi.md)

![VieHackathon chemistry workbook](docs/images/landing.png)

## Using the workbook

Each lesson has four parts:

1. **Predict.** Choose an outcome and record your confidence.
2. **Observe.** Run the model and inspect the observations, particle diagram, and equation.
3. **Explain.** Write an explanation. An optional tutor can offer feedback or a hint.
4. **Apply.** Answer a related question in another context.

The original prediction stays fixed once the experiment starts. The notebook stores it alongside the written explanation and follow-up answer. Students can review their work, print it, or export a JSON copy.

The landing page includes a zinc/copper comparison. Changing the metal keeps dilute HCl and room conditions fixed; both results come from the recorded chemistry engine.

## Lessons

| Lesson                  | Topic         | Reactants    |
| ----------------------- | ------------- | ------------ |
| A blue precipitate      | Precipitation | CuSO₄ + NaOH |
| Zinc and dilute acid    | Gas evolution | Zn + HCl     |
| Copper and dilute acid  | Reactivity    | Cu + HCl     |
| Carbonates and acid     | Gas evolution | CaCO₃ + HCl  |
| Silver chloride         | Precipitation | AgNO₃ + NaCl |
| Iron and copper sulfate | Displacement  | Fe + CuSO₄   |

The open laboratory provides the original chemical catalog, recorded reactions, reference videos, daily questions, and safety notices. Its dataset contains 196 reaction pairs and 14 heating cases. A missing record is displayed as unverified.

Selecting a pair automatically shows an inline explanation of the recorded observations, why the change happens, and the relevant conditions. Groq explains a server-selected reaction record; the equation and observed facts remain under the reaction engine's control. Results are reused for repeat selections. If AI is unavailable, the recorded reference stays visible with an inline retry. **Open lab analyst** is available for follow-up questions.

The **Daily exam** is visible on the study desk alongside the current streak. A device-specific seed creates five distinct reaction setups each day, with varied amounts and shuffled options. Saved packets remain fixed across reloads, and existing answers and earned streaks are preserved. The bank includes products, balancing, mole-ratio calculations and evidence questions. Guided lesson choices also shuffle per attempt while scoring continues to use the authored meaning.

Guided observations include a tilting reagent bottle, a continuous pour, droplets, surface ripples, and staged reaction changes. Illustrative pouring and gas cues start with the experiment button. **Sound on / Sound off** persists on the device; reduced-motion mode preserves a readable pouring pose and the same recorded result.

Filmed evidence is available after a guided observation and from the lab's searchable video library. The catalog includes **84 attributed Commons clips**, **two curated English publisher sources**, and SimLab's **109-entry multilingual source index**. English publisher sources appear first; the multilingual index is opt-in. The lab shows compact thumbnails, and a separate library provides search, filters, and pagination. These are source entries, not a count of distinct reactions. Pair matching is explicit, condition differences are labelled, and YouTube's player connects only after a learner requests it. Students are prompted to compare a visible detail with the model and identify unknown conditions.

See [video sources and demo production](docs/VIDEO.md) for provenance, limitations, and the reproducible recording/editing workflow.

![Lesson list](docs/images/studio.png)

## Local setup

Use Node.js 22 LTS, or Node.js 20.19 and above.

```bash
npm ci
```

Copy `.env.example` to `.env.local` and set the services you want to use:

```dotenv
GROQ_API_KEY=your_private_key
GROQ_MODEL=openai/gpt-oss-20b
DATABASE_URL=your_neon_connection_string
```

```bash
npm run db:migrate
npm run dev
```

Open [localhost:3000](http://localhost:3000).

Without a database URL, skip migration; notes are saved in the browser. Without a Groq key, the tutor shows a labeled lesson reference. Keys belong in the ignored `.env.local` file or Vercel environment settings.

| Route                | Page                                    |
| -------------------- | --------------------------------------- |
| `/`                  | Introduction and reaction comparison    |
| `/learn`             | Lesson list and progress                |
| `/learn/[missionId]` | Guided lesson                           |
| `/learn/notebook`    | Saved work, export, print, and deletion |
| `/lab`               | Open laboratory                         |
| `/about`             | Learning design and privacy             |

## Deployment

Connect a Neon PostgreSQL database to the Vercel project, configure the environment variables, run the migration, and redeploy. See [the deployment guide](docs/DEPLOYMENT.md).

The interface reports **Cloud connected** after a successful database read. Device-only and offline storage have separate status labels. The repository includes the integration; a live database still needs to be provisioned in the connected account.

## Implementation

The application uses Next.js 15, React, TypeScript, custom CSS/SVG, Groq, and Neon PostgreSQL.

- `src/lib/learning.ts`: bilingual lesson content, answer validation, results, and recommendations.
- `src/lib/reactions.ts`: condition-aware reaction lookup.
- `src/components/bond/`: introduction, lesson list, lesson flow, and notebook.
- `src/server/`: database access, guest sessions, request limits, and body validation.
- `src/app/api/coach/`: optional tutor feedback.
- `src/app/api/progress/`: notebook read, save, and delete operations.
- `database/001_initial.sql`: repeatable schema migration.

The tutor uses Groq with GPT-OSS 20B by default. The server selects the scientific reference and validates the structured response. Correctness of the authored questions is calculated separately. Written explanations are not automatically graded.

Database access uses parameterized SQL and a hash of an opaque HTTP-only guest cookie. Save retries return the original entry. Browser storage provides a local copy during connection failures. There is no account recovery or automatic access from another device.

## Checks

```bash
npm run typecheck
npm test
npm run build
npm run test:e2e
```

The suites cover chemistry consistency, question selection, saved progress, lesson validation, PostgreSQL queries, request validation, complete browser flows, keyboard controls, mobile layouts, and automated accessibility checks.

Browser tests use a separate local server by default. Set `BOND_TEST_URL` to use an existing local app. Live Groq checks are opt-in:

```powershell
$env:BOND_LIVE_AI = '1'
npm run test:e2e
```

The database suite runs the application's SQL in embedded PostgreSQL through PGlite. It does not require a production database. Local browser tests use installed Chrome; CI uses Chromium.

Run `npm run screenshots` against a running local app to refresh the images. The screenshots use a sample guest session.

## Data and scope

No name, school, or email is required. Choosing tutor feedback sends the current prediction and explanation to Groq; the interface explains this before the request. Tutor replies are not stored in the notebook database.

The simulations illustrate qualitative observations. They do not measure reaction rates or specify practical quantities. Experiments are virtual and should not be reproduced at home. Confidence alignment describes answers in this workbook; it is not a validated assessment. The prototype has not been evaluated in a classroom study.

## References and credits

The lesson structure follows [Predict–Observe–Explain](https://learningandteaching.anu.edu.au/resources/predict-observe-explain-activity/). Its representations draw on [Johnstone's triangle](https://edu.rsc.org/feature/improve-students-understanding-with-johnstones-triangle/4019740.article). Video credits and licenses are listed in [ATTRIBUTION.json](public/experiment-videos/ATTRIBUTION.json). Icons are from Lucide.

OpenAI Codex assisted with implementation and documentation. Runtime tutor feedback uses Groq. Development assistance and the actual project timeline should be disclosed in the hackathon submission.

See [verification notes](docs/VERIFICATION.md), [the recording script](docs/demo-script.md), and [submission notes](docs/SUBMISSION.md).
