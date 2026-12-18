# SimLab · 2D Chemistry Lab

The project was imported from `simlab-main.zip`. The assigned lab features are implemented on the `feat/view` branch.

This handoff documents the six assigned features of the 2D chemistry lab.

## Getting started

Use Node.js 22 LTS or later and npm:

```sh
npm ci
npm run dev
```

Open the [2D chemistry lab](http://localhost:3000/lab). For example, visit `/lab?experiment=exp-cu-hno3`, then select room temperature or concentrated acid to compare NO and NO₂.

To enable AI analysis, add `GROQ_API_KEY` to `.env.local` and restart the server. If the key is missing or the service is unavailable, the analyst provides English guidance from simulation data and clearly identifies this fallback mode. The 2D lab does not require Supabase; the original project's account features require a separate Supabase configuration.

## Implemented features

| Feature | Main files | Behavior |
| --- | --- | --- |
| Three glassware types | `src/lib/glassware.ts`, `src/components/Beaker.tsx` | Test tube, beaker with a spout, and Erlenmeyer flask. Liquids are clipped to the vessel interior; solids, powders, and formulas render consistently. |
| Reaction effects | `ReactionEffects.tsx`, `ReactionVesselEffects.tsx` | Uses `reactionPresentation` and a shared start time. Effects respect delays and end times, and gas labels are not duplicated. |
| Five reaction conditions | `ReactionConditions.tsx`, `src/lib/reactionModes.ts` | Returns the selected mode and shares the condition mapping. `LabBench` calls the reaction engine. |
| Equation panel | `ReactionInfo.tsx`, `src/lib/equationMarkup.ts` | Renders `equationHtml`, observations, and heat changes. Only formatting markup is allowed; the results panel has its own CSS. |
| Wikimedia Commons videos | `ExperimentMedia.tsx`, `RealReactionVideoModal.tsx`, `VideoAttribution.tsx` | Reuses the 84 clips included in the ZIP. Displays authors, licenses, source links, and modification status. Preserves labels for different experimental conditions and related reference videos. |
| English lab analyst | `LabAITutorWidget.tsx`, `FormattedAIMessage.tsx`, `src/app/api/analyze/route.ts` | Analyses the selected chemicals and conditions. The server recomputes the reaction from chemical IDs; equations come directly from the engine, separately from AI responses. |

Components listed without a full path are under `src/components/`. The reaction engine in `src/lib/reactions.ts` and the shared interface CSS files included in the ZIP remain unchanged.

## Chemistry references

- [Chemical reaction reference](HUONG_DAN_PHAN_UNG_HOA_HOC.md)
- [Reaction effects and video notes](docs/REACTION_EFFECTS_UPDATE.md)
- [Reaction video coverage](docs/REACTION_MEDIA_COVERAGE.md)

## Validation

```sh
npm run typecheck
npm run lint
npm test
npm run test:view
npm run build
```

`test:view` checks all five condition modes, equation markup, attribution for the 84 clips, API input validation, protection against client or AI equation overrides, and English guidance when AI is unavailable. `test:reactions` checks 182 chemical pairs under five conditions and verifies the integrity of the video assets included in the ZIP.
