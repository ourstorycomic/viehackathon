"use client";
import React, { useEffect, useRef, useState } from "react";
import { Play, Pause } from "lucide-react";
import { pendulumEnergy, stepPendulum } from "@/lib/physics";
import { canvasCoordinates } from "@/lib/canvasCoordinates";
import ExperimentWorkspace, {
  ParameterControl,
} from "@/components/workspace/ExperimentWorkspace";

export default function Pendulum() {
  const [length, setLength] = useState(2),
    [mass, setMass] = useState(2),
    [gravity, setGravity] = useState(9.8),
    [friction, setFriction] = useState(0);
  const [playing, setPlaying] = useState(false),
    [showVectors, setShowVectors] = useState(true),
    [showEnergy, setShowEnergy] = useState(true);
  const [motion, setMotion] = useState({ angle: Math.PI / 4, velocity: 0 });
  const motionRef = useRef(motion),
    dragRef = useRef(false),
    svgRef = useRef<SVGSVGElement>(null);
  const trace = useRef<string[]>([]);
  useEffect(() => {
    motionRef.current = motion;
  }, [motion]);
  useEffect(() => {
    if (!playing) return;
    let frame = 0,
      previous = 0;
    const tick = (time: number) => {
      if (previous && !dragRef.current) {
        const next = stepPendulum(
          motionRef.current.angle,
          motionRef.current.velocity,
          length,
          gravity,
          friction,
          Math.min((time - previous) / 1000, 0.05),
        );
        motionRef.current = next;
        setMotion(next);
        trace.current = [
          ...trace.current.slice(-79),
          `${300 + length * 58 * Math.sin(next.angle)},${70 + length * 58 * Math.cos(next.angle)}`,
        ];
      }
      previous = time;
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, length, gravity, friction]);
  const energy = pendulumEnergy(
    motion.angle,
    motion.velocity,
    length,
    mass,
    gravity,
  );
  const x = 300 + length * 58 * Math.sin(motion.angle),
    y = 70 + length * 58 * Math.cos(motion.angle),
    radius = 13 + Math.sqrt(mass) * 4;
  const tension = Math.max(
    0,
    mass * (gravity * Math.cos(motion.angle) + length * motion.velocity ** 2),
  );
  const setAngle = (degrees: number) => {
    setPlaying(false);
    trace.current = [];
    const next = { angle: (degrees * Math.PI) / 180, velocity: 0 };
    motionRef.current = next;
    setMotion(next);
  };
  const move = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!dragRef.current) return;
    const point = canvasCoordinates(
      e.clientX,
      e.clientY,
      e.currentTarget.getBoundingClientRect(),
      600,
      500,
    );
    if (point)
      setAngle(
        Math.min(
          90,
          Math.max(
            -90,
            (Math.atan2(point.x - 300, point.y - 70) * 180) / Math.PI,
          ),
        ),
      );
  };
  return (
    <ExperimentWorkspace
      code="VL · 01"
      title="Khảo sát con lắc đơn"
      instruction="Kéo quả nặng đến góc muốn khảo sát rồi thả. Tạm dừng để đọc hoặc ghi số liệu tại một thời điểm."
      parameters={[
        { label: "Chiều dài l", value: String(length), unit: "m" },
        { label: "Khối lượng m", value: String(mass), unit: "kg" },
        { label: "Trọng trường g", value: String(gravity), unit: "m/s²" },
        { label: "Lực cản", value: String(friction), unit: "s⁻¹" },
      ]}
      actions={
        <button className="ui-button" onClick={() => setPlaying(!playing)}>
          {playing ? <Pause size={15} /> : <Play size={15} />}
          {playing ? "Tạm dừng" : "Chạy"}
        </button>
      }
      onReset={() => {
        setLength(2);
        setMass(2);
        setGravity(9.8);
        setFriction(0);
        setAngle(45);
      }}
      readings={[
        {
          label: "Góc lệch α",
          value: ((motion.angle * 180) / Math.PI).toFixed(1),
          unit: "°",
        },
        {
          label: "Chu kỳ góc nhỏ T₀",
          value: (2 * Math.PI * Math.sqrt(length / gravity)).toFixed(2),
          unit: "s",
        },
        {
          label: "Tốc độ quả nặng",
          value: Math.abs(motion.velocity * length).toFixed(2),
          unit: "m/s",
        },
        { label: "Cơ năng W", value: energy.total.toFixed(2), unit: "J" },
      ]}
      controls={
        <>
          <ParameterControl
            label="Chiều dài dây"
            symbol="l"
            unit="m"
            min={1}
            max={5}
            step={0.1}
            value={length}
            onChange={setLength}
          />
          <ParameterControl
            label="Khối lượng quả nặng"
            symbol="m"
            unit="kg"
            min={0.5}
            max={10}
            step={0.5}
            value={mass}
            onChange={setMass}
          />
          <label className="experiment-select">
            Gia tốc trọng trường
            <select
              aria-label="Gia tốc trọng trường"
              value={gravity}
              onChange={(e) => setGravity(Number(e.target.value))}
            >
              <option value={9.8}>Trái Đất · 9,8 m/s²</option>
              <option value={1.62}>Mặt Trăng · 1,62 m/s²</option>
              <option value={24.79}>Sao Mộc · 24,79 m/s²</option>
              <option value={3.72}>Sao Hỏa · 3,72 m/s²</option>
            </select>
          </label>
          <ParameterControl
            label="Lực cản môi trường"
            unit="s⁻¹"
            min={0}
            max={0.5}
            step={0.01}
            value={friction}
            onChange={setFriction}
          />
          <ParameterControl
            label="Đặt góc lệch"
            symbol="α · thay đổi sẽ tạm dừng"
            unit="°"
            min={-90}
            max={90}
            value={Number(((motion.angle * 180) / Math.PI).toFixed(1))}
            onChange={setAngle}
          />
          <label className="experiment-check">
            Hiện vectơ lực
            <input
              type="checkbox"
              checked={showVectors}
              onChange={(e) => setShowVectors(e.target.checked)}
            />
          </label>
          <label className="experiment-check">
            Theo dõi năng lượng
            <input
              type="checkbox"
              checked={showEnergy}
              onChange={(e) => setShowEnergy(e.target.checked)}
            />
          </label>
          {showEnergy && (
            <div>
              <div className="energy-meter">
                <div>
                  <span>Động năng</span>
                  <b>{energy.kinetic.toFixed(2)} J</b>
                </div>
                <progress
                  aria-label="Động năng"
                  max={Math.max(0.1, energy.total)}
                  value={energy.kinetic}
                />
              </div>
              <div className="energy-meter is-potential">
                <div>
                  <span>Thế năng</span>
                  <b>{energy.potential.toFixed(2)} J</b>
                </div>
                <progress
                  aria-label="Thế năng"
                  max={Math.max(0.1, energy.total)}
                  value={energy.potential}
                />
              </div>
            </div>
          )}
        </>
      }
      guide={
        <>
          <p>
            Giữ chiều dài, đổi khối lượng và so sánh chu kỳ. Tiếp theo tăng
            chiều dài dây và ghi số liệu.
          </p>
          <span className="formula">T₀ = 2π√(l/g)</span>
          <p>
            T₀ dùng cho góc nhỏ. Mô phỏng tích phân phương trình theo góc thực;
            ở biên độ lớn chu kỳ dài hơn T₀. Lực cản bằng 0 thì tổng cơ năng
            được bảo toàn. Vectơ được thu gọn để dễ đọc.
          </p>
        </>
      }
    >
      <svg
        ref={svgRef}
        viewBox="0 0 600 500"
        role="img"
        aria-label="Con lắc đơn; kéo quả nặng hoặc nhập góc trong bảng thông số"
        onPointerMove={move}
        onPointerUp={() => {
          if (dragRef.current) {
            dragRef.current = false;
            setPlaying(true);
          }
        }}
        onPointerCancel={() => {
          dragRef.current = false;
          setPlaying(false);
        }}
      >
        <defs>
          <marker
            id="force-arrow"
            markerWidth="7"
            markerHeight="7"
            refX="6"
            refY="3"
            orient="auto"
          >
            <path d="M0 0L6 3L0 6" fill="none" stroke="context-stroke" />
          </marker>
        </defs>
        <path d="M300 70V424" stroke="#cbd5ce" strokeDasharray="4 5" />
        <path d="M120 70A180 180 0 0 0 480 70" fill="none" stroke="#e1e7e2" />
        {[-90, -60, -30, 0, 30, 60, 90].map((a) => (
          <g key={a}>
            <line
              x1={300 + 174 * Math.sin((a * Math.PI) / 180)}
              y1={70 + 174 * Math.cos((a * Math.PI) / 180)}
              x2={300 + 183 * Math.sin((a * Math.PI) / 180)}
              y2={70 + 183 * Math.cos((a * Math.PI) / 180)}
              stroke="#c7d2c9"
            />
            <text
              x={300 + 202 * Math.sin((a * Math.PI) / 180)}
              y={74 + 202 * Math.cos((a * Math.PI) / 180)}
              textAnchor="middle"
              fontSize="9"
              fill="#8b978e"
            >
              {a}°
            </text>
          </g>
        ))}
        <polyline
          points={trace.current.join(" ")}
          fill="none"
          stroke="#7d9c87"
          strokeWidth="1.5"
          opacity=".4"
        />
        <rect
          x="262"
          y="51"
          width="76"
          height="13"
          rx="2"
          fill="#d9e1da"
          stroke="#aab9ad"
        />
        <circle cx="300" cy="70" r="5" fill="#5a7362" />
        <path d={`M300 70L${x} ${y}`} stroke="#526b5a" strokeWidth="2" />
        <g
          style={{ cursor: "grab" }}
          onPointerDown={(e) => {
            dragRef.current = true;
            setPlaying(false);
            svgRef.current?.setPointerCapture(e.pointerId);
          }}
        >
          <circle cx={x} cy={y} r={radius + 20} fill="transparent" />
          <circle
            cx={x}
            cy={y}
            r={radius}
            fill="#d9e7da"
            stroke="#5c8265"
            strokeWidth="2"
          />
          <circle
            cx={x - radius * 0.25}
            cy={y - radius * 0.25}
            r={radius * 0.3}
            fill="#f2f6ee"
            opacity=".7"
          />
        </g>
        {showVectors && (
          <g strokeWidth="1.5" fontSize="10">
            <path
              d={`M${x} ${y}v${Math.min(65, mass * gravity * 2)}`}
              stroke="#b27655"
              markerEnd="url(#force-arrow)"
            />
            <text x={x + 9} y={y + 45} fill="#9c694c">
              P = {(mass * gravity).toFixed(1)} N
            </text>
            <path
              d={`M${x} ${y}l${-Math.sin(motion.angle) * Math.min(75, tension * 2)} ${-Math.cos(motion.angle) * Math.min(75, tension * 2)}`}
              stroke="#5b8594"
              markerEnd="url(#force-arrow)"
            />
            <text x={x + 10} y={y - 40} fill="#527b89">
              T = {tension.toFixed(1)} N
            </text>
          </g>
        )}
        <text x="22" y="468" fontSize="10" fill="#77877a">
          {playing ? "Đang dao động" : "Đang tạm dừng"} · Kéo và thả quả nặng để
          bắt đầu
        </text>
      </svg>
    </ExperimentWorkspace>
  );
}
