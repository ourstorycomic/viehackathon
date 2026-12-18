import assert from "node:assert/strict";
import { callGroqChat } from "../src/lib/groqClient";

async function run() {
  const originalFetch = globalThis.fetch,
    originalKey = process.env.GROQ_API_KEY,
    originalNow = Date.now,
    originalError = console.error;
  process.env.GROQ_API_KEY = "local-unit-test-key";
  try {
    let signal: AbortSignal | null | undefined;
    globalThis.fetch = async (_url, init) => {
      signal = init?.signal;
      return new Response(
        JSON.stringify({
          choices: [{ message: { content: "Synthetic response" } }],
        }),
        { status: 200 },
      );
    };
    assert.equal(
      await callGroqChat({
        messages: [{ role: "user", content: "synthetic-only" }],
        useCache: false,
      }),
      "Synthetic response",
    );
    assert.ok(
      signal instanceof AbortSignal,
      "upstream request is bounded by an abort signal",
    );
    let clock = 100000,
      calls = 0;
    Date.now = () => clock;
    console.error = () => {};
    globalThis.fetch = async () => {
      calls++;
      clock += 25000;
      throw new Error("Simulated timeout");
    };
    const fallback = await callGroqChat({
      messages: [{ role: "user", content: "synthetic-only" }],
      useCache: false,
    });
    assert.equal(
      calls,
      1,
      "expired total budget prevents another full model retry",
    );
    assert.ok(
      fallback.length > 0,
      "existing offline guidance remains available after network failure",
    );
    console.log(
      "PASS AI network budget: request abort signal, bounded total retries and offline fallback; no external requests made",
    );
  } finally {
    globalThis.fetch = originalFetch;
    Date.now = originalNow;
    console.error = originalError;
    if (originalKey === undefined) delete process.env.GROQ_API_KEY;
    else process.env.GROQ_API_KEY = originalKey;
  }
}
run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
