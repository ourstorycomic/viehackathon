"use client";
import { useEffect, useState } from "react";
type Explanation = {
  source: "groq" | "reference";
  reactionKey: string;
  observed: string;
  why: string;
  conditions: string;
  question: string;
  note?: string;
};
const saved = new Map<string, Explanation>();
export default function ReactionExplanation({
  left,
  right,
  mode = "room",
}: {
  left: string;
  right: string;
  mode?: string;
}) {
  const key = [left, right].sort().join("|") + ":" + mode;
  const [state, setState] = useState<{
    key: string;
    data?: Explanation;
    error?: string;
  }>({ key });
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    const previous = saved.get(key);
    if (previous && retry === 0) {
      setState({ key, data: previous });
      return;
    }
    const controller = new AbortController();
    setState({ key });
    const timeout = window.setTimeout(async () => {
      try {
        const response = await fetch("/api/reaction-explanation", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ chemical1: left, chemical2: right, mode }),
          signal: controller.signal,
        });
        if (!response.ok) throw new Error("Unavailable");
        const data = await response.json();
        if (
          data.reactionKey !== key ||
          typeof data.why !== "string" ||
          typeof data.observed !== "string"
        )
          throw new Error("Invalid response");
        if (controller.signal.aborted) return;
        if (data.source === "groq") saved.set(key, data);
        setState({ key, data });
      } catch {
        if (!controller.signal.aborted)
          setState({
            key,
            error:
              "AI explanation could not load. The recorded result remains above.",
          });
      }
    }, 350);
    return () => {
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [key, left, right, mode, retry]);
  const data = state.key === key ? state.data : undefined;
  const error = state.key === key ? state.error : undefined;
  return (
    <section
      className="reaction-explanation"
      aria-label="Reaction explanation"
      aria-busy={!data && !error}
    >
      <header>
        <h3>What is happening?</h3>
        <span>
          {data?.source === "groq"
            ? "AI explanation · recorded data"
            : data
              ? "Recorded reference"
              : "Preparing an explanation…"}
        </span>
      </header>
      {data ? (
        <>
          <dl>
            <div>
              <dt>What you observe</dt>
              <dd>{data.observed}</dd>
            </div>
            <div>
              <dt>Why it happens</dt>
              <dd>{data.why}</dd>
            </div>
            <div>
              <dt>Conditions to compare</dt>
              <dd>{data.conditions}</dd>
            </div>
          </dl>
          <p className="reaction-thinking">
            <span>Think about it</span>
            {data.question}
          </p>
          {data.note && (
            <p className="reaction-explanation-note">
              {data.note}{" "}
              <button
                type="button"
                onClick={() => setRetry((value) => value + 1)}
              >
                Retry explanation
              </button>
            </p>
          )}
        </>
      ) : error ? (
        <p className="reaction-explanation-note" role="status">
          {error}{" "}
          <button type="button" onClick={() => setRetry((value) => value + 1)}>
            Retry explanation
          </button>
        </p>
      ) : (
        <p className="reaction-explanation-loading" role="status">
          Connecting the recorded observations with the chemistry…
        </p>
      )}
    </section>
  );
}
