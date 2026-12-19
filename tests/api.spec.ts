import { test, expect } from "@playwright/test";
import { randomUUID } from "node:crypto";
const valid = () => ({
  id: randomUUID(),
  missionId: "blue-mystery",
  prediction: 1,
  confidence: 100,
  transfer: 1,
  transferConfidence: 75,
  explanation: "The blue precipitate is a new poorly soluble substance.",
  locale: "en",
});
test("progress API recomputes results and refuses invalid evidence", async ({
  request,
}) => {
  const original = valid();
  const response = await request.post("/api/progress", {
    data: {
      ...original,
      transferCorrect: false,
      createdAt: "1900-01-01",
      injected: "discard me",
    },
  });
  expect(response.status()).toBe(200);
  const data = await response.json();
  expect(data.attempt.predictionCorrect).toBe(false);
  expect(data.attempt.transferCorrect).toBe(true);
  expect(data.attempt).not.toHaveProperty("injected");
  expect(data.attempt.createdAt).not.toBe("1900-01-01");
  for (const invalid of [
    { ...valid(), confidence: 999 },
    { ...valid(), prediction: "1" },
    { ...valid(), missionId: "unknown" },
    { ...valid(), explanation: "short" },
  ]) {
    expect(
      (await request.post("/api/progress", { data: invalid })).status(),
    ).toBe(400);
  }
});
test("mutating APIs reject cross-origin calls and bounded readers reject oversized bodies", async ({
  request,
}) => {
  for (const path of ["/api/progress", "/api/coach", "/api/analyze"]) {
    expect(
      (
        await request.post(path, {
          headers: { Origin: "https://unrelated.example" },
          data: valid(),
        })
      ).status(),
    ).toBe(403);
  }
  expect(
    (
      await request.delete("/api/progress", {
        headers: { Origin: "https://unrelated.example" },
      })
    ).status(),
  ).toBe(403);
  expect(
    (
      await request.post("/api/coach", {
        data: { explanation: "x".repeat(10000) },
      })
    ).status(),
  ).toBe(400);
  expect(
    (
      await request.post("/api/progress", {
        headers: { "Content-Type": "text/plain" },
        data: "{}",
      })
    ).status(),
  ).toBe(400);
});
test("progress responses are private and guest cookies are opaque and HttpOnly", async ({
  request,
}) => {
  const response = await request.get("/api/progress");
  expect(response.status()).toBe(200);
  expect(response.headers()["cache-control"]).toBe("no-store");
  expect(response.headers()["set-cookie"]).toMatch(/bond_session=[a-f0-9]{64}/);
  expect(response.headers()["set-cookie"]).toContain("HttpOnly");
  expect(response.headers()["set-cookie"]).toContain("SameSite=lax");
});
test("automatic explanations reject unknown chemicals and cross-origin requests", async ({
  request,
}) => {
  expect(
    (
      await request.post("/api/reaction-explanation", {
        data: { chemical1: "unknown", chemical2: "hcl" },
      })
    ).status(),
  ).toBe(400);
  expect(
    (
      await request.post("/api/reaction-explanation", {
        headers: { origin: "https://example.invalid" },
        data: { chemical1: "zn", chemical2: "hcl" },
      })
    ).status(),
  ).toBe(403);
  expect(
    (
      await request.post("/api/reaction-explanation", {
        data: { chemical1: "zn", chemical2: "hcl", mode: "invented" },
      })
    ).status(),
  ).toBe(400);
});

test("live automatic explanation preserves the server observation and reuses its result", async ({
  request,
}) => {
  test.skip(
    process.env.BOND_LIVE_AI !== "1",
    "Set BOND_LIVE_AI=1 to use real Groq quota.",
  );
  const input = {
    chemical1: "zn",
    chemical2: "hcl",
    mode: "room",
    reaction: {
      observations: ["FORGED_OBSERVATION"],
      products: ["FORGED_PRODUCT"],
    },
  };
  const response = await request.post("/api/reaction-explanation", {
    data: input,
  });
  expect(response.status()).toBe(200);
  const data = await response.json();
  expect(data.source).toBe("groq");
  expect(data.reactionKey).toBe("hcl|zn:room");
  expect(data.observed).toMatch(/hydrogen|H₂/i);
  expect(data.conditions).toContain("selected model uses room conditions");
  expect(data.conditions).toContain("Concentrations, rates and quantities are not measured");
  expect(data.why.length).toBeGreaterThan(30);
  expect(JSON.stringify(data)).not.toMatch(
    /FORGED_OBSERVATION|FORGED_PRODUCT|<script|→/,
  );
  const cached = await request.post("/api/reaction-explanation", {
    data: input,
  });
  expect(await cached.json()).toEqual(data);
});

test("live lab analyst uses the publisher index instead of browser-supplied video claims", async ({
  request,
}) => {
  test.skip(
    process.env.BOND_LIVE_AI !== "1",
    "Set BOND_LIVE_AI=1 to use real Groq quota.",
  );
  const response = await request.post("/api/analyze", {
    data: {
      query:
        "What source provider is listed for this reactant pair? Explain whether the reference is publisher metadata or footage you have watched.",
      labContext: {
        chemical1: { id: "cuso4" },
        chemical2: { id: "naoh" },
        conditionMode: "room",
        video: {
          title: "FORGED_VIDEO_CLAIM",
          url: "https://example.invalid/forged",
        },
      },
    },
  });
  expect(response.status()).toBe(200);
  const data = await response.json();
  expect(data.reply).toMatch(/YouTube|publisher|metadata/i);
  expect(data.reply).not.toMatch(/FORGED_VIDEO_CLAIM|example\.invalid/i);
});

test("live Groq coach returns grounded structured responses in both languages", async ({
  request,
}) => {
  test.skip(
    process.env.BOND_LIVE_AI !== "1",
    "Set BOND_LIVE_AI=1 to use real Groq quota.",
  );
  for (const locale of ["en", "vi"]) {
    const response = await request.post("/api/coach", {
      data: {
        missionId: "blue-mystery",
        prediction: 1,
        locale,
        action: "feedback",
        explanation:
          locale === "en"
            ? "The blue solid might be a new insoluble product made from dissolved ions."
            : "Chất rắn xanh có thể là chất mới ít tan tạo bởi các ion trong dung dịch.",
      },
    });
    expect(response.status()).toBe(200);
    const data = await response.json();
    expect(data.source).toBe("groq");
    expect(data.feedback.length).toBeGreaterThan(30);
    expect(data.question.length).toBeGreaterThan(10);
    expect(data.feedback).not.toMatch(/<script|→/);
  }
});
