"use client";
import React, { useMemo } from "react";
import { physics2DPlot } from "@/lib/physics2d";
import type { Physics2DId } from "@/lib/physics2dCatalog";
import type { Parameters, SimulationState } from "@/lib/physicsStudio";

const number = (n: number) =>
  Math.abs(n) >= 10000 || (Math.abs(n) > 0 && Math.abs(n) < 0.001)
    ? n.toExponential(1)
    : Number(n.toFixed(3)).toString();
export default function Physics2DPlot({
  id,
  p,
  state,
}: {
  id: Physics2DId;
  p: Parameters;
  state: SimulationState;
}) {
  const graph = useMemo(() => {
    const definition = physics2DPlot(id, p, state),
      xs = Array.from(
        { length: 361 },
        (_, i) =>
          definition.min + ((definition.max - definition.min) * i) / 360,
      );
    const first = xs.map(definition.sample),
      second = definition.second ? xs.map(definition.second) : [],
      finite = [...first, ...second].filter(Number.isFinite);
    let low = Math.min(0, ...finite),
      high = Math.max(0, ...finite);
    if (high - low < 1e-10) {
      low -= 0.5;
      high += 0.5;
    } else {
      const padding = (high - low) * 0.08;
      low -= padding;
      high += padding;
    }
    const X = (x: number) =>
        75 + ((x - definition.min) / (definition.max - definition.min)) * 480,
      Y = (y: number) => 315 - ((y - low) / (high - low)) * 240;
    const path = (ys: number[]) => {
      let pen = false;
      return ys
        .map((y, i) => {
          if (!Number.isFinite(y)) {
            pen = false;
            return "";
          }
          const segment = `${pen ? "L" : "M"}${X(xs[i]).toFixed(2)} ${Y(y).toFixed(2)}`;
          pen = true;
          return segment;
        })
        .join(" ");
    };
    const marker = definition.sample(definition.marker);
    return {
      definition,
      low,
      high,
      X,
      Y,
      firstPath: path(first),
      secondPath: path(second),
      marker,
    };
  }, [id, p, state]);
  const d = graph.definition;
  return (
    <svg
      className="physics-research-plot"
      viewBox="0 0 600 400"
      role="img"
      aria-label={`Đồ thị ${d.yLabel} theo ${d.xLabel}`}
    >
      <text x="75" y="32" fontSize="16" fill="#3e6450">
        {d.yLabel}
        {d.yUnit && ` (${d.yUnit})`}
      </text>
      {Array.from({ length: 5 }, (_, i) => {
        const y = 315 - (240 * i) / 4,
          v = graph.low + ((graph.high - graph.low) * i) / 4,
          x = 75 + (480 * i) / 4,
          xx = d.min + ((d.max - d.min) * i) / 4;
        return (
          <g key={i}>
            <line x1="75" y1={y} x2="555" y2={y} stroke="#e1e9e1" />
            <line x1={x} y1="75" x2={x} y2="315" stroke="#edf1eb" />
            <text
              x="62"
              y={y + 4}
              textAnchor="end"
              fontSize="13"
              fill="#526e59"
            >
              {number(v)}
            </text>
            <text
              x={x}
              y="340"
              textAnchor="middle"
              fontSize="13"
              fill="#526e59"
            >
              {number(xx)}
            </text>
          </g>
        );
      })}
      <path d="M75 75V315H555" fill="none" stroke="#8fa895" />
      <path
        d={graph.firstPath}
        fill="none"
        stroke="#397956"
        strokeWidth="2.5"
      />
      {graph.secondPath && (
        <path
          d={graph.secondPath}
          fill="none"
          stroke="#b57853"
          strokeWidth="2.5"
        />
      )}
      {Number.isFinite(graph.marker) &&
        d.marker >= d.min &&
        d.marker <= d.max && (
          <>
            <line
              x1={graph.X(d.marker)}
              y1="75"
              x2={graph.X(d.marker)}
              y2="315"
              stroke="#a4b8a2"
              strokeDasharray="4 5"
            />
            <circle
              cx={graph.X(d.marker)}
              cy={graph.Y(graph.marker)}
              r="5"
              fill="#397956"
              stroke="white"
              strokeWidth="2"
            />
          </>
        )}
      <text x="315" y="378" textAnchor="middle" fontSize="14" fill="#59735f">
        {d.xLabel}
        {d.xUnit && ` (${d.xUnit})`}
      </text>
      {d.secondLabel && (
        <>
          <text x="350" y="32" fontSize="13" fill="#397956">
            — Bình 1
          </text>
          <text x="450" y="32" fontSize="13" fill="#b57853">
            — {d.secondLabel}
          </text>
        </>
      )}
    </svg>
  );
}
