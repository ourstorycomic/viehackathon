# Chemistry API

The chemistry branch owns reagent data, reaction lookup, presentation data, and
chemistry lessons. The common import is `@/lib/chemistry`. It has no dependency on
React, video playback, an AI endpoint, or `GROQ_API_KEY`.

## Basic use

```ts
import {
  labChemicals, getChemicalById, getReaction, getHeatingReaction,
  reactionPresentation, experiments,
} from "@/lib/chemistry";

const zinc = getChemicalById("zn");
const reaction = getReaction(zinc, "hcl", "room");
const view = reactionPresentation(reaction);
const heated = getHeatingReaction("caco3");
```

Lookups accept a catalog ID or an object containing `id`. Names are English;
legacy IDs such as `etanol`, `metyl_da`, and `quytim` remain unchanged. A missing
catalog ID returns `undefined` from `getChemicalById`.

`getReaction` returns `null` if a reagent has not been selected. Otherwise it
returns a `ReactionResult` with `equation`, escaped `equationHtml`, `products`,
English `observations`, `heatChange`, `conditions`, and `effects`.

| Status | Meaning | Effects and products |
| --- | --- | --- |
| `recorded` | A matching source equation is available for the supplied conditions | Available |
| `no-reaction` | The source explicitly records no reaction under the modeled conditions | Empty |
| `pending-conditions` | A recorded reaction needs additional conditions | Empty |
| `unverified` | Missing data, an unsupported condition variant, or an incomplete equation | Empty |

Missing data does not establish that the reagents cannot react. An incomplete
source equation remains visible with `unverified: true`; it must be labeled as
unverified by the consuming view. Pending results set `pendingConditions: true`.
`heatChange: "none"` means no heat change is modeled, rather than a measured zero
enthalpy change.

Product IDs preserve the catalog-backed products listed in the source. Some
source records omit a soluble product ID; the equation remains the full
quantitative expression where one is available. Indicator and polymer/complex
relations may be descriptive rather than balanced molecular equations.

## Conditions

The five modes are `room`, `heated`, `concentrated`, `concentrated-heated`, and
`ignited`. Mode selection is explicit; a heating mode does not imply ignition.

```ts
getReaction("cu", "h2so4", "concentrated-heated");
getReaction("cu", "hno3", "room"); // Dilute acid: initially colorless NO.
getReaction("cu", "hno3", "concentrated"); // NO2 variant.
getReaction("al", "fe2o3", "ignited");
getReaction("feso4", "kmno4", { acidified: true });
getReaction("protein", "cuso4", { alkaline: true });
```

An object context accepts `heated`, `concentrated`, `ignited`, `acidified`,
`alkaline`, and `catalysts`. Additional medium flags are reagent assumptions;
none is inferred from a mode. Esterification requires heating, concentration,
and `catalysts: ["h2so4"]`. Conditions remain visible in the returned result.

For concentrated nitric or sulfuric acid, only explicitly mapped variants are
enabled: Cu/HNO3, Cu/H2SO4, and Ag/HNO3. Other concentrated oxidizing-acid contexts
return unverified data rather than reusing a dilute-acid equation. The Ag/HNO3
source equation requires the concentrated mode; a dilute variant is not added.

`getHeatingReaction(id)` explicitly requests heating. Its optional second
argument can supply a mode/context. Room-temperature requests remain pending;
combustion cases can also use `ignited`. Combustion assumes oxygen from air, and
temperature requirements are retained in `conditions`. Unsupported heating
cases return `null`.

## Presentation

`reactionPresentation(result)` returns channels, total duration, gas labels,
gas color information, liquid/sediment colors, and a sound category. Channels use
exactly these nine kinds:

`bubbles`, `plume`, `flame`, `sparks`, `flash`, `burst`, `precipitate`, `mix`, `dissolve`.

Gas labels cover H2, CO2, O2, SO2, NO, NO2, NH3, H2S, C2H2, and Cl2 with Unicode
subscripts. Colorless gases do not create white smoke. Aerosols such as MgO are
separate from gas color. Dry reactions do not get liquid bubbles. Decorative
source sparkles/flash effects are suppressed without combustion or a pressure
pulse. Magnesium light does not imply an explosion.

Each `VisualChannel` exposes `kind`, `color`, `intensity`, `durationMs`, `delayMs`,
and an English `label`. Use `channelActivity(channel, elapsedMs)` for a shared
fade envelope that stops emissions after the channel deadline. An unknown,
pending, unverified, or recorded non-reaction produces no channels.

