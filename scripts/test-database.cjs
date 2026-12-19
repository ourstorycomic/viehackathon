const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const ts = require("typescript");
const { randomUUID } = require("node:crypto");
const { PGlite } = require("@electric-sql/pglite");
const pg = new PGlite();
const originalURL = process.env.DATABASE_URL;
process.env.DATABASE_URL = "postgresql://test-only/not-a-network-connection";

// Run the application's real tagged SQL against embedded PostgreSQL.
// Only the transport is replaced; no production database or network is used.
let selectedConnection;
const fakeNeon = (connection) => {
  selectedConnection = connection;
  return async (parts, ...values) => {
    const statement = parts.reduce(
      (sql, part, i) => sql + (i ? `$${i}` : "") + part,
      "",
    );
    return (await pg.query(statement, values)).rows;
  };
};
const loaded = new Map();
function serverModule(name) {
  const file = path.resolve(__dirname, "../src/server", name + ".ts");
  if (loaded.has(file)) return loaded.get(file).exports;
  const mod = { exports: {} };
  loaded.set(file, mod);
  const code = ts.transpileModule(fs.readFileSync(file, "utf8"), {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
    },
  }).outputText;
  const localRequire = (id) =>
    id === "@neondatabase/serverless"
      ? { neon: fakeNeon }
      : id.startsWith(".")
        ? serverModule(path.basename(id))
        : require(id);
  vm.runInThisContext(`(function(module,exports,require){${code}\n})`, {
    filename: file,
  })(mod, mod.exports, localRequire);
  return mod.exports;
}
const migration = fs.readFileSync(
  path.resolve(__dirname, "../database/001_initial.sql"),
  "utf8",
);
test.before(async () => {
  await pg.exec(migration);
});
test.after(async () => {
  await pg.close();
  if (originalURL === undefined) delete process.env.DATABASE_URL;
  else process.env.DATABASE_URL = originalURL;
});
const { database, saveAttempt, listAttempts, deleteAttempts } =
  serverModule("database");
const { allowRequest } = serverModule("limits");
const ownerA = "a".repeat(64),
  ownerB = "b".repeat(64);
const evidence = (id = randomUUID()) => ({
  id,
  missionId: "blue-mystery",
  createdAt: new Date().toISOString(),
  prediction: 1,
  confidence: 100,
  transfer: 1,
  transferConfidence: 75,
  explanation: "Dissolved ions form a new insoluble substance.",
  locale: "en",
  predictionCorrect: false,
  transferCorrect: true,
  calibration: 37,
  insight: "growing",
});

test("Neon accepts the project's Vercel connection prefix and preserves standard URL priority", () => {
  const names = [
    "DATABASE_URL",
    "VIEHACKATHON_DATABASE_URL",
    "POSTGRES_URL",
    "VIEHACKATHON_POSTGRES_URL",
  ];
  const original = Object.fromEntries(
    names.map((name) => [name, process.env[name]]),
  );
  try {
    for (const name of names) delete process.env[name];
    assert.equal(database(), null);
    process.env.VIEHACKATHON_DATABASE_URL = "postgresql://prefix-only/test";
    database();
    assert.equal(selectedConnection, "postgresql://prefix-only/test");
    process.env.DATABASE_URL = "postgresql://standard/test";
    database();
    assert.equal(selectedConnection, "postgresql://standard/test");
    delete process.env.DATABASE_URL;
    delete process.env.VIEHACKATHON_DATABASE_URL;
    process.env.VIEHACKATHON_POSTGRES_URL = "postgresql://legacy-prefix/test";
    database();
    assert.equal(selectedConnection, "postgresql://legacy-prefix/test");
    process.env.POSTGRES_URL = "postgresql://legacy-standard/test";
    database();
    assert.equal(selectedConnection, "postgresql://legacy-standard/test");
  } finally {
    for (const name of names) {
      if (original[name] === undefined) delete process.env[name];
      else process.env[name] = original[name];
    }
  }
});

test("the migration is repeatable and creates both indexed tables", async () => {
  await pg.exec(migration);
  const { rows } = await pg.query(
    "SELECT tablename FROM pg_tables WHERE schemaname = 'public'",
  );
  assert.deepEqual(rows.map((r) => r.tablename).sort(), [
    "bond_attempts",
    "bond_rate_limits",
  ]);
});
test("actual Postgres storage round-trips JSON and isolates two guest owners", async () => {
  const a = evidence();
  const b = evidence(a.id);
  await saveAttempt(ownerA, a);
  await saveAttempt(ownerB, b);
  assert.deepEqual(
    (await listAttempts(ownerA)).find((r) => r.id === a.id),
    a,
  );
  assert.equal((await listAttempts(ownerB)).length, 1);
  await deleteAttempts(ownerA);
  assert.equal((await listAttempts(ownerA)).length, 0);
  assert.equal((await listAttempts(ownerB)).length, 1);
});
test("a retried save preserves original evidence and timestamps", async () => {
  const original = evidence();
  await saveAttempt(ownerA, original);
  const retry = {
    ...original,
    explanation: "A changed retry must not overwrite evidence.",
    createdAt: "2100-01-01T00:00:00.000Z",
  };
  assert.deepEqual(await saveAttempt(ownerA, retry), original);
  assert.equal(
    (await listAttempts(ownerA)).filter((r) => r.id === original.id).length,
    1,
  );
});
test("parameterized notebook text cannot execute SQL", async () => {
  const original = evidence();
  original.explanation = "'); DROP TABLE bond_attempts; --";
  await saveAttempt(ownerA, original);
  assert.ok(
    (await listAttempts(ownerA)).some(
      (r) => r.explanation === original.explanation,
    ),
  );
});
test("database rate limits remain atomic under concurrent calls", async () => {
  const decisions = await Promise.all(
    Array.from({ length: 15 }, () => allowRequest("concurrent-test", 4)),
  );
  assert.equal(decisions.filter(Boolean).length, 4);
  assert.equal(
    (
      await pg.query(
        "SELECT hits FROM bond_rate_limits WHERE bucket = 'concurrent-test'",
      )
    ).rows[0].hits,
    4,
  );
});
