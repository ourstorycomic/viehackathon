"use client";
import { useEffect, useId, useState } from "react";
import type { Mission, Locale } from "@/lib/learning";

export default function ExperimentStage({
  mission,
  locale,
  ran,
  running,
  particleView,
}: {
  mission: Mission;
  locale: Locale;
  ran: boolean;
  running: boolean;
  particleView: boolean;
}) {
  const id = useId().replace(/:/g, "");
  const [mixed, setMixed] = useState(false);
  useEffect(() => {
    setMixed(false);
    if (!running) return;
    const timer = window.setTimeout(() => setMixed(true), 1100);
    return () => window.clearTimeout(timer);
  }, [running]);
  const visible = ran || (running && mixed);
  const solid = visible && mission.kind === "solid";
  const gas = visible && mission.kind === "gas";
  const metal =
    mission.kind === "none" ||
    mission.kind === "deposit" ||
    mission.id === "invisible-gas";
  const blue = mission.id === "blue-mystery" || mission.id === "metal-swap";
  const liquid = blue
    ? visible && mission.kind === "deposit"
      ? "#9eae88"
      : "#9fc9db"
    : "#dce7d6";
  const species: Record<
    string,
    { before: string[]; after: string[]; phase: string }
  > = {
    "blue-mystery": {
      before: ["Cu²⁺", "SO₄²⁻", "Na⁺", "OH⁻"],
      after: ["Na⁺", "SO₄²⁻"],
      phase: "Cu(OH)₂(s)",
    },
    "invisible-gas": {
      before: ["H⁺", "Cl⁻"],
      after: ["Zn²⁺", "Cl⁻"],
      phase: "H₂(g)",
    },
    "copper-exception": {
      before: ["H⁺", "Cl⁻"],
      after: ["H⁺", "Cl⁻"],
      phase: "Cu(s)",
    },
    "chalk-detective": {
      before: ["H⁺", "Cl⁻"],
      after: ["Ca²⁺", "Cl⁻"],
      phase: "CO₂(g)",
    },
    "silver-lining": {
      before: ["Ag⁺", "NO₃⁻", "Na⁺", "Cl⁻"],
      after: ["Na⁺", "NO₃⁻"],
      phase: "AgCl(s)",
    },
    "metal-swap": {
      before: ["Cu²⁺", "SO₄²⁻"],
      after: ["Fe²⁺", "SO₄²⁻"],
      phase: "Cu(s)",
    },
  };
  const model = species[mission.id];
  const ions = visible ? model.after : model.before;
  return (
    <div
      className={`experiment-stage ${running ? "is-running" : ""} ${ran ? "has-run" : ""}`}
    >
      <div className="stage-meta">
        <span>
          {particleView
            ? locale === "vi"
              ? "MÔ HÌNH HẠT · MINH HỌA"
              : "PARTICLE MODEL · SCHEMATIC"
            : locale === "vi"
              ? "MÔ PHỎNG QUAN SÁT"
              : "OBSERVATION MODEL"}
        </span>
        <span>
          25 °C · {locale === "vi" ? "Áp suất phòng" : "Room conditions"}
        </span>
      </div>
      <svg
        viewBox="0 0 600 360"
        role="img"
        aria-label={
          ran
            ? mission.observation[locale]
            : locale === "vi"
              ? "Dụng cụ ảo sẵn sàng cho thí nghiệm"
              : "Virtual apparatus ready for the experiment"
        }
      >
        <defs>
          <pattern
            id={`grid${id}`}
            width="24"
            height="24"
            patternUnits="userSpaceOnUse"
          >
            <circle cx="1" cy="1" r="1" fill="#9aaa8b" opacity=".25" />
          </pattern>
          <linearGradient id={`glass${id}`}>
            <stop stopColor="#ffffff99" />
            <stop offset=".45" stopColor="#ffffff15" />
            <stop offset="1" stopColor="#ffffff80" />
          </linearGradient>
          <clipPath id={`clip${id}`}>
            <path d="M212 114v164q0 16 16 16h144q16 0 16-16V114Z" />
          </clipPath>
        </defs>
        <rect width="600" height="360" fill={`url(#grid${id})`} />
        <ellipse
          cx="300"
          cy="306"
          rx="128"
          ry="12"
          fill="#55724e"
          opacity=".09"
        />
        <g clipPath={`url(#clip${id})`}>
          <rect
            className="stage-liquid"
            x="214"
            y="179"
            width="172"
            height="115"
            fill={liquid}
            opacity=".8"
          />
          <path
            className={running ? "liquid-surface is-mixing" : "liquid-surface"}
            d="M214 179 Q250 174 300 179 T386 179 L386 185 L214 185Z"
            fill={liquid}
            opacity=".9"
          />
          {running && (
            <g
              className="pour-ripples"
              fill="none"
              stroke="#edf7f5"
              strokeWidth="1.6"
            >
              <ellipse cx="338" cy="180" rx="12" ry="3" />
              <ellipse cx="338" cy="180" rx="23" ry="5" />
            </g>
          )}
          {solid && (
            <g
              className="solid-cloud"
              fill={mission.id === "blue-mystery" ? "#438cb5" : "#fafaf5"}
            >
              {Array.from({ length: 24 }, (_, i) => (
                <circle
                  key={i}
                  cx={225 + ((i * 23) % 147)}
                  cy={205 + ((i * 17) % 76)}
                  r={5 + (i % 4)}
                />
              ))}
            </g>
          )}
          {solid && (
            <path
              d="M214 275q33-20 58-4t57-4 59 8v20H214Z"
              fill={mission.id === "blue-mystery" ? "#5198be" : "#f9faf4"}
            />
          )}
          <rect
            x="213"
            y="120"
            width="174"
            height="175"
            fill={`url(#glass${id})`}
          />
          {metal && (
            <g transform="rotate(12 280 240)">
              <rect
                x="270"
                y="211"
                width="27"
                height={visible && mission.id === "invisible-gas" ? "48" : "72"}
                rx="3"
                fill={mission.id === "copper-exception" ? "#bd825d" : "#92998f"}
              />
              {visible && mission.kind === "deposit" && (
                <path d="M271 235h25v42h-25Z" fill="#c28a58" />
              )}
            </g>
          )}
          {mission.id === "chalk-detective" && (
            <path d="m259 283 11-28 21 6 9 21Z" fill="#e7e2cf" />
          )}
          {gas &&
            Array.from({ length: 12 }, (_, i) => (
              <circle
                key={i}
                className="gas-particle"
                style={{ animationDelay: `${i * 0.19}s` }}
                cx={240 + ((i * 31) % 120)}
                cy={267 - ((i * 19) % 90)}
                r={3 + (i % 5)}
                fill="#ffffff60"
                stroke="#749a81"
                strokeWidth="1"
              />
            ))}
          {particleView && (
            <g>
              {Array.from({ length: 8 }, (_, i) => (
                <g
                  key={i}
                  transform={`translate(${237 + (i % 4) * 39},${203 + Math.floor(i / 4) * 37})`}
                >
                  <circle
                    r="13"
                    fill={
                      ions[i % ions.length].includes("⁺")
                        ? "#447f9e"
                        : "#80a45f"
                    }
                    stroke="white"
                    strokeWidth="1.3"
                  />
                  <text textAnchor="middle" y="2.5" fill="white" fontSize="7">
                    {ions[i % ions.length]}
                  </text>
                </g>
              ))}
            </g>
          )}
          {particleView && visible && (
            <g>
              <rect
                x="255"
                y={gas ? 151 : 272}
                width="93"
                height="17"
                rx="4"
                fill="#f5f8ef"
              />
              <text
                x="302"
                y={gas ? 163 : 284}
                textAnchor="middle"
                fill="#355d43"
                fontSize="10"
                fontFamily="monospace"
              >
                {model.phase}
              </text>
            </g>
          )}
        </g>
        <path
          d="M210 110v168q0 19 19 19h142q19 0 19-19V110m-187 0h194"
          stroke="#6b8e7d"
          strokeWidth="3"
          strokeLinecap="round"
          fill="none"
        />
        <path d="M223 129v138" stroke="white" strokeWidth="4" opacity=".75" />
        <g stroke="#8da89a" strokeWidth="1.4">
          {[143, 166, 189, 212, 235, 258].map((y, i) => (
            <path key={y} d={`M367 ${y}h${i % 2 ? -11 : -18}`} />
          ))}
        </g>
        <g
          className={`pour-reagent ${running ? "pour-active" : ""}`}
          transform="translate(435 63)"
        >
          <g className="reagent-bottle">
            <rect
              width="46"
              height="75"
              rx="7"
              fill="#eff3e9"
              stroke="#8ca18d"
              strokeWidth="2"
            />
            <rect
              x="7"
              y="34"
              width="32"
              height="32"
              rx="3"
              fill={mission.color}
              opacity=".6"
            />
            <path
              d="M14 0v-10h18V0"
              stroke="#8ca18d"
              strokeWidth="2"
              fill="#f4f5ec"
            />
            <text
              x="23"
              y="52"
              textAnchor="middle"
              fill="#365844"
              fontSize="10"
              fontFamily="monospace"
            >
              {mission.formulas[1]}
            </text>
          </g>
        </g>
        {running && (
          <g className="pour-flow" fill="none" strokeLinecap="round">
            <path
              className="pour-stream"
              d="M373 68 C363 102 340 134 338 179"
              stroke={mission.color}
              strokeWidth="5"
              opacity=".8"
            />
            <path
              d="M373 68 C363 102 340 134 338 179"
              stroke="#f4fbf8"
              strokeWidth="1.3"
              opacity=".85"
            />
            {[0, 1, 2].map((index) => (
              <circle
                key={index}
                className="pour-droplet"
                cx={336 + index * 4}
                cy={166 - index * 14}
                r={1.7 + index * 0.3}
                fill={mission.color}
                style={{ animationDelay: `${index * 0.1}s` }}
              />
            ))}
          </g>
        )}
        <g fill="#687c63" fontSize="10" fontFamily="monospace">
          <text x="92" y="188">
            {mission.formulas[0]}
          </text>
          <path d="M148 184h49" stroke="#8da48b" strokeWidth="1" />
          <text x="405" y="256">
            {visible
              ? locale === "vi"
                ? "QUAN SÁT KỸ"
                : "LOOK CLOSER"
              : locale === "vi"
                ? "SẴN SÀNG"
                : "READY WHEN YOU ARE"}
          </text>
        </g>
      </svg>
      <div className="stage-legend">
        {particleView ? (
          <>
            <span>
              <i style={{ background: "#447f9e" }} />
              {locale === "vi" ? "Ion dương" : "Positive ions"}
            </span>
            <span>
              <i style={{ background: "#80a45f" }} />
              {locale === "vi" ? "Ion âm" : "Negative ions"}
            </span>
            <span>
              {locale === "vi"
                ? "Không theo tỉ lệ hoặc số lượng thực"
                : "Not to scale or stoichiometric count"}
            </span>
          </>
        ) : (
          <>
            <span>
              {mission.formulas[0]} + {mission.formulas[1]}
            </span>
            <span>
              {locale === "vi"
                ? "Minh họa định tính · không có đo lường thực"
                : "Qualitative visualization · no measured quantities"}
            </span>
          </>
        )}
      </div>
      {particleView && (
        <p className="species-caption">
          {locale === "vi"
            ? visible
              ? "Ion hòa tan sau phản ứng"
              : "Các ion theo dõi trong hai chất đầu"
            : visible
              ? "Dissolved ions after the reaction"
              : "Ions tracked across both starting reagents"}
          : {ions.join(", ")}.{" "}
          {visible
            ? `${locale === "vi" ? "Chất khác" : "Other phase"}: ${model.phase}.`
            : ""}{" "}
          {locale === "vi"
            ? "Sơ đồ chỉ minh họa các loại hạt, không biểu diễn số lượng hay chuyển động thực."
            : "The schematic shows species, not their exact quantities or motion."}
        </p>
      )}
    </div>
  );
}
