const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { after, test } = require("node:test");
const ts = require("typescript");
const { equationAtomCounts } = require("./chemistry-equations.cjs");
const sourceManifest = require("./fixtures/chemistry-source.json");

// Compile only the library modules. These checks do not need React or an API key.
const libraryDirectory = path.resolve(__dirname, "../src/lib");
const temporaryRoot = path.resolve(__dirname, "../.test-tmp");
fs.mkdirSync(temporaryRoot, { recursive: true });
const outputDirectory = fs.mkdtempSync(path.join(temporaryRoot, "chemistry-tests-"));
after(() => {
  const resolvedOutput = fs.realpathSync(outputDirectory);
  assert.equal(path.dirname(resolvedOutput), temporaryRoot);
  assert.ok(path.basename(resolvedOutput).startsWith("chemistry-tests-"));
  fs.rmSync(resolvedOutput, { recursive: true, force: true });
});

const files = fs.readdirSync(libraryDirectory)
  .filter((file) => file.endsWith(".ts"))
  .map((file) => path.join(libraryDirectory, file));
const program = ts.createProgram(files, {
  target: ts.ScriptTarget.ES2020,
  module: ts.ModuleKind.CommonJS,
  moduleResolution: ts.ModuleResolutionKind.Node10,
  baseUrl: path.resolve(__dirname, ".."),
  paths: { "@/*": ["src/*"] },
  strict: true,
  skipLibCheck: true,
  types: [],
  rootDir: libraryDirectory,
  outDir: outputDirectory,
  noEmitOnError: true,
});
const diagnostics = ts.getPreEmitDiagnostics(program);
if (diagnostics.length) {
  throw new Error(ts.formatDiagnosticsWithColorAndContext(diagnostics, {
    getCurrentDirectory: () => process.cwd(),
    getCanonicalFileName: (file) => file,
    getNewLine: () => "\n",
  }));
}
assert.equal(program.emit().emitSkipped, false, "Chemistry modules must compile");

const { labChemicals, getChemicalById } = require(path.join(outputDirectory, "chemicals.js"));
const {
  reactionEffectTypes,
  reactionGasLabels,
  isReactionEffectType,
  isReactionGas,
  reactionPresentation,
  channelActivity,
} = require(path.join(outputDirectory, "reactionPresentation.js"));
const { reactionDefinitions } = require(path.join(outputDirectory, "reactionData.js"));
const { heatingDefinitions } = require(path.join(outputDirectory, "heatingData.js"));
const { getReaction, getHeatingReaction, reactionModes } = require(path.join(outputDirectory, "reactions.js"));
const { formatEquationHtml, reactionPairKey } = require(path.join(outputDirectory, "equationFormat.js"));
const { experiments, getExperimentById } = require(path.join(outputDirectory, "experiments.js"));

test("catalog identifiers are unique and resolve to their own entries", () => {
  assert.equal(labChemicals.length, 137);
  assert.equal(new Set(labChemicals.map((chemical) => chemical.id)).size, labChemicals.length);
  for (const chemical of labChemicals) {
    assert.ok(chemical.id.trim(), "Every chemical needs an identifier");
    assert.equal(getChemicalById(chemical.id), chemical);
  }
  for (const id of ["", "not-a-chemical", "constructor", "__proto__"]) {
    assert.equal(getChemicalById(id), undefined);
  }
});

test("the nine approved additions have traceable formulas and safety flags", () => {
  const additions = labChemicals.filter((chemical) => chemical.catalogOrigin === "approved-extension");
  assert.deepEqual(additions.map((chemical) => chemical.id), [
    "nahco3", "k2co3", "nh4no3", "nh4_2so4", "na2s2o3",
    "na2so3", "na3po4", "mgco3", "urea",
  ]);
  for (const chemical of additions) {
    assert.match(chemical.sourceUrl, /^https:\/\/pubchem\.ncbi\.nlm\.nih\.gov\/compound\/\d+$/);
    assert.equal(chemical.state, "solid");
  }
  assert.equal(getChemicalById("nh4no3").hazard, true);
  assert.ok(!getChemicalById("nh4no3").flammable);
  assert.equal(getChemicalById("na3po4").corrosive, true);
});

