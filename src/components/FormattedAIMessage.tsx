"use client";

import React from "react";
import { EquationHtml } from "./ReactionInfo";
import "./FormattedAIMessage.css";

function inline(text: string): React.ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).map((part, index) => {
    if (part.startsWith("**") && part.endsWith("**")) return <strong key={index}>{part.slice(2, -2)}</strong>;
    if (part.startsWith("`") && part.endsWith("`")) return <code key={index}>{part.slice(1, -1)}</code>;
    return part;
  });
}
export function FormattedAIMessage({ content, className = "", equation }: {
  content: string;
  className?: string;
  equation?: { text: string; html: string };
}) {
  return <div className={`dat-ai-message ${className}`}>
    {equation && <EquationHtml equation={equation.text} equationHtml={equation.html}/>}
    {content.split(/\n\s*\n/).filter(Boolean).map((paragraph, index) => <p key={index}>{inline(paragraph)}</p>)}
  </div>;
}
