"use client";

import React, { useEffect, useId, useState } from "react";
import type { GlasswareGeometry, ReactionPresentation, VisualChannel } from "../lib/glassware";
import "./ReactionVesselEffects.css";

export function channelActivity(channel: VisualChannel, elapsed: number) {
  const duration = Math.max(0, channel.durationMs), age = elapsed - Math.max(0, channel.delayMs);
  return age < 0 || age >= duration ? 0 : Math.min(1, age / 150, (duration - age) / 400);
}
const variation = (index: number, salt: number) => ((index * 37 + salt * 19) % 101) / 101;

export default function ReactionVesselEffects({ presentation, geometry, clipId, surfaceY, active, startedAt }: {
  presentation: ReactionPresentation | null;
  geometry: GlasswareGeometry;
  clipId: string;
  surfaceY: number;
  active: boolean;
  startedAt?: number;
}) {
  const [elapsed, setElapsed] = useState(0);
  const [reduced, setReduced] = useState(false);
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const duration = Math.max(0, presentation?.durationMs || 0);
  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(media.matches);
    update(); media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  useEffect(() => {
    if (!active || reduced) { setElapsed(duration + 1); return; }
    const offset = startedAt ? Math.max(0, Date.now() - startedAt) : 0;
    const begin = performance.now() - offset;
    let frame = 0;
    const update = (now: number) => {
      setElapsed(Math.max(0, now - begin));
      if (now - begin <= duration + 20) frame = requestAnimationFrame(update);
    };
    setElapsed(offset);
    frame = requestAnimationFrame(update);
    return () => cancelAnimationFrame(frame);
  }, [active, reduced, duration, startedAt]);
  if (!presentation?.channels.length) return null;
  const area = geometry.contentArea, bottom = area.y + area.height - 2, center = area.x + area.width / 2;
  const surface = Math.max(area.y, Math.min(bottom - 2, surfaceY));
  return <g className="dat-vessel-effects" aria-hidden="true" data-reaction-effects={presentation.channels.map((channel) => channel.kind).join(" ")}>
    {presentation.channels.map((channel, channelIndex) => {
      const opacity = channelActivity(channel, elapsed);
      const age = Math.max(0, elapsed - channel.delayMs);
      const progress = Math.min(1, age / Math.max(1, channel.durationMs));
      const count = channel.intensity === "high" ? 25 : channel.intensity === "medium" ? 16 : 9;
      const key = `${channel.kind}-${channelIndex}`;
      if (channel.kind === "precipitate") return <g key={key} clipPath={`url(#${clipId})`}>
        {Array.from({ length: count }, (_, index) => <circle key={index} cx={area.x + 4 + variation(index, 2) * (area.width - 8)} cy={surface + (bottom - surface) * (variation(index, 3) + (1 - variation(index, 3)) * progress)} r="1.5" fill={channel.color} stroke="#63766c" strokeWidth=".3" opacity={Math.min(1, age / 300)}/>) }
        <rect x={area.x} y={bottom - progress * 8} width={area.width} height={12} fill={channel.color} opacity={progress * .85}/>
      </g>;
      if (channel.kind === "bubbles") return <g key={key} opacity={opacity} clipPath={`url(#${clipId})`}>{Array.from({ length: count }, (_, index) => {
        const phase = ((age / (1100 + index % 5 * 180)) + variation(index, 1)) % 1;
        return <circle key={index} cx={area.x + 5 + variation(index, 4) * (area.width - 10)} cy={bottom - phase * (bottom - surface)} r={1 + index % 3 * .6} stroke="#4b8192" strokeWidth=".6" fill="#e5f7ff" fillOpacity=".4" opacity={Math.sin(phase * Math.PI)}/>;
      })}</g>;
      if (channel.kind === "mix" || channel.kind === "dissolve") return <g key={key} clipPath={`url(#${clipId})`} opacity={opacity * .35}>
        <ellipse cx={center} cy={surface + (bottom - surface) * .65} rx={area.width * .48 * (channel.kind === "dissolve" ? 1 - progress : 1)} ry={8 + Math.sin(age / 300) * 3} fill={channel.color}/>
      </g>;
      if (channel.kind === "plume") return <g key={key} opacity={opacity}>
        <defs><radialGradient id={`${uid}-plume-${channelIndex}`}><stop stopColor={channel.color} stopOpacity=".5"/><stop offset="1" stopColor={channel.color} stopOpacity="0"/></radialGradient></defs>
        {Array.from({ length: count }, (_, index) => { const phase = (age / 2200 + variation(index, 8)) % 1; return <ellipse key={index} cx={center + Math.sin(index + age / 700) * phase * 15} cy={22 - phase * 74} rx={6 + phase * 16} ry={7 + phase * 19} fill={`url(#${uid}-plume-${channelIndex})`} opacity={Math.sin(phase * Math.PI)}/>; })}
      </g>;
      if (channel.kind === "flame") return <g key={key} opacity={opacity}>{[0, 1, 2].map((index) => {
        const x = center + (index - 1) * 8, height = 28 + index % 2 * 15 + Math.sin(age / 90 + index) * 5;
        return <path key={index} d={`M${x - 9} 26Q${x - 12} 9 ${x + Math.sin(age / 110) * 4} ${26 - height}Q${x + 13} 7 ${x + 9} 26Z`} fill={channel.color} opacity=".7"/>;
      })}</g>;
      if (channel.kind === "sparks") return <g key={key} opacity={opacity}>{Array.from({ length: 10 }, (_, index) => { const phase = (age / 900 + variation(index, 6)) % 1, x = center + (index % 2 ? 1 : -1) * phase * (15 + index * 3), y = 23 - phase * 55 + phase * phase * 12; return <path key={index} d={`M${x} ${y}l2 3`} stroke={channel.color} strokeWidth="1.2"/>; })}</g>;
      if (channel.kind === "flash") return <ellipse key={key} cx={center} cy="20" rx="28" ry="23" fill={channel.color} opacity={opacity * .45}/>;
      if (channel.kind === "burst") return <ellipse key={key} cx={center} cy="23" rx={5 + progress * 48} ry={2 + progress * 12} fill="none" stroke={channel.color} strokeWidth="1.5" opacity={opacity}/>;
      return null;
    })}
  </g>;
}