test("catalog entries expose names, formulas, states, and colors", () => {
  const states = new Set(["solid", "liquid", "aqueous", "gas"]);
  for (const chemical of labChemicals) {
    assert.ok(chemical.name.trim(), chemical.id);
    assert.ok(chemical.formula.trim(), chemical.id);
    assert.doesNotMatch(chemical.formula, /^(?:-|unknown|N\/A)$/i, chemical.id);
    assert.ok(states.has(chemical.state), chemical.id);
    assert.ok(chemical.color.trim(), chemical.id);
    assert.ok(chemical.liquidColor.trim(), chemical.id);
  }
});

test("litmus has an explicit mixture label rather than a fabricated formula", () => {
  const litmus = getChemicalById("quytim");
  assert.equal(litmus.formula, "Mixture");
  assert.equal(litmus.formulaKind, "mixture");
  assert.match(litmus.description, /not a molecular formula/);
});

test("the bench hazard flag preserves every source safety flag", () => {
  for (const chemical of labChemicals) {
    assert.equal(typeof chemical.hazard, "boolean", chemical.id);
    assert.equal(
      chemical.hazard,
      Boolean(chemical.hazardous || chemical.corrosive || chemical.toxic || chemical.flammable),
      chemical.id,
    );
  }
  assert.equal(getChemicalById("hcl").corrosive, true);
  assert.equal(getChemicalById("cuso4").toxic, true);
  assert.equal(getChemicalById("mg").flammable, true);
  assert.equal(getChemicalById("water").hazard, false);
});

test("the effect vocabulary contains exactly the nine assigned effects", () => {
  assert.deepEqual(reactionEffectTypes, [
    "bubbles", "plume", "flame", "sparks", "flash",
    "burst", "precipitate", "mix", "dissolve",
  ]);
  for (const effect of reactionEffectTypes) {
    assert.equal(isReactionEffectType(effect), true);
  }
});

test("gas labels preserve the ten assigned display formulas", () => {
  assert.deepEqual(reactionGasLabels, {
    h2: "H\u2082",
    co2: "CO\u2082",
    o2: "O\u2082",
    so2: "SO\u2082",
    no: "NO",
    no2: "NO\u2082",
    nh3: "NH\u2083",
    h2s: "H\u2082S",
    c2h2: "C\u2082H\u2082",
    cl2: "Cl\u2082",
  });
  for (const gas of Object.keys(reactionGasLabels)) {
    assert.equal(isReactionGas(gas), true);
  }
});

test("effect and gas guards reject invalid values and inherited keys", () => {
  for (const input of [null, undefined, "", "smoke", "constructor", "__proto__", "toString", 1, {}, []]) {
    assert.equal(isReactionEffectType(input), false);
    assert.equal(isReactionGas(input), false);
  }
});

test("all 196 source pairs and 14 heating cases have valid references and effects", () => {
  assert.equal(reactionDefinitions.length, 196);
  assert.equal(heatingDefinitions.length, 14);
  const pairKeys = reactionDefinitions.map((definition) => JSON.stringify([...definition.reactants].sort()));
  assert.equal(new Set(pairKeys).size, pairKeys.length);
  for (const definition of [...reactionDefinitions, ...heatingDefinitions]) {
    for (const id of [...(definition.reactants || [definition.chemicalId]), ...definition.products]) {
      assert.ok(getChemicalById(id), id);
      assert.notEqual(getChemicalById(id).catalogOrigin, "approved-extension", id);
    }
    assert.ok(definition.equation.trim());
    for (const effect of definition.effects) {
      assert.ok(isReactionEffectType(effect.type), definition.equation);
      assert.ok(Number.isFinite(effect.duration) && effect.duration > 0);
    }
  }
});

test("pair lookup is symmetric across every source pair and condition mode", () => {
  for (const { reactants: [left, right] } of reactionDefinitions) {
    for (const mode of reactionModes) {
      const result = getReaction(left, right, mode);
      assert.deepEqual(result, getReaction(right, left, mode), `${left}/${right}/${mode}`);
      assert.ok(result.equationHtml.trim());
      assert.ok(result.observations.length);
      assert.ok(Array.isArray(result.conditions));
    }
  }
});

test("the approved coefficient and reagent label corrections are retained", () => {
  assert.equal(getReaction("na2co3", "h2so4").equation, "Na\u2082CO\u2083 + H\u2082SO\u2084 \u2192 Na\u2082SO\u2084 + H\u2082O + CO\u2082\u2191");
  assert.match(getReaction("koh", "caco3").equation, /KOH/);
  assert.doesNotMatch(getReaction("koh", "caco3").equation, /NaOH/);
});