## Experiments and UI handoff

`experiments` contains 22 chemistry setups. Every entry has `equations`, reagent
IDs, formula labels, expected observations, a mode, optional medium context, and
a status. Equations are taken from the reaction API rather than maintained as
an independent set of strings.

```ts
const setup = experiments[0];
const settings = setup.context ?? setup.mode;
const result = setup.heating
  ? getHeatingReaction(setup.chemicalIds[0], settings)
  : getReaction(setup.chemicalIds[0], setup.chemicalIds[1], settings);
```

The bench and view owners should replace the temporary shelf list, local
`getReaction` placeholder, and temporary lesson list with these imports. They
must honor a setup's mode/context and show the returned status and conditions.
The existing UI placeholders are unchanged on this branch. No UI file is part
of the chemistry commits.

## Source, approved changes, and coverage

The source is [simlab at 3c1d2e1](https://github.com/ourstorycomic/simlab/tree/3c1d2e128ef7ee7c313632a71c014c8466393106).
The four reference files are `src/lib/chemicals.ts`, `reactions.ts`,
`reactionPresentation.ts`, and `experiments.ts`. Implementation code was written
for this repository; reaction facts were re-expressed as declarative records.

The source has 141 catalog entries. Removing its 13 physics/biology objects
leaves 128 reagents. The user approved nine catalog additions to reach the
assigned total of 137. Those additions have `catalogOrigin: "approved-extension"`
and `sourceUrl`; they do not introduce reaction or heating records.

| Approved addition | Formula | Reference |
| --- | --- | --- |
| Sodium bicarbonate | NaHCO3 | [PubChem 516892](https://pubchem.ncbi.nlm.nih.gov/compound/516892) |
| Potassium carbonate | K2CO3 | [PubChem 11430](https://pubchem.ncbi.nlm.nih.gov/compound/11430) |
| Ammonium nitrate | NH4NO3 | [PubChem 22985](https://pubchem.ncbi.nlm.nih.gov/compound/22985) |
| Ammonium sulfate | (NH4)2SO4 | [PubChem 6097028](https://pubchem.ncbi.nlm.nih.gov/compound/6097028) |
| Sodium thiosulfate, anhydrous | Na2S2O3 | [PubChem 24477](https://pubchem.ncbi.nlm.nih.gov/compound/24477) |
| Sodium sulfite, anhydrous | Na2SO3 | [PubChem 24437](https://pubchem.ncbi.nlm.nih.gov/compound/24437) |
| Trisodium phosphate, anhydrous | Na3PO4 | [PubChem 24243](https://pubchem.ncbi.nlm.nih.gov/compound/24243) |
| Magnesium carbonate, anhydrous | MgCO3 | [PubChem 11029](https://pubchem.ncbi.nlm.nih.gov/compound/11029) |
| Urea | CO(NH2)2 | [PubChem 1176](https://pubchem.ncbi.nlm.nih.gov/compound/1176) |

The user also approved the following corrections and uncertainty handling:

- Litmus uses `formula: "Mixture"`, `formulaKind: "mixture"`; this is an explicit
  display-label exception rather than a molecular formula.
- Na2CO3/H2SO4 forms one Na2SO4 unit, correcting the source coefficient of two.
- The KOH/CaCO3 non-reaction label names KOH instead of the source's NaOH typo.
- Heated H2O2 decomposition is exothermic. [Purdue's reaction enthalpy](https://chemed.chem.purdue.edu/demos/demosheets/22.13.html)
  supports the corrected sign.
- Incomplete FeCl3/KSCN and glucose/AgNO3 equations remain explicitly unverified.
- Unsupported concentrated-acid conditions do not reuse dilute-acid results.

Source membership is pinned in `scripts/fixtures/chemistry-source.json`: 128
source reagents, 196 pair records, 14 heating records, and 22 chemistry lessons.
Some records are descriptive or conditional; this count is not a claim that
every entry is a complete molecular equation under every condition.

## Validation

```sh
npm run test:chemistry
npm run typecheck
npm run build
```

The chemistry suite compiles library modules in isolation, verifies the exact
137-entry catalog and source membership, checks both input orders across five
modes, exercises condition gates and presentation lifetimes, and validates all
154 quantitative source equations plus the dilute Cu/HNO3 variant by atom count.
Descriptive indicator relations, recorded non-reactions, and incomplete equations
are explicitly excluded from atom-count validation.
