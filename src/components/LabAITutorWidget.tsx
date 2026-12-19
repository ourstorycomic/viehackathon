"use client";

import React, { useEffect, useRef, useState } from "react";
import type { ChemicalSample, ReactionPresentation } from "../lib/glassware";
import type { ConditionMode } from "./ReactionConditions";
import { EquationHtml, type ReactionViewData } from "./ReactionInfo";
import ReactionEffects from "./ReactionEffects";
import { VideoAttribution, type VideoReference } from "./ReactionVideoPlayer";
import { findReactionVideos } from "@/media/reaction-media";
import { FormattedAIMessage } from "./FormattedAIMessage";
import "./LabAITutorWidget.css";

export type ActiveReaction = { result: ReactionViewData; startTime: number };
interface Message { role: "user" | "assistant"; text: string; error?: boolean }

export default function LabAITutorWidget({ chemical1, chemical2, activeReaction, presentation = activeReaction?.result.presentation, conditionMode = "room", video }: {
  chemical1: ChemicalSample | null;
  chemical2: ChemicalSample | null;
  activeReaction: ActiveReaction | null;
  presentation?: ReactionPresentation | null;
  conditionMode?: ConditionMode;
  video?: VideoReference | null;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<Message[]>([{ role: "assistant", text: "What did you notice? I can help you reason about the recorded reaction. Questions and simulation context are sent to Groq; leave out personal information." }]);
  const requestRef = useRef<AbortController | null>(null);
  const mounted = useRef(false);
  const input = useRef<HTMLInputElement>(null);
  const end = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const result = activeReaction?.result;
  const reference = video || result?.realVideo || (chemical1 && chemical2 ? findReactionVideos([chemical1.id, chemical2.id], conditionMode)[0] || null : null);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; requestRef.current?.abort(); }; }, []);
  useEffect(() => { end.current?.scrollIntoView({ block: "nearest" }); }, [messages, loading]);
  useEffect(() => {
    if (!open) return;
    input.current?.focus();
    const escape = (event: KeyboardEvent) => { if (event.key === "Escape") { setOpen(false); trigger.current?.focus(); } };
    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  }, [open]);

  async function ask(suggestion?: string) {
    const question = (suggestion || query).trim();
    if (!question || requestRef.current) return;
    const controller = new AbortController();
    requestRef.current = controller;
    const timeout = setTimeout(() => controller.abort(), 23000);
    setLoading(true);
    setMessages((items) => [...items, { role: "user", text: question }]);
    if (!suggestion) setQuery("");
    try {
      const response = await fetch("/api/analyze", {
        method: "POST", signal: controller.signal, headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: question, labContext: {
          chemical1, chemical2, conditionMode, reactionResult: result || null,
          presentation: presentation || null, video: reference,
        }, history: messages.slice(-4).map((message) => ({ role: message.role, content: message.text })) }),
      });
      const data = await response.json();
      if (!response.ok || typeof data.reply !== "string") throw new Error("Analysis unavailable");
      if (mounted.current) setMessages((items) => [...items, { role: "assistant", text: data.reply }]);
    } catch {
      if (mounted.current) setMessages((items) => [...items, { role: "assistant", error: true, text: "AI analysis is unavailable. Your simulation equation, effects and video source remain visible. Please try again." }]);
    } finally {
      clearTimeout(timeout);
      requestRef.current = null;
      if (mounted.current) setLoading(false);
    }
  }

  return <aside className="dat-analyst" lang="en" aria-label="Lab analyst">
    {open && <section id="dat-analyst-dialog" className="dat-analyst__dialog" role="dialog" aria-label="Chemistry lab analyst">
      <header><div><h2>Lab analyst</h2><small>Simulation data stays authoritative</small></div><button type="button" aria-label="Close lab analyst" onClick={() => { setOpen(false); trigger.current?.focus(); }}>×</button></header>
      <div className="dat-analyst__body">
        <div className="dat-analyst__reference" aria-label="Current simulation reference">
          <p>{chemical1?.formula || "No sample"}{chemical2 ? ` + ${chemical2.formula}` : ""} · {conditionMode.replace(/-/g, " ")}</p>
          {result && <EquationHtml equation={result.equation} equationHtml={result.equationHtml}/>}
          <ReactionEffects presentation={presentation || null}/>
          {reference && <VideoAttribution video={reference}/>}
          {reference?.match === "different-conditions" && <strong className="dat-analyst__conditions">Different conditions</strong>}
        </div>
        <div role="log" aria-live="polite" aria-busy={loading}>
          {messages.map((message, index) => <article key={index} className={`dat-analyst__message ${message.role === "user" ? "is-user" : ""} ${message.error ? "is-error" : ""}`}>
            <small>{message.role === "user" ? "You" : "Lab analyst"}</small><FormattedAIMessage content={message.text}/>
          </article>)}
          {loading && <p role="status">Analysing the simulation…</p>}
          <div ref={end}/>
        </div>
      </div>
      <div className="dat-analyst__suggestions">
        <button type="button" disabled={loading} onClick={() => void ask("Explain the observations and heat change.")}>Observations</button>
        <button type="button" disabled={loading} onClick={() => void ask("Explain the selected reaction conditions.")}>Conditions</button>
        <button type="button" disabled={loading} onClick={() => void ask("Explain the video source and any different conditions.")}>Video source</button>
      </div>
      <form onSubmit={(event) => { event.preventDefault(); void ask(); }}>
        <input ref={input} maxLength={1500} aria-label="Question for the lab analyst" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Ask about this experiment…"/>
        <button type="submit" disabled={loading || !query.trim()}>Send</button>
      </form>
    </section>}
    <button ref={trigger} type="button" className="dat-analyst__trigger" aria-expanded={open} aria-controls="dat-analyst-dialog" onClick={() => setOpen((value) => !value)}>{open ? "Close lab analyst" : "Open lab analyst"}</button>
  </aside>;
}