test("unknown data is distinct from a recorded absence of reaction", () => {
  assert.equal(getReaction("hcl", "cu").status, "no-reaction");
  assert.equal(getReaction("nahco3", "hcl").status, "unverified");
  assert.equal(getReaction("not-a-reagent", "water").unverified, true);
  assert.equal(getReaction(null, "hcl"), null);
  assert.equal(getReaction("hcl", undefined), null);
  for (const mode of ["invalid", "constructor", { heated: "yes" }, null]) {
    assert.equal(getReaction("al", "fe2o3", mode).unverified, true);
  }
  for (const [a, b] of [["fecl3", "kscn"], ["agno3", "glucose"]]) {
    const result = getReaction(a, b, "heated");
    assert.equal(result.unverified, true);
    assert.deepEqual(result.effects, []);
    assert.deepEqual(result.products, []);
  }
});

test("condition gates keep products and effects dormant until activation", () => {
  for (const mode of ["room", "heated", "concentrated", "ignited"]) {
    assert.equal(getReaction("cu", "h2so4", mode).pendingConditions, true);
  }
  assert.equal(getReaction("cu", "h2so4", "concentrated-heated").status, "recorded");
  assert.equal(getReaction("al", "fe2o3", "room").pendingConditions, true);
  assert.equal(getReaction("al", "fe2o3", "heated").pendingConditions, true);
  assert.equal(getReaction("al", "fe2o3", "ignited").status, "recorded");
  assert.equal(getReaction("h2", "cl2", "ignited").status, "recorded");
  assert.equal(getReaction("ch4", "o2", "room").pendingConditions, true);
  assert.equal(getReaction("ch4", "o2", "ignited").status, "recorded");
  assert.equal(getReaction("kclo3", "mno2", "room").pendingConditions, true);
  assert.equal(getReaction("kclo3", "mno2", "heated").status, "recorded");
  assert.equal(getReaction("feso4", "kmno4").pendingConditions, true);
  assert.equal(getReaction("feso4", "kmno4", { acidified: true }).status, "recorded");
  assert.equal(getReaction("protein", "cuso4").pendingConditions, true);
  assert.equal(getReaction("protein", "cuso4", { alkaline: true }).status, "recorded");
  for (const { reactants: [a, b] } of reactionDefinitions) {
    for (const mode of reactionModes) {
      const result = getReaction(a, b, mode);
      if (result.pendingConditions || result.unverified) {
        assert.deepEqual(result.effects, []);
        assert.deepEqual(result.products, []);
        assert.equal(result.heatChange, "none");
      }
    }
  }
});

test("nitric acid variants follow concentration without inventing other variants", () => {
  assert.ok(getReaction("cu", "hno3").products.includes("no"));
  assert.ok(!getReaction("cu", "hno3").products.includes("no2"));
  assert.ok(getReaction("cu", "hno3", "concentrated").products.includes("no2"));
  assert.equal(getReaction("fe", "hno3", "concentrated").unverified, true);
  assert.equal(getReaction("ag", "hno3", "room").pendingConditions, true);
  assert.equal(getReaction("ag", "hno3", "concentrated").status, "recorded");
  assert.ok(!getReaction("nh3", "hcl").effects.some((effect) => effect.type === "plume"));
  assert.ok(getReaction("nh3", "hcl", "concentrated").effects.some((effect) => effect.type === "plume"));
});

test("equation HTML is escaped and lookup results do not share mutable arrays", () => {
  const html = formatEquationHtml('<img src=x onerror="alert(1)"> & H2');
  assert.ok(!html.includes("<img"));
  assert.ok(html.includes("&lt;img"));
  assert.ok(html.includes("&amp;"));
  assert.equal(reactionPairKey("a|b", "c"), reactionPairKey("c", "a|b"));
  assert.notEqual(reactionPairKey("a|b", "c"), reactionPairKey("a", "b|c"));
  const result = getReaction("zn", "hcl");
  result.products.length = 0;
  result.conditions.push("mutated");
  result.effects[0].duration = -1;
  const next = getReaction("zn", "hcl");
  assert.ok(next.products.includes("h2"));
  assert.ok(!next.conditions.includes("mutated"));
  assert.ok(next.effects[0].duration > 0);
  assert.deepEqual(getReaction(getChemicalById("zn"), getChemicalById("hcl")), next);
});

