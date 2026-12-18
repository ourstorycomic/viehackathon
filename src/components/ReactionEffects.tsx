"use client";
import React, { type CSSProperties } from "react";
import type { Chemical } from "@/lib/chemicals";
import type { ReactionResult } from "@/lib/reactions";
import { reactionPresentation } from "@/lib/reactionPresentation";

/** Observation legend. Graphics live inside the apparatus, never over the whole page. */
export default function ReactionEffects({ reaction }: { reaction: ReactionResult; slot1?: Chemical | null; slot2?: Chemical | null }) {
  const plan = reactionPresentation(reaction);
  if (!plan.channels.length) return null;
  return <div className="reaction-observation-strip" role="status" aria-label="Hiện tượng đang mô phỏng">
    {plan.channels.filter((channel) => !["flash", "sparks"].includes(channel.kind)).map((channel, index) => <span key={`${channel.kind}-${index}`}><i style={{ "--observation-color": channel.color } as CSSProperties} aria-hidden="true"/>{channel.label}</span>)}
    {plan.gasLabel && <span className="reaction-gas-label">{plan.gasLabel}</span>}
  </div>;
}
