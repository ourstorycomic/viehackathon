"use client";

import React, { useEffect, useRef, useState } from "react";
import type { Chemical } from "@/lib/chemicals";
import type { RealVideoDemo } from "@/lib/reactions";
import type { ConditionMode } from "@/lib/reactionModes";
import type { ActiveReaction } from "./LabBench";
import { FormattedAIMessage } from "./FormattedAIMessage";
import useFloatingPanel from "@/hooks/useFloatingPanel";
import { Bot, X, Send } from "lucide-react";
import "./LabAITutorWidget.css";

interface Message {
  sender: "user" | "ai";
  text: string;
  equation?: { text: string; html: string };
  video?: RealVideoDemo | null;
  local?: boolean;
  warning?: boolean;
}

export default function LabAITutorWidget({ chemical1, chemical2, activeReaction, recentMistake, conditionMode = "room" }: {
  chemical1: Chemical | null;
  chemical2: Chemical | null;
  activeReaction: ActiveReaction | null;
  recentMistake?: string | null;
  conditionMode?: ConditionMode;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    { sender: "ai", text: "Hello! I’m your English lab analyst. Ask about the current reaction, observations, conditions or video sources. The simulation supplies the equation." },
  ]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [alert, setAlert] = useState(false);
  const requestRef = useRef<AbortController | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const floating = useFloatingPanel(isOpen);

  useEffect(() => () => requestRef.current?.abort(), []);
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }); }, [messages, loading]);
  useEffect(() => { if (activeReaction || recentMistake) setAlert(true); }, [activeReaction, recentMistake]);
  useEffect(() => {
    if (!isOpen) return;
    inputRef.current?.focus();
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") { setIsOpen(false); triggerRef.current?.focus(); }
    };
    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  }, [isOpen]);

  const ask = async (suggestion?: string) => {
    const question = (suggestion || query).trim();
    if (!question || requestRef.current) return;
    const controller = new AbortController();
    requestRef.current = controller;
    const timeout = setTimeout(() => controller.abort(), 30000);
    setMessages((previous) => [...previous, { sender: "user", text: question }]);
    if (!suggestion) setQuery("");
    setLoading(true);
    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        signal: controller.signal,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: question,
          labContext: {
            chemical1: chemical1 ? { id: chemical1.id } : null,
            chemical2: chemical2 ? { id: chemical2.id } : null,
            conditionMode,
            heating: !!activeReaction && !chemical2,
          },
          history: messages.slice(-4).map((message) => ({ role: message.sender === "user" ? "user" : "assistant", content: message.text })),
        }),
      });
      const data = await response.json();
      if (!response.ok || typeof data.reply !== "string") throw new Error("Analysis unavailable");
      setMessages((previous) => [...previous, {
        sender: "ai", text: data.reply, local: data.mode === "local",
        equation: data.equation ? { text: data.equation, html: data.equationHtml } : undefined,
        video: data.video,
      }]);
    } catch {
      if (!controller.signal.aborted || requestRef.current === controller) {
        setMessages((previous) => [...previous, { sender: "ai", warning: true, text: "The analysis could not be loaded. Please try again. You can still use the equation, observations and videos in the results panel." }]);
      }
    } finally {
      clearTimeout(timeout);
      requestRef.current = null;
      setLoading(false);
    }
  };

  return <aside lang="en" aria-label="English lab analyst" className="lab-analyst fixed bottom-5 right-5 z-40 flex flex-col items-end">
    {isOpen && <div ref={floating.cardRef} id="lab-analyst-dialog" role="dialog" aria-label="English chemistry lab analyst" style={floating.position ? { position: "fixed", left: floating.position.x, top: floating.position.y } : undefined} className="product-chat-card lab-analyst-card">
      <button {...floating.handle} className="product-chat-move" aria-label="Move the lab analyst panel">Drag to move · Arrow keys supported</button>
      <header className="lab-analyst-header">
        <Bot size={22} aria-hidden="true" />
        <div><h2>English lab analyst</h2><p>Equation · observations · sources</p></div>
        <button type="button" aria-label="Close lab analyst" onClick={() => { setIsOpen(false); triggerRef.current?.focus(); }}><X size={18} /></button>
      </header>
      <div className="lab-analyst-context">
        <strong>{chemical1?.formula || "Empty"} + {chemical2?.formula || "Empty"}</strong>
        <span>{conditionMode.replace(/-/g, " ")}</span>
      </div>
      <div className="lab-analyst-messages" role="log" aria-live="polite" aria-busy={loading}>
        {messages.map((message, index) => <article key={index} className={`lab-analyst-message ${message.sender === "user" ? "is-user" : ""} ${message.warning ? "is-warning" : ""}`}>
          {message.sender === "user" ? <p>{message.text}</p> : <>
            {message.local && <small>Local simulation guidance · AI unavailable</small>}
            <FormattedAIMessage content={message.text} equation={message.equation} />
            {message.video && <div className="lab-analyst-source">
              <strong>Video source</strong>
              <a href={message.video.sourceUrl} target="_blank" rel="noreferrer">{message.video.sourceName || "Source page"} ↗</a>
              <span>{message.video.author}</span>
              <a href={message.video.licenseUrl} target="_blank" rel="noreferrer">{message.video.license}</a>
              {message.video.match === "different-conditions" && <b>Different experimental conditions</b>}
            </div>}
          </>}
        </article>)}
        {loading && <p role="status">Analysing the simulation…</p>}
        <div ref={endRef} />
      </div>
      <div className="lab-analyst-suggestions">
        {[
          ["Observations", "Explain the observations and heat change in this simulation."],
          ["Conditions", "How do the selected conditions affect this reaction?"],
          ["Video sources", "Explain the linked video's source and any differences in conditions."],
        ].map(([label, question]) => <button key={label} type="button" disabled={loading} onClick={() => void ask(question)}>{label}</button>)}
      </div>
      <form className="lab-analyst-form" onSubmit={(event) => { event.preventDefault(); void ask(); }}>
        <input ref={inputRef} value={query} maxLength={1500} aria-label="Question for the lab analyst" placeholder="Ask about this experiment…" onChange={(event) => setQuery(event.target.value)} />
        <button type="submit" disabled={loading || !query.trim()} aria-label="Send question"><Send size={16} /></button>
      </form>
    </div>}
    <button type="button" ref={triggerRef} className="product-chat-trigger" aria-label={isOpen ? "Close English lab analyst" : "Open English lab analyst"} aria-expanded={isOpen} aria-controls="lab-analyst-dialog" onClick={() => { setIsOpen((open) => !open); setAlert(false); }}>
      {isOpen ? <X size={22} /> : <Bot size={22} />}<span>Lab analyst</span>
      {alert && !isOpen && <span className="lab-analyst-alert" aria-label="New experiment available" />}
    </button>
  </aside>;
}
