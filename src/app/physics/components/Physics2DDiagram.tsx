"use client";
import React from "react";
import type { Physics2DId } from "@/lib/physics2dCatalog";
import type { Physics2DResult } from "@/lib/physics2d";
import type { Parameters } from "@/lib/physicsStudio";
import { canvasCoordinates } from "@/lib/canvasCoordinates";

const ink = "#47624e",
  green = "#397956",
  blue = "#3f6b82",
  red = "#ac6752";
const line = (
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  color = ink,
  dash?: string,
) => (
  <line
    x1={x1}
    y1={y1}
    x2={x2}
    y2={y2}
    stroke={color}
    strokeWidth="2"
    strokeDasharray={dash}
  />
);
const text = (
  x: number,
  y: number,
  value: React.ReactNode,
  color = ink,
  anchor: "start" | "middle" | "end" = "middle",
) => (
  <text x={x} y={y} fill={color} textAnchor={anchor} fontSize="16">
    {value}
  </text>
);
const spring = (left: number, right: number, y: number) => {
  const points = Array.from(
    { length: 25 },
    (_, i) =>
      `${left + ((right - left) * i) / 24},${y + (i === 0 || i === 24 ? 0 : i % 2 ? 10 : -10)}`,
  ).join(" ");
  return <polyline points={points} fill="none" stroke={ink} strokeWidth="2" />;
};

