const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { after, test } = require("node:test");
const ts = require("typescript");

// Compile only the library modules. These checks do not need React or an API key.
const libraryDirectory = path.resolve(__dirname, "../src/lib");
const temporaryRoot = fs.realpathSync(os.tmpdir());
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
} = require(path.join(outputDirectory, "reactionPresentation.js"));
const { reactionDefinitions } = require(path.join(outputDirectory, "reactionData.js"));
const { heatingDefinitions } = require(path.join(outputDirectory, "heatingData.js"));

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
