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
  const area = geometry.contentArea;
  const bottom = area.y + area.height - 2;
  const center = area.x + area.width / 2;
  const surface = Math.max(area.y, Math.min(bottom - 2, surfaceY));
  const height = Math.max(8, bottom - surface);
  const time = elapsed / 1000;
  const mouth = area.y;
  return <g className="dat-vessel-effects" aria-hidden="true" data-reaction-effects={presentation.channels.map((channel) => channel.kind).join(" ")}>
    <defs>
      <radialGradient id={`${uid}-plume`}><stop stopColor="#d7dde2" stopOpacity="0.55" /><stop offset="1" stopColor="#d7dde2" stopOpacity="0" /></radialGradient>
    </defs>
    {presentation.channels.map((channel, channelIndex) => {
      const opacity = channelActivity(channel, elapsed);
      const age = Math.max(0, elapsed - channel.delayMs);
      const progress = Math.min(1, age / Math.max(1, channel.durationMs));
      const count = channel.intensity === "high" ? 18 : channel.intensity === "medium" ? 12 : 8;
      const key = `${channel.kind}-${channelIndex}`;
      if (channel.kind === "mix") return <g key={key} clipPath={`url(#${clipId})`}>
        <rect x={area.x} y={surface} width={area.width} height={height + 4} fill={channel.color} opacity={Math.min(0.72, elapsed / 2800)} />
        {Array.from({ length: 3 }, (_, index) => <path key={index} d={`M${area.x - 4} ${surface + height * (0.2 + index * 0.22)} C${center} ${surface + height * 0.85} ${center} ${surface + 4} ${area.x + area.width + 4} ${surface + height * (0.3 + index * 0.16)}`} stroke={channel.color} strokeWidth={3 + index} fill="none" opacity={opacity * 0.45} />)}
      </g>;
      if (channel.kind === "dissolve") return <ellipse key={key} clipPath={`url(#${clipId})`} cx={center} cy={bottom - 4} rx={area.width * 0.28 * Math.max(0, 1 - progress)} ry="6" fill={channel.color} opacity={0.75 * Math.max(0, 1 - progress)} />;
      if (channel.kind === "precipitate") return <g key={key} clipPath={`url(#${clipId})`}>
        {Array.from({ length: count + 6 }, (_, index) => {
          const fall = Math.min(1, age / (channel.durationMs * (0.35 + variation(index, 3) * 0.65)));
          return <ellipse key={index} cx={area.x + 6 + variation(index, 2) * (area.width - 12)} cy={surface + (height - 8) * fall} rx={1.3 + variation(index, 4)} ry="1.1" fill={channel.color} opacity={Math.min(1, age / 250)} />;
        })}
        <path d={`M${area.x} ${bottom - progress * 8} Q${center} ${bottom - 6 - progress * 8} ${area.x + area.width} ${bottom - progress * 8} L${area.x + area.width} ${bottom + 6} L${area.x} ${bottom + 6} Z`} fill={channel.color} opacity={0.85 * progress} />
      </g>;
      if (channel.kind === "bubbles") return <g key={key} clipPath={`url(#${clipId})`} opacity={opacity}>{Array.from({ length: count }, (_, index) => {
        const period = 1.15 + variation(index, 3) * 0.9;
        const phase = (time / period + variation(index, 4)) % 1;
        const radius = 2.4 + variation(index, 2) * 2.2;
        const x = area.x + 6 + variation(index, 1) * (area.width - 12);
        const y = bottom - phase * height;
        return <g key={index} opacity={Math.sin(phase * Math.PI)}>
          <circle cx={x} cy={y} r={radius} fill="#f4fbff" fillOpacity="0.35" stroke="#3f7384" strokeWidth="0.8" />
          <circle cx={x - radius * 0.28} cy={y - radius * 0.32} r={radius * 0.28} fill="#ffffff" />
        </g>;
      })}
      {[0, 1, 2].map((index) => <ellipse key={`ripple-${index}`} cx={center} cy={surface} rx={4 + ((time * 18 + index * 7) % (area.width * 0.42))} ry="1.4" fill="none" stroke="#7ea8b4" strokeWidth="0.7" opacity="0.7" />)}
      </g>;
      if (channel.kind === "plume") return <g key={key} opacity={opacity}>{Array.from({ length: count }, (_, index) => {
        const phase = (time / (2 + variation(index, 2)) + variation(index, 3)) % 1;
        return <circle key={index} cx={center + (variation(index, 1) - 0.5) * area.width * 0.5} cy={mouth - phase * 70} r={4 + phase * 14} fill={channel.color} fillOpacity={0.28 * Math.sin(phase * Math.PI)} />;
      })}</g>;
      if (channel.kind === "flame") return <g key={key} opacity={opacity}>{[0, 1, 2, 3].map((index) => {
        const x = center + (index - 1.5) * 7;
        const flameHeight = 26 + (index % 2) * 12 + Math.sin(time * 11 + index) * 4;
        return <path key={index} d={`M${x - 6} ${mouth + 4} Q${x - 8} ${mouth - flameHeight * 0.45} ${x + Math.sin(time * 10) * 2} ${mouth - flameHeight} Q${x + 8} ${mouth - flameHeight * 0.4} ${x + 6} ${mouth + 4} Z`} fill={channel.color} opacity="0.85" />;
      })}</g>;
      if (channel.kind === "sparks") return <g key={key} opacity={opacity}>{Array.from({ length: 8 }, (_, index) => {
        const phase = (time + variation(index, 6)) % 1;
        const x = center + (variation(index, 2) - 0.5) * phase * 36;
        const y = mouth - phase * 48 + phase * phase * 16;
        return <line key={index} x1={x} y1={y} x2={x} y2={y + 4} stroke={channel.color} strokeWidth="1.3" />;
      })}</g>;
      if (channel.kind === "flash") return <ellipse key={key} cx={center} cy={mouth} rx="26" ry="18" fill={channel.color} opacity={opacity * 0.4} />;
      if (channel.kind === "burst") return <ellipse key={key} cx={center} cy={mouth} rx={6 + progress * 40} ry={2 + progress * 10} fill="none" stroke={channel.color} strokeWidth="1.4" opacity={opacity} />;
      return null;
    })}
  </g>;
}
