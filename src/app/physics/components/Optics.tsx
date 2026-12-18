"use client";
import React, { useRef, useState } from "react";
import { lensImage } from "@/lib/physics";
import { opticsViewport } from "@/lib/physicsPresentation";
import { canvasCoordinates } from "@/lib/canvasCoordinates";
import ExperimentWorkspace, {
  ParameterControl,
} from "@/components/workspace/ExperimentWorkspace";

export default function Optics() {
  const [f, setF] = useState(50),
    [d, setD] = useState(100),
    [h, setH] = useState(30);
  const svg = useRef<SVGSVGElement>(null),
    drag = useRef<ReturnType<typeof opticsViewport> | null>(null);
  const [frozen, setFrozen] = useState<ReturnType<
    typeof opticsViewport
  > | null>(null);
  const layout = frozen || opticsViewport(f, d, h),
    { lensX: cx, axisY: cy, scale: s, imageVisible } = layout;
  const image = lensImage(f, d, h),
    atFocus = Math.abs(d - f) < 0.1;
  const ox = cx - d * s,
    oy = cy - h * s,
    ix = cx + image.distance * s,
    iy = cy - image.height * s;
  const release = () => {
    drag.current = null;
    setFrozen(null);
  };
  const arrow = (x: number, y: number, color: string, dashed = false) => (
    <g stroke={color} fill={color}>
      <path
        d={`M${x} ${cy}V${y}`}
        strokeWidth="2.5"
        strokeDasharray={dashed ? "5 4" : undefined}
      />
      <path
        d={`M${x - 5} ${y + (y < cy ? 8 : -8)}L${x} ${y}L${x + 5} ${y + (y < cy ? 8 : -8)}`}
        fill="none"
        strokeWidth="2"
      />
    </g>
  );
  return (
    <ExperimentWorkspace
      code="VL · 03"
      title="Tạo ảnh qua thấu kính hội tụ"
      instruction="Kéo mũi tên AB để di chuyển vật. Đưa vật qua tiêu điểm F để so sánh ảnh thật và ảnh ảo."
      parameters={[
        { label: "Tiêu cự f", value: String(f), unit: "cm" },
        { label: "Khoảng cách vật d", value: String(d), unit: "cm" },
        { label: "Chiều cao vật h", value: String(h), unit: "cm" },
      ]}
      onReset={() => {
        setF(50);
        setD(100);
        setH(30);
        release();
      }}
      readings={[
        {
          label: "Khoảng cách ảnh d′",
          value: atFocus ? "∞" : image.distance.toFixed(1),
          unit: atFocus ? "" : "cm",
        },
        {
          label: "Chiều cao ảnh h′",
          value: atFocus ? "∞" : image.height.toFixed(1),
          unit: atFocus ? "" : "cm",
        },
        {
          label: "Độ phóng đại k",
          value: atFocus ? "∞" : (image.height / h).toFixed(2),
        },
        {
          label: "Tính chất ảnh",
          value: atFocus ? "Ở vô cực" : image.virtual ? "Ảnh ảo" : "Ảnh thật",
        },
      ]}
      controls={
        <>
          <ParameterControl
            label="Tiêu cự thấu kính"
            symbol="f"
            unit="cm"
            min={10}
            max={150}
            value={f}
            onChange={setF}
          />
          <ParameterControl
            label="Khoảng cách vật"
            symbol="d"
            unit="cm"
            min={10}
            max={300}
            value={d}
            onChange={setD}
          />
          <ParameterControl
            label="Chiều cao vật"
            symbol="h"
            unit="cm"
            min={10}
            max={100}
            value={h}
            onChange={setH}
          />
          <p className="experiment-guide">
            Đường liền: tia sáng truyền thực.
            <br />
            Đường đứt: phần kéo dài để xác định ảnh ảo.
          </p>
        </>
      }
      guide={
        <>
          <p>
            Thử d &gt; 2f, f &lt; d &lt; 2f và d &lt; f. So sánh chiều và kích
            thước của ảnh.
          </p>
          <span className="formula">1/f = 1/d + 1/d′</span>
          <p>
            k = −d′/d = h′/h. Ảnh thật ngược chiều; ảnh ảo cùng chiều. Tại d =
            f, tia ló song song. Mô hình thấu kính mỏng, chưa xét quang sai.
          </p>
        </>
      }
    >
      <svg
        ref={svg}
        viewBox="0 0 900 500"
        role="img"
        aria-label="Sơ đồ tia sáng qua thấu kính hội tụ, kéo mũi tên vật AB để thay đổi thông số"
        onPointerMove={(e) => {
          if (!drag.current) return;
          const p = canvasCoordinates(
            e.clientX,
            e.clientY,
            e.currentTarget.getBoundingClientRect(),
            900,
            500,
          );
          if (p) {
            setD(
              Math.round(
                Math.max(
                  10,
                  Math.min(
                    300,
                    (drag.current.lensX - p.x) / drag.current.scale,
                  ),
                ),
              ),
            );
            setH(
              Math.round(
                Math.max(
                  10,
                  Math.min(
                    100,
                    (drag.current.axisY - p.y) / drag.current.scale,
                  ),
                ),
              ),
            );
          }
        }}
        onPointerUp={release}
        onPointerCancel={release}
      >
        <defs>
          <clipPath id="optics-clip">
            <rect x="20" y="45" width="860" height="400" />
          </clipPath>
        </defs>
        <path d={`M25 ${cy}H875`} stroke="#c6d2c9" strokeDasharray="5 5" />
        <g clipPath="url(#optics-clip)" fill="none" strokeWidth="1.5">
          <path
            d={`M${ox} ${oy}H${cx}L865 ${oy + ((865 - cx) * h) / f}`}
            stroke="#af903f"
          />
          <path
            d={`M${ox} ${oy}L865 ${cy + ((865 - cx) * h) / d}`}
            stroke="#ba7186"
          />
          {!atFocus && (
            <path d={`M${ox} ${oy}L${cx} ${iy}H865`} stroke="#4e9083" />
          )}
          {image.virtual && imageVisible && !atFocus && (
            <g strokeDasharray="5 5">
              <path d={`M${cx} ${oy}L${ix} ${iy}`} stroke="#af903f" />
              <path d={`M${cx} ${cy}L${ix} ${iy}`} stroke="#ba7186" />
              <path d={`M${cx} ${iy}H${ix}`} stroke="#4e9083" />
            </g>
          )}
        </g>
        <path
          d={`M${cx} 65Q${cx - 28} ${cy} ${cx} 435Q${cx + 28} ${cy} ${cx} 65Z`}
          fill="#e2edf080"
          stroke="#7e9da8"
          strokeWidth="1.5"
        />
        <text x={cx} y="33" textAnchor="middle" fontSize="11" fill="#6b8389">
          Thấu kính hội tụ
        </text>
        {[-1, 1].map((sign) => (
          <g key={sign}>
            <circle cx={cx + sign * f * s} cy={cy} r="3" fill="#a16e5e" />
            <text
              x={cx + sign * f * s}
              y={cy + 20}
              textAnchor="middle"
              fontSize="11"
              fill="#9a7363"
            >
              {sign === -1 ? "F" : "F′"}
            </text>
          </g>
        ))}
        <text x={cx + 6} y={cy + 19} fontSize="11" fill="#7a8b7d">
          O
        </text>
        {!atFocus && imageVisible && (
          <>
            {arrow(ix, iy, "#ae655c", image.virtual)}
            <text
              x={ix + 10}
              y={iy + (image.height > 0 ? -14 : 20)}
              fill="#a35e55"
              fontSize="11"
            >
              A′B′ · {image.virtual ? "Ảnh ảo" : "Ảnh thật"}
            </text>
          </>
        )}
        <g
          style={{ cursor: "grab" }}
          onPointerDown={(e) => {
            drag.current = layout;
            setFrozen(layout);
            svg.current?.setPointerCapture(e.pointerId);
          }}
        >
          <rect
            x={ox - 22}
            y={oy - 20}
            width="44"
            height={cy - oy + 40}
            fill="transparent"
          />
          {arrow(ox, oy, "#347956")}
          <circle
            cx={ox}
            cy={oy}
            r="5"
            fill="#347956"
            stroke="white"
            strokeWidth="1.5"
          />
          <text
            x={ox - 10}
            y={oy - 15}
            textAnchor="end"
            fill="#347956"
            fontSize="11"
          >
            Vật AB
          </text>
        </g>
        <g fill="#7e8c80" fontSize="10">
          <text x="24" y="474">
            {atFocus
              ? "Vật ở tiêu điểm · Các tia ló song song · Ảnh ở vô cực"
              : !imageVisible
                ? "Ảnh ở ngoài vùng sơ đồ; xem giá trị trong bảng đo."
                : "Ba tia đặc biệt xác định vị trí ảnh · Kéo vật AB để thử"}
          </text>
          <text x="875" y="474" textAnchor="end">
            f = {f} cm
          </text>
        </g>
      </svg>
    </ExperimentWorkspace>
  );
}