test("heating lookup covers all fourteen source cases and rejects missing cases", () => {
  for (const definition of heatingDefinitions) {
    const result = getHeatingReaction(definition.chemicalId);
    assert.equal(result.status, "recorded", definition.chemicalId);
    assert.equal(result.equation, definition.equation);
    assert.ok(result.equationHtml);
    assert.ok(result.observations.length);
    assert.ok(result.conditions.length);
    assert.equal(getHeatingReaction(definition.chemicalId, "room").pendingConditions, true);
    assert.deepEqual(getHeatingReaction(getChemicalById(definition.chemicalId)), result);
  }
  for (const id of ["water", "nahco3", "not-a-reagent", null, undefined]) {
    assert.equal(getHeatingReaction(id), null);
  }
  assert.equal(getHeatingReaction("mg", "ignited").status, "recorded");
  assert.equal(getHeatingReaction("caco3", "ignited").pendingConditions, true);
  assert.equal(getHeatingReaction("caco3", "invalid").unverified, true);
  assert.equal(getHeatingReaction("h2o2").heatChange, "exothermic");
});

test("presentation uses finite valid channels for every pair, mode, and heating case", () => {
  const results = reactionDefinitions.flatMap(({ reactants: [a, b] }) => reactionModes.map((mode) => getReaction(a, b, mode)));
  results.push(...heatingDefinitions.map((definition) => getHeatingReaction(definition.chemicalId)));
  for (const result of results) {
    const view = reactionPresentation(result);
    assert.ok(Number.isFinite(view.durationMs) && view.durationMs >= 0);
    if (result.type === "none" || result.unverified || result.pendingConditions) assert.deepEqual(view.channels, []);
    for (const channel of view.channels) {
      assert.ok(isReactionEffectType(channel.kind));
      assert.ok(channel.durationMs > 0 && Number.isFinite(channel.durationMs));
      assert.ok(channel.delayMs >= 0 && Number.isFinite(channel.delayMs));
      assert.ok(channel.label.trim());
      assert.equal(channelActivity(channel, -1), 0);
      assert.equal(channelActivity(channel, view.durationMs), 0);
    }
  }
  assert.deepEqual(reactionPresentation(null).channels, []);
});

test("colorless gases, magnesium light, and ordinary crystals have distinct effects", () => {
  const no = reactionPresentation(getReaction("cu", "hno3"));
  assert.equal(no.gasIsColorless, true);
  assert.ok(no.gasLabel.includes("NO"));
  assert.ok(!no.channels.some((channel) => channel.kind === "plume"));
  const no2 = reactionPresentation(getReaction("cu", "hno3", "concentrated"));
  assert.equal(no2.gasIsColorless, false);
  assert.ok(no2.channels.some((channel) => channel.kind === "plume" && channel.color === "#a34f27"));
  const sulfur = reactionPresentation(getHeatingReaction("s"));
  assert.ok(!sulfur.channels.some((channel) => channel.kind === "plume" || channel.kind === "bubbles"));
  const magnesium = reactionPresentation(getHeatingReaction("mg"));
  assert.ok(magnesium.channels.some((channel) => channel.kind === "flame" && channel.color === "#f6f8ff"));
  assert.ok(magnesium.channels.some((channel) => channel.kind === "plume"));
  assert.ok(!magnesium.channels.some((channel) => channel.kind === "burst" || channel.kind === "bubbles"));
  const crystals = reactionPresentation(getReaction("pbno32", "ki"));
  assert.ok(crystals.channels.some((channel) => channel.kind === "precipitate"));
  assert.ok(!crystals.channels.some((channel) => channel.kind === "sparks" || channel.kind === "flash"));
  const pulse = reactionPresentation(getReaction("k", "water"));
  assert.ok(pulse.channels.some((channel) => channel.kind === "burst"));
  assert.ok(pulse.channels.filter((channel) => channel.kind === "burst").every((channel) => channel.durationMs <= 650));
});

test("channel activity handles delay, fade, and termination", () => {
  const channel = { kind: "bubbles", color: "#fff", intensity: "medium", durationMs: 2000, delayMs: 500, label: "Gas" };
  assert.equal(channelActivity(channel, 400), 0);
  assert.equal(channelActivity(channel, 500), 0);
  assert.equal(channelActivity(channel, 1000), 1);
  assert.ok(channelActivity(channel, 2400) > 0 && channelActivity(channel, 2400) < 1);
  assert.equal(channelActivity(channel, 2500), 0);
  assert.equal(channelActivity(channel, Infinity), 0);
});

