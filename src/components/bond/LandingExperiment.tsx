"use client";
import { useState } from "react";
import { getMission, missionReaction } from "@/lib/learning";

export default function LandingExperiment() {
  const [metal, setMetal] = useState<"zn" | "cu">("zn");
  const zinc = metal === "zn";
  const mission = getMission(zinc ? "invisible-gas" : "copper-exception")!;
  const reaction = missionReaction(mission);
  return (
    <figure className="reaction-plate">
      <figcaption>
        <span>Figure 01</span> Metal + dilute acid <span>Room conditions</span>
      </figcaption>
      <div className="plate-drawing">
        <svg
          viewBox="0 0 520 330"
          role="img"
          aria-label={mission.observation.en}
        >
          <path d="M112 282h296" stroke="#b9b5ac" strokeWidth="1" />
          <path
            d="M182 73v169q0 17 17 17h122q17 0 17-17V73m-163 0h170"
            stroke="#77756c"
            strokeWidth="2"
            fill="none"
            strokeLinecap="round"
          />
          <path
            d="M186 156h148v86q0 12-13 12H200q-14 0-14-12Z"
            fill="#e0e8e7"
          />
          <path
            d="M186 156q36-4 73 0t75 0"
            stroke="#9aacaa"
            fill="none"
            strokeWidth="1.2"
          />
          <path d="M195 86v143" stroke="#fff" strokeWidth="4" />
          <g stroke="#898a80" strokeWidth="1">
            {[99, 123, 147, 171, 195, 219].map((y, i) => (
              <path key={y} d={`M318 ${y}h${i % 2 ? -9 : -15}`} />
            ))}
          </g>
          <g transform="rotate(13 254 214)">
            <rect
              x="237"
              y="182"
              width="31"
              height="63"
              rx="2"
              fill={zinc ? "#9b9e98" : "#ba795a"}
            />
            <path
              d="M242 188v48"
              stroke={zinc ? "#cbd0c7" : "#e4b398"}
              strokeWidth="2"
            />
          </g>
          {zinc && (
            <g fill="#fafbf8" stroke="#8ca5a0" strokeWidth="1.2">
              {[
                [265, 164, 5],
                [251, 141, 4],
                [276, 119, 3],
                [261, 96, 3],
                [284, 145, 3],
                [242, 168, 3],
              ].map(([x, y, r], i) => (
                <circle key={i} cx={x} cy={y} r={r} />
              ))}
            </g>
          )}
          <g stroke="#9c9a91" strokeWidth="1" fill="none">
            <path d="M339 157h62M188 219h-58" />
          </g>
          <g fill="#625f55" fontFamily="Arial, sans-serif" fontSize="12">
            <text x="409" y="161">
              HCl(aq)
            </text>
            <text x="86" y="223">
              {zinc ? "Zn(s)" : "Cu(s)"}
            </text>
            {zinc && (
              <text x="278" y="55">
                H₂(g)
              </text>
            )}
          </g>
        </svg>
      </div>
      <div className="plate-controls">
        <span>Change the metal</span>
        <div role="group" aria-label="Choose a metal">
          <button onClick={() => setMetal("zn")} aria-pressed={zinc}>
            Zinc
          </button>
          <button onClick={() => setMetal("cu")} aria-pressed={!zinc}>
            Copper
          </button>
        </div>
      </div>
      <div className="plate-result" aria-live="polite">
        <span className="plate-equation">{reaction?.equation}</span>
        <p>
          {zinc
            ? "Bubbles form as zinc reacts. Hydrogen gas is released."
            : "No visible reaction is recorded for copper and dilute HCl under these conditions."}
        </p>
      </div>
      <p className="plate-footnote">
        A qualitative model. The acid and conditions stay the same.
      </p>
    </figure>
  );
}
