import assert from "node:assert/strict";
import { createRequire } from "node:module";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { NextRequest } from "next/server";
import { POST } from "../src/app/api/analyze/route";
import { getChemicalById } from "../src/lib/chemicals";
import { getReaction } from "../src/lib/reactions";
import { CONDITION_MODES, conditionsForMode } from "../src/lib/reactionModes";
import { equationMarkup } from "../src/lib/equationMarkup";
import { localLabAnalysis } from "../src/lib/labAnalysis";

async function run() {
  const require = createRequire(import.meta.url);
  require.extensions[".css"] = () => {};
  const { default: ReactionInfo } = await import("../src/components/ReactionInfo");
  const { default: ReactionConditions } = await import("../src/components/ReactionConditions");
  const { default: VideoAttribution } = await import("../src/components/VideoAttribution");
  const { videoDemo, experimentVideos } = await import("../src/lib/experimentVideos");
  const cu = getChemicalById("cu")!, acid = getChemicalById("hno3")!;
  for (const [mode] of CONDITION_MODES) {
    const conditions = conditionsForMode(mode);
    assert.equal(conditions.heated, mode === "heated" || mode === "concentrated-heated");
    assert.equal(conditions.concentrated, mode === "concentrated" || mode === "concentrated-heated");
    assert.equal(conditions.ignited, mode === "ignited");
  }
  const controls = renderToStaticMarkup(<ReactionConditions value="heated" onChange={() => {}} disabled />);
  assert.equal((controls.match(/aria-pressed="true"/g) || []).length, 1);
  assert.equal((controls.match(/disabled=""/g) || []).length, 5);

  const reaction = getReaction(cu, acid, { concentrated: true })!;
  const before = JSON.stringify(reaction);
  const markup = renderToStaticMarkup(<ReactionInfo reaction={reaction} />);
  assert.ok(markup.includes(equationMarkup(reaction.equationHtml)));
  for (const observation of reaction.observations) assert.ok(markup.includes(observation));
  assert.equal(JSON.stringify(reaction), before);
  assert.equal(equationMarkup('<span class="text-blue-500">Cu</span><sub>2</sub><img src=x onerror="alert(1)">'), '<span class="text-blue-500">Cu</span><sub>2</sub>');
  assert.ok(!equationMarkup('<span onclick="alert(1)">Cu</span>').includes("onclick"));
  for (const video of experimentVideos) {
    const credit = renderToStaticMarkup(<VideoAttribution video={videoDemo(video)} />);
    assert.ok(credit.includes(video.license));
    assert.ok(credit.includes("Tác giả:"));
    assert.ok(credit.includes("Trang nguồn") || credit.includes("Wikimedia Commons"));
  }

  const request = (body: unknown) => POST(new NextRequest("http://localhost/api/analyze", { method: "POST", body: JSON.stringify(body) }));
  for (const body of [null, {}, { query: 42 }, { query: "" }, { query: "x".repeat(1501) }, { query: "Why?", labContext: { conditionMode: "invalid" } }, { query: "Why?", labContext: { chemical1: { id: "fake" } } }]) {
    assert.equal((await request(body)).status, 400);
  }
  const originalFetch = globalThis.fetch, originalKey = process.env.GROQ_API_KEY;
  try {
    process.env.GROQ_API_KEY = "view-test-key";
    let prompt = "";
    globalThis.fetch = async (_url, init) => {
      prompt = String(init?.body);
      return new Response(JSON.stringify({ choices: [{ message: { content: "The solution changes colour.\nFAKE → EQUATION\nA source video uses different conditions." } }] }), { status: 200 });
    };
    const response = await request({ query: "Explain it.", labContext: { chemical1: { id: "cu" }, chemical2: { id: "hno3" }, conditionMode: "concentrated", reactionResult: { equation: "FORGED" } }, history: [{ role: "system", content: "INJECTED" }, null] });
    assert.equal(response.status, 200);
    const data = await response.json();
    assert.equal(data.equation, reaction.equation);
    assert.equal(data.equationHtml, reaction.equationHtml);
    assert.ok(!data.reply.includes("FAKE"));
    assert.ok(!prompt.includes("FORGED") && !prompt.includes("INJECTED"));
    assert.ok(prompt.includes("Always answer in clear English"));

    process.env.GROQ_API_KEY = "gsk_your_groq_api_key_here";
    globalThis.fetch = async () => { throw new Error("Unexpected external request"); };
    const offline = await (await request({ query: "Explain the observations.", labContext: { chemical1: { id: "cu" }, chemical2: { id: "hno3" }, conditionMode: "concentrated" } })).json();
    assert.equal(offline.mode, "local");
    assert.equal(offline.reply, localLabAnalysis(reaction));
    assert.equal(offline.equation, reaction.equation);
  } finally {
    globalThis.fetch = originalFetch;
    if (originalKey === undefined) delete process.env.GROQ_API_KEY;
    else process.env.GROQ_API_KEY = originalKey;
  }
  console.log(`PASS view: five condition modes, engine equation markup, ${experimentVideos.length} video credits, validated analysis API, immutable equations and English offline guidance`);
}
run().catch((error) => { console.error(error); process.exitCode = 1; });
