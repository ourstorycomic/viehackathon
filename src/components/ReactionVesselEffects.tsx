"use client";

import React, { useEffect, useId, useMemo, useState } from "react";
import type { ReactionResult } from "@/lib/reactions";
import { channelActivity, reactionPresentation } from "@/lib/reactionPresentation";
import type { GlasswareGeometry } from "@/lib/glassware";

const seed = (index: number, salt = 1) => {
  const value = Math.sin((index + 1) * 127.1 + salt * 311.7) * 43758.5453;
  return value - Math.floor(value);
};

/** Effects use the same SVG coordinate system and liquid clip as the actual vessel. */
export default function ReactionVesselEffects({ reaction, geometry, surfaceY, active, slotNumber, startedAt }: {
  reaction: ReactionResult | null; geometry: GlasswareGeometry; surfaceY: number; active: boolean; slotNumber: number; startedAt?: number;
}) {
  const id = useId().replace(/:/g, "");
  const plan = useMemo(() => reactionPresentation(reaction), [reaction]);
  const [elapsed, setElapsed] = useState(0);
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(media.matches);
    update(); media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  useEffect(() => {
    if (!active || reduced) { setElapsed(plan.durationMs + 1000); return; }
    setElapsed(0);
    // Geometry can change when gas-producing reactions suggest another vessel.
    // Keep the reaction clock when the SVG is resized or replayed.
    const start = performance.now() - (startedAt ? Math.max(0, Date.now() - startedAt) : 0); let frame = 0, last = 0;
    const tick = (now: number) => {
      if (now - last > 32) { setElapsed(now - start); last = now; }
      if (now - start < plan.durationMs + 1000) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [active, plan, reduced, startedAt]);
  if (!plan.channels.length) return null;
  const ca = geometry.contentArea, center = ca.x + ca.width / 2, bottom = ca.y + ca.height - 5;
  const surface = Math.max(ca.y + 3, Math.min(bottom - 4, surfaceY));
  const height = bottom - surface, rim = geometry.rimRect.y;
  const mix = plan.channels.find((channel) => channel.kind === "mix");
  const precipitate = plan.channels.find((channel) => channel.kind === "precipitate");
  const dissolve = plan.channels.find((channel) => channel.kind === "dissolve");
  const flame = plan.channels.find((channel) => channel.kind === "flame");
  const plume = plan.channels.find((channel) => channel.kind === "plume");
  const bubble = plan.channels.find((channel) => channel.kind === "bubbles");
  const flash = plan.channels.find((channel) => channel.kind === "flash");
  const burst = plan.channels.find((channel) => channel.kind === "burst");
  const sparks = plan.channels.find((channel) => channel.kind === "sparks");
  const amount = (intensity: string) => intensity === "high" ? 32 : intensity === "medium" ? 21 : 12;
  const time = elapsed / 1000;
  const a = (channel: NonNullable<typeof mix>) => channelActivity(channel, elapsed);
  const age = (channel: NonNullable<typeof mix>) => Math.max(0, elapsed - channel.delayMs);
  const settled = precipitate ? Math.min(1, age(precipitate) / Math.max(1, precipitate.durationMs)) : 0;
  return <g className="reaction-vessel-vfx" data-reaction-effects={plan.channels.map((channel) => channel.kind).join(" ")} aria-hidden="true">
    <defs>
      <radialGradient id={`${id}-plume`}><stop stopColor={plume?.color || "#d6dadd"} stopOpacity=".62"/><stop offset=".55" stopColor={plume?.color || "#d6dadd"} stopOpacity=".27"/><stop offset="1" stopColor={plume?.color || "#d6dadd"} stopOpacity="0"/></radialGradient>
      <linearGradient id={`${id}-flame`} x1="0" y1="1" x2="0" y2="0"><stop stopColor="#d8ecff" stopOpacity=".9"/><stop offset=".25" stopColor={flame?.color || "#ffad50"}/><stop offset=".75" stopColor={flame?.color || "#ffad50"} stopOpacity=".65"/><stop offset="1" stopColor={flame?.color || "#ffad50"} stopOpacity="0"/></linearGradient>
      <radialGradient id={`${id}-light`}><stop stopColor={flame?.color || "#fff7d6"} stopOpacity=".5"/><stop offset="1" stopColor={flame?.color || "#fff7d6"} stopOpacity="0"/></radialGradient>
    </defs>
    <g clipPath={`url(#liquid-clip-${slotNumber})`}>
      {mix && Array.from({length: 4}, (_, index) => <path key={`mix-${index}`} d={`M${ca.x - 10} ${surface + height * (.15 + index * .22)} C${center - ca.width * .25} ${surface + height * .8 + Math.sin(time * 2 + index) * 10}, ${center + ca.width * .25} ${surface - 12}, ${ca.x + ca.width + 10} ${surface + height * (.25 + index * .15)}`} stroke={mix.color} strokeWidth={4 + index * 3} fill="none" opacity={a(mix) * .25} />)}
      {dissolve && <ellipse cx={center} cy={bottom - 3} rx={ca.width * .26 * Math.max(0, 1 - age(dissolve) / Math.max(1, dissolve.durationMs))} ry={7} fill={dissolve.color} opacity={.7 * Math.max(0, 1 - age(dissolve) / Math.max(1, dissolve.durationMs))}/>}
      {bubble && Array.from({length: amount(bubble.intensity)}, (_, index) => {
        const period = 1.2 + seed(index, 3) * 1.3, phase = (time / period + seed(index, 4)) % 1;
        const x = ca.x + 7 + seed(index, 1) * (ca.width - 14) + Math.sin(time * 3 + index) * 1.5;
        const radius = (1.1 + seed(index, 2) * 2) * (.65 + phase * .5);
        return <g key={`bubble-${index}`} opacity={a(bubble) * Math.min(1, phase * 8) * .8}><circle cx={x} cy={bottom - phase * height} r={radius} fill="#edfaff" fillOpacity=".22" stroke="#597e8b" strokeOpacity=".6" strokeWidth=".65"/><circle cx={x - radius * .25} cy={bottom - phase * height - radius * .3} r={radius * .25} fill="white"/></g>;
      })}
      {precipitate && <>
        <rect x={ca.x} y={surface} width={ca.width} height={height} fill={precipitate.color} opacity={Math.sin(settled * Math.PI) * .3}/>
        {Array.from({length: 42}, (_, index) => {
          const progress = Math.min(1, age(precipitate) / Math.max(1, precipitate.durationMs * (.35 + seed(index, 9) * .65)));
          const x = ca.x + 6 + seed(index, 7) * (ca.width - 12) + Math.sin(index + progress * 5) * (1 - progress) * 2;
          const y = surface + (height * seed(index, 8)) + (bottom - surface - height * seed(index, 8)) * progress;
          return <ellipse key={index} cx={x} cy={y} rx={.9 + seed(index, 6) * 1.4} ry={.7 + seed(index, 5)} fill={precipitate.color} stroke="#617071" strokeOpacity=".2" strokeWidth=".3" opacity={Math.min(1, age(precipitate) / 300) * .9}/>;
        })}
        <path d={`M${ca.x} ${bottom - 2 - settled * 7} Q${center} ${bottom - 5 - settled * 6} ${ca.x + ca.width} ${bottom - 2 - settled * 7} L${ca.x + ca.width} ${bottom + 10} L${ca.x} ${bottom + 10}Z`} fill={precipitate.color} opacity={.8 * settled}/>
      </>}
    </g>
    <g clipPath={`url(#liquid-clip-${slotNumber})`}>{bubble && [0,1,2].map((index) => <ellipse key={`ripple-${index}`} cx={center + Math.sin(index * 4) * ca.width * .22} cy={surface} rx={(2 + ((time * 5 + index * 3) % 10))} ry="1.2" stroke="#8aafb7" fill="none" strokeWidth=".6" opacity={a(bubble) * .6}/>)}</g>
    {plume && Array.from({length: amount(plume.intensity)}, (_, index) => {
      const phase = (time / (2.1 + seed(index, 2)) + seed(index, 3)) % 1;
      const x = center + (seed(index, 1) - .5) * ca.width * .45 + Math.sin(time * 1.8 + index) * phase * 13;
      return <circle key={`plume-${index}`} cx={x} cy={rim - 4 - phase * 85} r={5 + phase * 19} fill={`url(#${id}-plume)`} opacity={a(plume) * Math.sin(phase * Math.PI) * .6}/>;
    })}
    {flame && <g opacity={a(flame)}>
      <ellipse cx={center} cy={rim - 7} rx={ca.width * .65} ry="42" fill={`url(#${id}-light)`}/>
      {[0,1,2,3,4].map((index) => {
        const x = center + (index - 2) * ca.width * .065, base = rim - 2;
        const h = (28 + seed(index, 2) * 24) * (flame.intensity === "high" ? 1.2 : .8);
        const sway = Math.sin(time * 11 + index * 1.3) * 5;
        return <path key={index} d={`M${x - 9} ${base} Q${x - 15} ${base - h * .38} ${x + sway} ${base - h} Q${x + sway + 1} ${base - h * .45} ${x + 9} ${base}Z`} fill={`url(#${id}-flame)`} opacity=".7"/>;
      })}
      <path d={`M${center - 4} ${rim} Q${center - 6} ${rim - 13} ${center + Math.sin(time * 12) * 2} ${rim - 24} Q${center + 8} ${rim - 10} ${center + 4} ${rim}Z`} fill="#e4f3ff" opacity=".8"/>
    </g>}
    {sparks && Array.from({length: 17}, (_, index) => {
      const age = (time + seed(index, 1) * 1.3) % 1.3, direction = seed(index, 2) * 2 - 1;
      const x = center + direction * age * 44, y = rim - age * (35 + seed(index, 4) * 42) + 30 * age * age;
      return <line key={index} x1={x} y1={y} x2={x - direction * 2} y2={y + 3} stroke={sparks.color} strokeWidth="1" opacity={a(sparks) * (1 - age / 1.3)}/>;
    })}
    {flash && <ellipse cx={center} cy={rim} rx="32" ry="29" fill={`url(#${id}-light)`} opacity={a(flash) * .55}/>}
    {burst && <g opacity={a(burst)}><ellipse cx={center} cy={rim} rx={8 + age(burst) / Math.max(1, burst.durationMs) * 65} ry={3 + age(burst) / Math.max(1, burst.durationMs) * 14} stroke="#bacbd0" strokeWidth="1.5" fill="none"/>{Array.from({length: 10}, (_, index) => {
      const age = Math.max(0, elapsed - burst.delayMs) / 1000, direction = seed(index, 2) * 2 - 1;
      return <ellipse key={index} cx={center + direction * age * 130} cy={rim - age * (65 + seed(index) * 55) + age * age * 110} rx="1.5" ry="2.5" fill="#c3e0e9"/>;
    })}</g>}
  </g>;
}