export default function Physics2DDiagram({
  id,
  p,
  result: r,
  time,
  onSet,
  interactive = true,
}: {
  id: Physics2DId;
  p: Parameters;
  result: Physics2DResult;
  time: number;
  onSet: (key: string, value: number) => void;
  interactive?: boolean;
}) {
  const q = r.pose;
  let body: React.ReactNode;
  switch (id) {
    case "spring": {
      const x = 300 + q.x * 240;
      body = (
        <>
          {line(55, 245, 545, 245)}
          {line(85, 120, 85, 245)}
          {line(300, 100, 300, 300, "#b9c9bd", "5 5")}
          {spring(85, x - 27, 200)}
          <rect
            x={x - 27}
            y="168"
            width="54"
            height="70"
            rx="4"
            fill="#e1ebe0"
            stroke={ink}
            strokeWidth="2"
          />
          {text(x, 155, `${p.mass} kg`)}
          {text(300, 330, "Li độ đo từ vị trí cân bằng x = 0", blue)}
          {text(300, 65, `k = ${p.stiffness} N/m · A = ${p.amplitude} m`)}
          <circle cx={x - 16} cy="240" r="5" fill={ink} />
          <circle cx={x + 16} cy="240" r="5" fill={ink} />
        </>
      );
      break;
    }
    case "projectile": {
      const a = (p.angle * Math.PI) / 180,
        flight = q.flight,
        height = (p.speed ** 2 * Math.sin(a) ** 2) / (2 * p.gravity),
        scale = Math.min(
          470 / Math.max(q.range, 0.1),
          235 / Math.max(height, 0.1),
        ),
        X = (t: number) => 65 + p.speed * Math.cos(a) * t * scale,
        Y = (t: number) =>
          325 - (p.speed * Math.sin(a) * t - 0.5 * p.gravity * t * t) * scale;
      const path = (end: number) =>
        Array.from(
          { length: 61 },
          (_, i) => `${X((end * i) / 60)},${Y((end * i) / 60)}`,
        ).join(" ");
      body = (
        <>
          {line(45, 325, 555, 325)}
          {line(65, 45, 65, 340, "#c2cfc5")}
          <polyline
            points={path(flight)}
            fill="none"
            stroke="#bbcbbd"
            strokeDasharray="4 5"
          />
          <polyline
            points={path(Math.min(time, flight))}
            fill="none"
            stroke={green}
            strokeWidth="2.5"
          />
          <circle
            cx={65 + q.x * scale}
            cy={325 - q.y * scale}
            r="9"
            fill="#d9e9d7"
            stroke={green}
            strokeWidth="2"
          />
          {text(300, 375, `Tầm xa ${q.range.toFixed(2)} m`)}
          {text(85, 60, "y (m)", blue, "start")}
          {text(545, 355, "x (m)", blue, "end")}
          {text(350, 55, `v₀ = ${p.speed} m/s · α = ${p.angle}°`)}
        </>
      );
      break;
    }
    case "incline": {
      const a = q.angle,
        start = { x: 80, y: 65 },
        end = { x: 80 + 330 * Math.cos(a), y: 65 + 330 * Math.sin(a) },
        x = start.x + ((end.x - start.x) * q.distance) / 3,
        y = start.y + ((end.y - start.y) * q.distance) / 3;
      body = (
        <>
          <path
            d={`M${start.x} ${start.y}L${end.x} ${end.y}L${start.x} ${end.y}Z`}
            fill="#e9efe7"
            stroke="#bac9b9"
          />
          {line(start.x, start.y, end.x, end.y)}
          <g transform={`translate(${x},${y - 15}) rotate(${p.angle})`}>
            <rect
              x="-18"
              y="-14"
              width="36"
              height="28"
              rx="2"
              fill="#d9e6d6"
              stroke={green}
              strokeWidth="2"
            />
          </g>
          {text(450, 90, `α = ${p.angle}°`)}
          {text(450, 120, `μₖ = ${p.friction}`)}
          {text(450, 150, `m = ${p.mass} kg`)}
          {text(300, 380, `Đo từ điểm thả: s = ${q.distance.toFixed(2)} / 3 m`)}
        </>
      );
      break;
    }
    case "collision": {
      const lo = Math.min(-2.5, q.x1 - 1, q.x2 - 1),
        hi = Math.max(2.5, q.x1 + 1, q.x2 + 1),
        s = 480 / (hi - lo),
        X = (v: number) => 60 + (v - lo) * s,
        w = 0.6 * s;
      body = (
        <>
          {line(35, 285, 565, 285)}
          {[
            { x: q.x1, m: p.mass1, color: green, n: 1 },
            { x: q.x2, m: p.mass2, color: blue, n: 2 },
          ].map((c) => (
            <g key={c.n}>
              <rect
                x={X(c.x) - w / 2}
                y="225"
                width={w}
                height="48"
                rx="4"
                fill={c.n === 1 ? "#deebde" : "#e3edf1"}
                stroke={c.color}
                strokeWidth="2"
              />
              <circle cx={X(c.x) - w * 0.3} cy="278" r="7" fill={c.color} />
              <circle cx={X(c.x) + w * 0.3} cy="278" r="7" fill={c.color} />
              {text(X(c.x), 210, `m${c.n} = ${c.m} kg`, c.color)}
            </g>
          ))}
          {text(300, 70, q.after ? "Sau va chạm" : "Trước va chạm")}
          {text(300, 110, `Hệ số đàn hồi e = ${p.restitution}`)}
          {text(300, 345, "Hai xe cùng bề rộng mô hình; vị trí theo mét", blue)}
        </>
      );
      break;
    }
    case "refraction": {
      const a = q.incidence,
        b = q.refraction;
      body = (
        <>
          <rect x="25" y="200" width="550" height="165" fill="#eaf2f4" />
          {line(25, 200, 575, 200, "#a1b9c1")}
          {line(300, 35, 300, 365, "#adbdb3", "5 5")}
          {line(
            300 - 155 * Math.sin(a),
            200 - 155 * Math.cos(a),
            300,
            200,
            red,
          )}
          {line(
            300,
            200,
            300 + 155 * Math.sin(a),
            200 - 155 * Math.cos(a),
            green,
          )}
          {!q.tir &&
            line(
              300,
              200,
              300 + 155 * Math.sin(b),
              200 + 155 * Math.cos(b),
              blue,
            )}
          <circle cx="300" cy="200" r="4" fill={ink} />
          {text(55, 70, `n₁ = ${p.n1}`, ink, "start")}
          {text(55, 330, `n₂ = ${p.n2}`, blue, "start")}
          {text(340, 45, "Pháp tuyến", blue, "start")}
          {text(180, 145, `i = ${p.angle}°`, red)}
          {text(440, 145, `i′ = ${p.angle}°`, green)}
          {text(
            415,
            335,
            q.tir
              ? "Phản xạ toàn phần"
              : `r = ${((b * 180) / Math.PI).toFixed(1)}°`,
            blue,
          )}
        </>
      );
      break;
    }
    case "waves": {
      const path = Array.from({ length: 241 }, (_, i) => {
        const u = i / 240;
        return `${60 + 480 * u},${200 - 65 * Math.sin(p.mode * Math.PI * u) * Math.cos(q.phase)}`;
      }).join(" ");
      body = (
        <>
          {line(60, 200, 540, 200, "#bdcdc0", "4 5")}
          <polyline points={path} fill="none" stroke={green} strokeWidth="3" />
          {Array.from({ length: p.mode + 1 }, (_, i) => (
            <g key={i}>
              <circle cx={60 + (480 * i) / p.mode} cy="200" r="4" fill={ink} />
              {text(60 + (480 * i) / p.mode, 240, "Nút", blue)}
            </g>
          ))}
          <rect x="50" y="155" width="9" height="90" fill="#bccabc" />
          <rect x="541" y="155" width="9" height="90" fill="#bccabc" />
          {text(300, 70, `L = ${p.length} m · Mode n = ${p.mode}`)}
          {text(
            300,
            325,
            "Biên độ hiển thị minh họa · Chuyển động chậm 20×",
            blue,
          )}
        </>
      );
      break;
    }
    case "buoyancy": {
      const edge = Math.cbrt(p.volume) * 11,
        top = 165 - edge * (1 - q.immersion);
      body = (
        <>
          <path
            d="M95 115V335H505V115"
            fill="none"
            stroke="#9eb5b9"
            strokeWidth="3"
          />
          <rect x="97" y="165" width="406" height="168" fill="#dfeff190" />
          {line(98, 165, 502, 165, "#93b7c0")}
          {line(290, 67, 290, top)}
          <rect
            x="240"
            y="30"
            width="100"
            height="48"
            rx="4"
            fill="#f3f7f0"
            stroke={ink}
          />
          {text(290, 61, `${r.readings[2].value.toFixed(2)} N`)}
          <rect
            x={290 - edge / 2}
            y={top}
            width={edge}
            height={edge}
            rx="3"
            fill="#d8e3d3"
            stroke={green}
            strokeWidth="2"
          />
          {text(430, 140, "Mực chất lỏng", blue)}
          {text(300, 375, `ρ = ${p.density} kg/m³ · Chìm ${p.immersion}%`)}
        </>
      );
      break;
    }
    case "freefall": {
      const y = 65 + (1 - q.height / p.height) * 250;
      body = (
        <>
          {line(170, 65, 170, 315, "#9ab29f")}
          {Array.from({ length: 6 }, (_, i) => (
            <g key={i}>
              {line(163, 65 + i * 50, 177, 65 + i * 50)}
              {text(
                150,
                70 + i * 50,
                `${(p.height * (1 - i / 5)).toFixed(0)} m`,
                blue,
                "end",
              )}
            </g>
          ))}
          {line(290, 65, 290, 315, "#bbcbbc", "4 5")}
          {line(120, 340, 490, 340)}
          <circle
            cx="290"
            cy={y}
            r="15"
            fill="#dbe8d6"
            stroke={green}
            strokeWidth="2"
          />
          {text(450, 130, `m = ${p.mass} kg`)}
          {text(450, 170, `g = ${p.gravity} m/s²`)}
          {text(450, 245, `v ↓ ${q.speed.toFixed(2)} m/s`, blue)}
          {text(300, 380, "Không mô phỏng nảy; đọc v ngay trước va chạm", blue)}
        </>
      );
      break;
    }
    case "newton": {
      const x = 90 + (q.distance / 5) * 410;
      body = (
        <>
          {line(50, 280, 555, 280)}
          {Array.from({ length: 6 }, (_, i) => (
            <g key={i}>
              {line(90 + i * 82, 280, 90 + i * 82, 291)}
              {text(90 + i * 82, 318, `${i} m`, blue)}
            </g>
          ))}
          <rect
            x={x - 27}
            y="220"
            width="54"
            height="48"
            rx="4"
            fill="#dce8d7"
            stroke={green}
            strokeWidth="2"
          />
          <circle cx={x - 17} cy="273" r="7" fill={ink} />
          <circle cx={x + 17} cy="273" r="7" fill={ink} />
          {line(x + 28, 242, x + 28 + Math.min(55, p.force * 3), 242, green)}
          {line(x - 28, 242, x - 28 - Math.min(45, q.friction * 3), 242, red)}
          {text(
            300,
            70,
            `F kéo → ${p.force} N · F ma sát ← ${q.friction.toFixed(2)} N`,
          )}
          {text(300, 110, `Khối lượng ${p.mass} kg`)}
          {text(
            300,
            375,
            "Đo trên đoạn 5 m; không có lực va chạm cuối đường",
            blue,
          )}
        </>
      );
      break;
    }
    case "hooke": {
      const end = 230 + q.extension * 400;
      body = (
        <>
          {line(60, 245, 550, 245)}
          {line(80, 120, 80, 245)}
          {spring(80, end - 25, 185)}
          <rect
            x={end - 25}
            y="155"
            width="50"
            height="82"
            rx="4"
            fill="#e1ebda"
            stroke={green}
            strokeWidth="2"
          />
          {line(230, 110, 230, 290, "#b6c7b7", "4 5")}
          {line(230, 285, end, 285, blue)}
          {text(
            (230 + end) / 2,
            320,
            `Δl = ${(q.extension * 100).toFixed(2)} cm`,
            blue,
          )}
          {text(300, 65, `F = ${p.force} N · k = ${p.stiffness} N/m`)}
          {text(
            300,
            375,
            "Vị trí đo cân bằng; lò xo không vượt miền lý tưởng",
            blue,
          )}
        </>
      );
      break;
    }
    case "network": {
      const parallel = Boolean(p.parallel);
      body = (
        <>
          <g fill="none" stroke={ink} strokeWidth="2">
            <path d="M80 185V100H220 M80 215V310H520V100H485" />
            {parallel ? (
              <>
                <path d="M180 100V250H275 M345 250H450V100 M220 100H275 M345 100H455" />
                <rect x="275" y="85" width="70" height="30" fill="#edf4eb" />
                <rect x="275" y="235" width="70" height="30" fill="#edf4eb" />
              </>
            ) : (
              <>
                <rect x="220" y="85" width="70" height="30" fill="#edf4eb" />
                <path d="M290 100H350" />
                <rect x="350" y="85" width="70" height="30" fill="#edf4eb" />
                <path d="M420 100H455" />
              </>
            )}
            {line(60, 185, 100, 185)}
            {line(68, 215, 92, 215)}
          </g>
          {text(80, 155, `${p.voltage} V`)}
          {text(parallel ? 310 : 255, 65, `R₁ ${p.resistance1} Ω`)}
          {text(
            parallel ? 310 : 385,
            parallel ? 285 : 65,
            `R₂ ${p.resistance2} Ω`,
          )}
          <g
            role={interactive ? "button" : undefined}
            tabIndex={interactive ? 0 : undefined}
            aria-label={p.closed ? "Ngắt công tắc" : "Đóng công tắc"}
            onClick={
              interactive ? () => onSet("closed", p.closed ? 0 : 1) : undefined
            }
            onKeyDown={(e) => {
              if (interactive && (e.key === "Enter" || e.key === " ")) {
                e.preventDefault();
                onSet("closed", p.closed ? 0 : 1);
              }
            }}
            style={{ cursor: "pointer" }}
          >
            <rect
              x="449"
              y="65"
              width="45"
              height="65"
              rx="5"
              fill="transparent"
            />
            <path
              d={p.closed ? "M455 100H485" : "M455 100L481 78"}
              stroke={green}
              strokeWidth="3"
            />
            <circle cx="455" cy="100" r="3" fill={ink} />
            <circle cx="485" cy="100" r="3" fill={ink} />
          </g>
          {text(
            300,
            365,
            p.closed
              ? parallel
                ? "Mạch kín · Hai nhánh song song"
                : "Mạch kín · Hai điện trở nối tiếp"
              : "Mạch hở · Chọn công tắc để đóng",
          )}
        </>
      );
      break;
    }
    case "rc":
      body = (
        <>
          <g fill="none" stroke={ink} strokeWidth="2">
            <path d="M100 185V100H240 M320 100H470V190 M470 210V310H100V215" />
            <rect x="240" y="85" width="80" height="30" fill="#edf4ea" />
            {line(445, 190, 495, 190, blue)}
            {line(445, 210, 495, 210, blue)}
            {p.discharge ? (
              line(100, 185, 100, 215)
            ) : (
              <>
                {line(80, 185, 120, 185)}
                {line(88, 215, 112, 215)}
              </>
            )}
          </g>
          <rect
            x="447"
            y="192"
            width="46"
            height="16"
            fill={blue}
            opacity={(q.voltage / p.voltage) * 0.6}
          />
          {text(280, 65, `${p.resistance} Ω`)}
          {text(400, 265, `${p.capacitance} µF`, blue)}
          {text(100, 150, p.discharge ? "Nguồn đã tách" : `${p.voltage} V`)}
          {text(
            300,
            365,
            p.discharge
              ? "Xả tụ qua điện trở R"
              : "Nguồn nạp tụ qua điện trở R",
          )}
        </>
      );
      break;
    case "interference": {
      const hue = (270 * (700 - p.wavelength)) / 300,
        color = `hsl(${hue} 75% 65%)`,
        detector = 200 - (p.position / 5) * 130;
      body = (
        <>
          <circle cx="60" cy="200" r="9" fill={color} stroke={ink} />
          {line(70, 200, 180, 183, "#d5dfd4")}
          {line(70, 200, 180, 217, "#d5dfd4")}
          <path
            d="M180 70V177 M180 189V211 M180 223V330"
            stroke={ink}
            strokeWidth="5"
          />
          {line(180, 183, 460, 70, "#d7e1d7")}
          {line(180, 183, 460, 330, "#d7e1d7")}
          {line(180, 217, 460, 70, "#d7e1d7")}
          {line(180, 217, 460, 330, "#d7e1d7")}
          <rect x="460" y="70" width="45" height="260" fill="#253a2e" />
          {Array.from({ length: 130 }, (_, i) => {
            const x = (1 - i / 65) * 5,
              intensity = Math.cos((Math.PI * x) / q.spacing) ** 2;
            return (
              <rect
                key={i}
                x="461"
                y={70 + i * 2}
                width="43"
                height="2.1"
                fill={color}
                opacity={intensity}
              />
            );
          })}
          {line(440, detector, 520, detector, red)}
          {text(535, detector + 5, `${p.position} mm`, red, "start")}
          {text(180, 45, `a = ${p.separation} mm`)}
          {text(330, 365, `D = ${p.screenDistance} m · λ = ${p.wavelength} nm`)}
          {text(75, 240, "Nguồn")}
        </>
      );
      break;
    }
    case "gas": {
      const piston = 130 + p.volume * 30;
      body = (
        <>
          <path
            d="M100 90V310H535 M100 90H535"
            fill="none"
            stroke="#a4b8a6"
            strokeWidth="3"
          />
          <rect
            x="102"
            y="93"
            width={piston - 102}
            height="214"
            fill="#e9f2e5"
          />
          {Array.from({ length: Math.round(p.moles * 100) }, (_, i) => (
            <circle
              key={i}
              cx={112 + (((i % 6) + 0.5) / 6) * (piston - 124)}
              cy={115 + Math.floor(i / 6) * 36}
              r="4"
              fill="#669273"
            />
          ))}
          <g
            onPointerDown={
              interactive
                ? (e) =>
                    e.currentTarget.ownerSVGElement?.setPointerCapture(
                      e.pointerId,
                    )
                : undefined
            }
            style={{ cursor: "ew-resize" }}
          >
            <rect
              x={piston - 5}
              y="92"
              width="10"
              height="216"
              rx="2"
              fill="#b9cab6"
              stroke={ink}
            />
            {line(piston, 200, 550, 200)}
          </g>
          {text(
            300,
            55,
            `${(q.pressure / 1000).toFixed(2)} kPa · ${p.temperature} K`,
          )}
          {text(300, 350, "Kéo piston hoặc thay V trong bảng thông số", blue)}
          {text(
            300,
            385,
            "Chấm đại diện cho khí; không mô phỏng từng phân tử",
            blue,
          )}
        </>
      );
      break;
    }
    case "calorimetry": {
      const fluid = (x: number, T: number, label: string) => (
        <g>
          <path
            d={`M${x} 95V305H${x + 140}V95`}
            fill="none"
            stroke="#9db4b5"
            strokeWidth="3"
          />
          <rect
            x={x + 2}
            y="155"
            width="136"
            height="148"
            fill={`hsl(${220 - T * 2} 35% 80%)`}
          />
          {text(x + 70, 137, `${T.toFixed(1)} °C`)}
          {text(x + 70, 342, label, blue)}
        </g>
      );
      body = (
        <>
          {fluid(105, q.T1, "Bình 1")}
          {fluid(355, q.T2, "Bình 2")}
          <rect
            x="245"
            y="205"
            width="110"
            height="18"
            fill="#c5cfbc"
            stroke={ink}
          />
          {text(300, 190, q.heatFlow >= 0 ? "Q →" : "← Q", red)}
          {text(300, 55, `H = ${p.conductance} W/K · Không mất nhiệt ra ngoài`)}
          {text(
            300,
            385,
            "Màu mã hóa nhiệt độ, không phải màu thật của nước",
            blue,
          )}
        </>
      );
      break;
    }
    case "hydrostatics": {
      const y = 85 + (p.depth / 3) * 235,
        a = ((-100 + Math.min(1, q.gauge / 450000) * 200) * Math.PI) / 180;
      body = (
        <>
          <path
            d="M155 65V335H415V65"
            fill="none"
            stroke="#9ab2b6"
            strokeWidth="3"
          />
          <rect x="157" y="85" width="256" height="248" fill="#e1eef090" />
          {line(157, 85, 413, 85, "#96b4bd")}
          {line(125, 85, 125, y, blue)}
          {line(116, 85, 134, 85, blue)}
          {line(116, y, 134, y, blue)}
          {text(100, (85 + y) / 2, `${p.depth} m`, blue, "end")}
          <circle cx="300" cy={y} r="6" fill={green} />
          <path
            d={`M300 ${y}H455V160H475`}
            fill="none"
            stroke={ink}
            strokeWidth="2"
          />
          <circle cx="510" cy="160" r="45" fill="#f3f7f1" stroke={ink} />
          {line(510, 160, 510 + Math.sin(a) * 32, 160 - Math.cos(a) * 32, red)}
          {text(510, 232, `${(q.gauge / 1000).toFixed(2)}`, ink)}
          {text(510, 255, "kPa dư", blue)}
          {text(300, 380, `ρ = ${p.density} kg/m³ · S = ${p.area} cm²`)}
        </>
      );
      break;
    }
    case "reflection": {
      const a = q.angle,
        h = p.distance,
        scale = Math.min(2.4, 210 / (h * Math.tan(a))),
        dy = h * scale,
        dx = dy * Math.tan(a),
        x = 300 - dx;
      body = (
        <>
          <rect x="30" y="220" width="540" height="10" fill="#d4dfd4" />
          {line(30, 220, 570, 220)}
          {line(300, 40, 300, 370, "#bcc9bf", "5 5")}
          {line(x, 220 - dy, 300, 220, red)}
          {line(300, 220, 300 + dx, 220 - dy, green)}
          {line(300, 220, x, 220 + dy, green, "5 5")}
          <circle cx={x} cy={220 - dy} r="6" fill={red} />
          <circle
            cx={x}
            cy={220 + dy}
            r="6"
            fill="none"
            stroke={red}
            strokeDasharray="3 3"
          />
          {text(x, 220 - dy - 16, "Vật", red)}
          {text(x, 220 + dy + 24, "Ảnh ảo", red)}
          {text(370, 55, "Pháp tuyến", blue)}
          {text(
            300,
            390,
            `i = r = ${p.angle}° · Vật và ảnh cách gương ${p.distance} cm`,
          )}
        </>
      );
      break;
    }
    default:
      body = text(300, 200, "Bàn thực hành chuyên dụng");
  }
  return (
    <svg
      className="physics-research-diagram"
      viewBox="0 0 600 400"
      role="img"
      aria-hidden={!interactive || undefined}
      aria-label={`${id}: ${r.status}`}
      onPointerMove={(e) => {
        if (
          !interactive ||
          id !== "gas" ||
          !e.currentTarget.hasPointerCapture(e.pointerId)
        )
          return;
        const point = canvasCoordinates(
          e.clientX,
          e.clientY,
          e.currentTarget.getBoundingClientRect(),
          600,
          400,
        );
        if (point)
          onSet(
            "volume",
            Math.round(Math.min(10, Math.max(1, (point.x - 130) / 30)) * 4) / 4,
          );
      }}
      onPointerUp={(e) => {
        if (e.currentTarget.hasPointerCapture(e.pointerId))
          e.currentTarget.releasePointerCapture(e.pointerId);
      }}
      onPointerCancel={(e) => {
        if (e.currentTarget.hasPointerCapture(e.pointerId))
          e.currentTarget.releasePointerCapture(e.pointerId);
      }}
    >
      {body}
    </svg>
  );
}
