"use client";
import React, { type CSSProperties } from "react";
import type { Chemical } from "@/lib/chemicals";
import type { ReactionResult } from "@/lib/reactions";
import { reactionPresentation } from "@/lib/reactionPresentation";

/** Observation legend. Graphics live inside the apparatus, never over the whole page. */
export default function ReactionEffects({ reaction }: { reaction: ReactionResult; slot1?: Chemical | null; slot2?: Chemical | null }) {
  const plan = reactionPresentation(reaction);
  if (!plan.channels.length) return null;
  const channels = plan.channels.filter((channel, index, all) =>
    !["flash", "sparks"].includes(channel.kind) &&
    channel.label !== plan.gasLabel &&
    all.findIndex((item) => item.label === channel.label) === index,
  );
  return <div className="reaction-observation-strip" role="status" aria-label="Hiện tượng đang mô phỏng">
    {channels.map((channel, index) => <span key={`${channel.kind}-${index}`}><i style={{ "--observation-color": channel.color } as CSSProperties} aria-hidden="true"/>{channel.label}</span>)}
    {plan.gasLabel && <span className="reaction-gas-label">{plan.gasLabel}</span>}
  </div>;
}
