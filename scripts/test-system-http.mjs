import assert from "node:assert/strict";

const base = "http://127.0.0.1:3000";
const failures = [];
async function check(label, action) {
  try {
    await action();
    console.log(`PASS ${label}`);
  } catch (error) {
    failures.push(label);
    console.error(`FAIL ${label}: ${error.message}`);
  }
}
async function request(path, body, timeout = 30000) {
  return fetch(base + path, {
    ...(body !== undefined
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }
      : {}),
    signal: AbortSignal.timeout(timeout),
  });
}
for (const path of [
  "/",
  "/lab",
  "/physics",
  "/biology",
  "/lab/3d",
  "/physics/3d",
  "/remote",
  "/login",
  "/minigame",
  "/dashboard/student",
  "/dashboard/teacher",
]) {
  await check(`page ${path}`, async () => {
    const response = await request(path);
    assert.equal(response.status, 200);
    assert.match(response.headers.get("content-type"), /text\/html/);
    assert.ok((await response.text()).includes("Simlab"));
  });
}
await check("unknown route returns 404", async () =>
  assert.equal((await request("/system-test-missing-page")).status, 404),
);
for (const [path, body] of [
  ["/api/auth/login", {}],
  ["/api/auth/register", {}],
  ["/api/ai/tutor", {}],
  ["/api/ai/tts", {}],
  ["/api/minigame/leaderboard", { score: -1 }],
])
  await check(`reject empty/invalid ${path}`, async () =>
    assert.equal((await request(path, body)).status, 400),
  );
await check(
  "teacher insights handles empty classroom without a model request",
  async () => {
    const response = await request("/api/ai/teacher-insights", {
      submissions: [],
    });
    assert.equal(response.status, 200);
    assert.deepEqual((await response.json()).blindspots, []);
  },
);
await check("leaderboard read", async () => {
  const response = await request("/api/minigame/leaderboard?limit=3");
  assert.equal(response.status, 200);
  const result = await response.json();
  assert.equal(result.success, true);
  assert.ok(Array.isArray(result.scores));
});
if (process.argv.includes("--ai")) {
  await check("live AI tutor with synthetic chemistry question", async () => {
    const response = await request(
      "/api/ai/tutor",
      { query: "Ký hiệu nguyên tố H là nguyên tố gì? Trả lời ngắn gọn." },
      60000,
    );
    assert.equal(response.status, 200);
    const result = await response.json();
    const answer = String(result.reply || result.answer || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();
    assert.match(
      answer,
      /hydrogen|h[yi][ -]?[dđ]ro/,
      "the tutor must answer the actual question, not return a generic offline acknowledgement",
    );
  });
  await check("live TTS of synthetic text", async () => {
    const response = await request(
      "/api/ai/tts",
      { text: "Kiểm tra phòng thực hành Simlab." },
      45000,
    );
    assert.equal(response.status, 200);
    assert.match(response.headers.get("content-type"), /audio/);
    assert.ok((await response.arrayBuffer()).byteLength > 100);
  });
  await check(
    "AI grading response for a synthetic neutralization report",
    async () => {
      const response = await request(
        "/api/ai/grade",
        {
          experimentTitle: "Kiểm thử trung hòa",
          shortAnswer: "HCl + NaOH → NaCl + H2O",
          actionLogs: ["Cho NaOH vào HCl loãng theo hướng dẫn"],
          standardProcedure: ["Thêm từ từ và quan sát"],
          rubric: ["phương trình", "trung hòa"],
        },
        60000,
      );
      assert.equal(response.status, 200);
      const result = await response.json();
      assert.ok(
        Number.isFinite(result.score) &&
          result.score >= 0 &&
          result.score <= 10,
      );
      assert.equal(typeof result.passed, "boolean");
    },
  );
}
if (failures.length) process.exitCode = 1;
console.log(
  `System HTTP result: ${failures.length} failed checks. Classroom writes, real camera and phone hardware are outside this script.`,
);