test("all twenty-two chemistry lessons resolve to their declared equations and conditions", () => {
  assert.equal(experiments.length, 22);
  assert.equal(new Set(experiments.map((experiment) => experiment.id)).size, 22);
  for (const experiment of experiments) {
    assert.equal(experiment.subject, "chemistry");
    assert.equal(getExperimentById(experiment.id), experiment);
    assert.ok(experiment.name.trim() && experiment.description.trim() && experiment.expected.trim());
    assert.ok(experiment.equations.length && experiment.equations.every((equation) => equation.trim()));
    for (const id of experiment.chemicalIds) assert.ok(getChemicalById(id), id);
    assert.deepEqual(experiment.stepLabels, experiment.chemicalIds.map((id) => getChemicalById(id).formula));
    const result = experiment.heating
      ? getHeatingReaction(experiment.chemicalIds[0], experiment.context ?? experiment.mode)
      : getReaction(...experiment.chemicalIds, experiment.context ?? experiment.mode);
    assert.deepEqual(experiment.equations, [result.equation], experiment.id);
    assert.equal(experiment.status, result.status, experiment.id);
    assert.equal(result.pendingConditions, undefined, experiment.id);
  }
  assert.equal(getExperimentById("exp-fecl3-kscn").status, "unverified");
  assert.equal(getExperimentById("exp-cu-h2so4").mode, "concentrated-heated");
  assert.equal(getExperimentById("exp-feso4-kmno4").context.acidified, true);
  assert.equal(getExperimentById("unknown"), undefined);
});

test("the shared chemistry entry point exports the complete offline API", () => {
  const api = require(path.join(outputDirectory, "chemistry.js"));
  assert.equal(api.labChemicals, labChemicals);
  assert.equal(api.getChemicalById, getChemicalById);
  assert.equal(api.getReaction, getReaction);
  assert.equal(api.getHeatingReaction, getHeatingReaction);
  assert.equal(api.reactionPresentation, reactionPresentation);
  assert.equal(api.experiments, experiments);
  const reaction = api.getReaction("zn", "hcl");
  assert.ok(reaction.equationHtml);
  assert.ok(api.reactionPresentation(reaction).channels.length);
  assert.ok(api.getHeatingReaction("caco3").equationHtml);
});

test("catalog, reaction pairs, heating cases, and lessons preserve source membership", () => {
  assert.deepEqual(
    labChemicals.filter((chemical) => chemical.catalogOrigin !== "approved-extension").map((chemical) => chemical.id).sort(),
    sourceManifest.chemicalIds,
  );
  assert.deepEqual(
    reactionDefinitions.map((definition) => [...definition.reactants].sort().join("+")).sort(),
    sourceManifest.pairKeys,
  );
  assert.deepEqual(heatingDefinitions.map((definition) => definition.chemicalId).sort(), sourceManifest.heatingIds);
  assert.deepEqual(experiments.map((experiment) => experiment.id).sort(), sourceManifest.experimentIds);
  for (const id of sourceManifest.excludedIds) assert.equal(getChemicalById(id), undefined, id);
});

test("all 154 quantitative source equations conserve atoms", () => {
  const quantitative = [...reactionDefinitions, ...heatingDefinitions].filter((definition) =>
    definition.type !== "none" && !/\.\.\.|Protein|Litmus|Methyl orange|Phenolphthalein|Starch/.test(definition.equation));
  assert.equal(quantitative.length, 154);
  const equations = [...quantitative.map((definition) => definition.equation), getReaction("cu", "hno3").equation];
  for (const equation of equations) {
    const { left, right } = equationAtomCounts(equation);
    for (const symbol of new Set([...Object.keys(left), ...Object.keys(right)])) {
      assert.ok(Math.abs((left[symbol] || 0) - (right[symbol] || 0)) < 1e-8, `${symbol}: ${equation}`);
    }
  }
  // Control case: the original incorrect carbonate coefficient must fail.
  const { left, right } = equationAtomCounts("Na2CO3 + H2SO4 -> 2Na2SO4 + H2O + CO2".replace("->", "\u2192"));
  assert.notEqual(left.Na, right.Na);
});
