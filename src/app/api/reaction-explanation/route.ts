import { NextRequest, NextResponse } from "next/server";
import { getChemicalById } from "@/lib/chemicals";
import {
  getReaction,
  unverifiedReaction,
  reactionModes,
  type ReactionMode,
} from "@/lib/reactions";
import { allowRequest } from "@/server/limits";
import { readBody, sameOrigin, session, withSession } from "@/server/session";

type Explanation = {
  source: "groq" | "reference";
  observed: string;
  why: string;
  conditions: string;
  question: string;
  note?: string;
  reactionKey: string;
};
const cache = new Map<string, { expires: number; value: Explanation }>();
const pending = new Map<string, Promise<Explanation>>();
export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  if (!sameOrigin(request))
    return NextResponse.json(
      { error: "Cross-origin request rejected." },
      { status: 403 },
    );
  let body;
  try {
    body = (await readBody(request, 5000)) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid body." }, { status: 400 });
  }
  const left =
    typeof body?.chemical1 === "string"
      ? getChemicalById(body.chemical1)
      : undefined;
  const right =
    typeof body?.chemical2 === "string"
      ? getChemicalById(body.chemical2)
      : undefined;
  const mode = body?.mode || "room";
  if (!left || !right || !reactionModes.includes(mode as ReactionMode))
    return NextResponse.json(
      { error: "Choose known chemicals and conditions." },
      { status: 400 },
    );
  const owner = session(request);
  const reaction =
    getReaction(left.id, right.id, mode as ReactionMode) ||
    unverifiedReaction(left.id, right.id);
  const reactionKey = [left.id, right.id].sort().join("|") + ":" + mode;
  const fallback: Explanation = {
    source: "reference",
    reactionKey,
    observed: reaction.observations.join(" ") || reaction.description,
    why:
      reaction.status === "unverified"
        ? "The catalog has no verified explanation for this pair. Missing data does not establish that no reaction occurs."
        : reaction.description,
    conditions: `${mode === "room" ? "The selected model uses room conditions." : `Selected conditions: ${String(mode).replace(/-/g, " ")}.`} ${reaction.conditions.join(" ")} Concentrations, rates and quantities are not measured. Compare temperature, concentration and any extra reagents with the reference film.`,
    question:
      "Which visible change would distinguish your prediction from another explanation?",
  };
  if (
    reaction.status === "unverified" ||
    reaction.status === "pending-conditions"
  )
    return withSession(NextResponse.json(fallback), owner.token);
  const key =
    reactionKey + ":" + (process.env.GROQ_MODEL || "openai/gpt-oss-20b");
  const cached = cache.get(key);
  if (cached && cached.expires > Date.now())
    return withSession(NextResponse.json(cached.value), owner.token);
  if (!(await allowRequest("explanation:" + owner.hash, 60)))
    return withSession(
      NextResponse.json({
        ...fallback,
        note: "AI request limit reached. Recorded observations remain available.",
      }),
      owner.token,
    );
  let task = pending.get(key);
  if (!task) {
    task = (async () => {
      const apiKey = process.env.GROQ_API_KEY?.trim();
      if (!apiKey)
        return {
          ...fallback,
          note: "AI explanation is unavailable. Showing the recorded reference.",
        };
      try {
        const response = await fetch(
          "https://api.groq.com/openai/v1/chat/completions",
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${apiKey}`,
            },
            signal: AbortSignal.timeout(18000),
            body: JSON.stringify({
              model: process.env.GROQ_MODEL || "openai/gpt-oss-20b",
              temperature: 0.2,
              max_completion_tokens: 1500,
              reasoning_effort: "low",
              response_format: {
                type: "json_schema",
                json_schema: {
                  name: "reaction_explanation",
                  strict: true,
                  schema: {
                    type: "object",
                    properties: {
                      why: { type: "string" },
                      question: { type: "string" },
                    },
                    required: ["why", "question"],
                    additionalProperties: false,
                  },
                },
              },
              messages: [
                {
                  role: "system",
                  content:
                    "Explain a virtual chemistry reaction for a secondary-school learner in clear English. Return plain text fields: why (2-3 sentences connecting recorded visible changes to ions, particles or relative reactivity), question (one short question that directs attention to evidence). Use the supplied server record as scientific authority. Do not invent observations, measured times, concentrations, temperatures, products or quantities. Do not speculate about conditions that would stop the reaction. Conditions and limitations are separately displayed by the host. Do not write equations, markdown, handling instructions or claim to have watched a video. Do not claim a no-reaction result outside the stated conditions. Explain a missing or pending record as uncertainty.",
                },
                {
                  role: "user",
                  content: JSON.stringify({
                    reactants: [
                      { name: left.name, formula: left.formula },
                      { name: right.name, formula: right.formula },
                    ],
                    mode,
                    reaction,
                  }),
                },
              ],
            }),
          },
        );
        if (!response.ok) throw new Error("Provider unavailable");
        const data = await response.json();
        const text = JSON.parse(data.choices?.[0]?.message?.content || "null");
        if (
          !text ||
          ["why", "question"].some(
            (key) =>
              typeof text[key] !== "string" ||
              text[key].length < 8 ||
              text[key].length > 1600 ||
              /<\/?[a-z]|→|=>|->|⇌/i.test(text[key]),
          )
        )
          throw new Error("Invalid explanation");
        const value: Explanation = {
          source: "groq",
          reactionKey,
          observed: fallback.observed,
          why: text.why.trim(),
          conditions: fallback.conditions,
          question: text.question.trim(),
        };
        if (cache.size >= 200) cache.delete(cache.keys().next().value!);
        cache.set(key, { expires: Date.now() + 3600000, value });
        return value;
      } catch {
        return {
          ...fallback,
          note: "AI explanation is unavailable. Showing the recorded reference.",
        };
      }
    })();
    pending.set(key, task);
  }
  try {
    return withSession(NextResponse.json(await task), owner.token);
  } finally {
    pending.delete(key);
  }
}
