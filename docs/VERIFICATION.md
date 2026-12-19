# Verification record

Verification was performed on the local VieHackathon application. The report distinguishes local evidence from external deployment status.

Final result after daily-exam variation and lesson-choice shuffling: **75 logic/database/media tests and all 46 browser/API tests passed**, including live Groq checks in both languages. The production build and its TypeScript check passed. The latest browser run used the production build at `http://localhost:3000` and took approximately 1.5 minutes. Local document links were also checked during the visual revision.

## Automated checks

| Check                     | Scope                                                                                                                                                     |
| ------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| TypeScript                | App, routes, server modules, browser tests                                                                                                                |
| Chemistry suite           | 23 tests: catalog integrity, conditions, symmetry, effects, lessons, atom conservation                                                                    |
| Daily-question suite      | 37 tests: personal variants, preserved packets, deterministic selection, valid equations, progress, migration, streak behavior                                                                  |
| Learning suite            | 6 tests: bilingual lessons, evidence validation, confidence calculation, retakes, recommendations                                                         |
| Embedded PostgreSQL suite | 5 tests: repeatable migration, actual SQL round trips, owner isolation, idempotency, injection resistance, concurrent counters                            |
| Playwright suite          | Complete flows for all six missions, browser storage, reload/export, localization, keyboard, offline save, API validation, mobile overflow, accessibility |
| Media catalog             | 4 tests: source integrity, explicit pair matching, condition flags, trusted playback resolution                                                           |
| Live Groq                 | English and Vietnamese structured responses returned `source: groq`                                                                                       |
| Production build          | Next.js static pages, dynamic APIs, mission routes, metadata                                                                                              |
| Dependency audit          | No reported vulnerabilities after upgrading Next.js and overriding the vulnerable transitive PostCSS version                                              |

The PostgreSQL suite executes the application’s real tagged SQL against an in-memory PGlite PostgreSQL instance. The network driver is replaced for that suite; production Neon transport is not exercised without a configured account.

## Browser behavior verified

- A new visitor lands on the product introduction rather than the free lab.
- Direct entry to the lab has explicit Home, Lessons, and Notebook links, independent of browser history.
- Home works while the analyst contains a long response at 1440 × 900, 390 × 844, 320 × 568, and 390 × 480.
- Scrolling the lab preserves the navigation; Home → Lab → Home works with the analyst open.
- Experiments and Daily Question menus can close or navigate Home on desktop and 320px mobile; their controls remain below the navigation.
- The safety check can be cancelled or exited through Home on a 320 × 480 viewport.
- Standalone daily questions have a direct Home link on mobile.
- Prediction is required before observation; the observed result is required before explanation.
- Original prediction/confidence remain fixed after the experiment begins.
- Explanation is required before transfer; AI coaching remains optional.
- The displayed chemical equation comes from the recorded engine.
- Zinc/copper comparison keeps dilute HCl and room conditions fixed.
- A wrong original prediction can coexist with a correct transfer response.
- Notebook entries survive reload and can be exported as JSON.
- Offline saves remain on the device and do not claim cloud synchronization.
- Language preference survives reload; filtering and empty results work.
- Native radio controls support keyboard interaction.
- Defined pages fit 320 × 844 and 390 × 844 mobile viewports without horizontal overflow.
- Defined pages pass the configured automated WCAG A/AA checks. This is not a claim of comprehensive accessibility certification.
- Cross-origin mutations, invalid evidence, unsupported content type, and oversized coach bodies are rejected.
- Client-supplied scores, dates, and unrelated fields are not persisted by the progress API.

## Lab navigation regression

The earlier 18-test browser suite covered Lab → Lessons but missed a direct Lab → Home route. The new desktop navigation test failed against the previous production build because no Home link existed. After adding the shared workspace header and resizing overlays, all ten cases in [lab-navigation.spec.ts](../tests/lab-navigation.spec.ts) passed as part of the production run. Long analyst responses in these navigation cases are mocked to exercise layout; the separate bilingual Groq API test uses the live service.

## Automatic explanations and lesson effects

Browser checks verify that lab explanations appear without opening chat, remain within a 320px viewport, discard a delayed response for a previous pair, and offer an inline retry when unavailable. The live API check confirms a Groq response, server-supplied observations and conditions, refusal of unknown chemicals/conditions and cross-origin requests, and reuse of the result for a repeat pair. The application does not claim to have watched reference footage.

Lesson checks measure nonzero audio samples at the Web Audio output, verify silence after muting and during a muted replay, observe the bottle transform and pour stream during a run, and confirm the same observation in reduced-motion mode. These checks establish playback signal and controls; perceived loudness still depends on the user's device volume. The sound cues are illustrative, not measurements of the reaction.

## Reaction-video checks

Six reaction-video browser cases verify local video metadata and actual playback, lazy YouTube loading, source links, condition notices, English-first source selection, real thumbnail decoding, a separate paginated library, search on mobile, and recovery when a local clip fails. YouTube embedding is stubbed for the consent/loading test; this does not claim that every publisher video currently embeds or plays. All 111 online entries pass metadata validation, and all 84 local files exist.

The final mobile run also caught and corrected navigation overflow caused by the longer project name.

## Daily exam and choice variation

The final browser run covers discovery from the study desk, a fixed paper after reload, submitted-answer retention, four answers not earning a completed day, completion over two study dates, a continuing streak, different profile seeds, mobile navigation, and grading by authored meaning after lesson options shuffle. The unit suite also checks unique reaction setups, every numerical mole-ratio variant, restored legacy packets, and progress when a profile seed changes.

## Demo export verification

The English submission edit is approximately 2:13 and the full walkthrough approximately 5:44, with 12 and 20 chapters respectively. Both final MP4s decode completely as H.264/AAC, 1920 × 1080 at 30 fps. They include an original instrumental bed ducked beneath speech, captured application sound cues, short captions, paper reveals and brief animated chapter text. The daily-exam footage was recorded again after the final UI copy correction; its four focused browser regressions passed against the new production build.

The earlier export lost audio samples during per-scene loudness processing. The editor now uses static gain and explicit sample counts, and verifies the full audio duration. Cross-correlation matches every narration stem against both completed mixes, with maximum measured placement error below 0.023 seconds across all 32 chapters. Caption timing uses the synthesis word boundaries; independent final-mix transcription checks all 72 submission phrases. The median phrase starts 0.077 seconds before its estimated spoken onset; none starts more than 0.3 seconds late. ASR intervals that absorb a preceding pause are excluded from the phrase estimate. The generated timing reports record the measurements and file hashes. Packaging checks those hashes and ZIP integrity.

See [the video workflow](VIDEO.md) for reproducible commands. These are local recordings with sample learner responses. They have not been uploaded to YouTube.

## Screenshots

[`docs/images`](images/) contains actual local app captures from a sample guest learning session. The screenshot script uses its own isolated browser profile. It does not access real student data or expose API credentials.

## External status & limits

No Neon account connection or Vercel deployment has been verified in this implementation session. The integration, migration, deployment instructions, and tests are included; cloud provisioning and end-to-end production verification require the connected account or `DATABASE_URL`.

This prototype has not been evaluated in a classroom study. Confidence alignment is descriptive and transfer checks are short authored questions. The report makes no claims about educational effect size, user adoption, guaranteed factual correctness of LLM prose, or award outcomes.

Reproduce the checks using the commands in [README](../README.md#verification). The generated Playwright report and failure traces are local artifacts and are ignored by Git.
