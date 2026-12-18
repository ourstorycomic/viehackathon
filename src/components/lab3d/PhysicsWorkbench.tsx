"use client";
import DesktopCameraControls from "./DesktopCameraControls";
import { ExperimentVideoLibrary } from "@/components/ExperimentMedia";
import { labCommandSign, SignLatch } from "@/lib/labGestures";

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type MutableRefObject,
} from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { frameApparatus } from "@/lib/cameraFraming";
import { OrbitControls } from "@react-three/drei";
import {
  Download,
  Play,
  Pause,
  RotateCcw,
  Plus,
  BookOpen,
  ScanLine,
  Table2,
  Move,
  Hand,
} from "lucide-react";
import type { HandState } from "@/lib/handTracking";
import { deviceSensors } from "@/lib/deviceSensors";
import {
  PHYSICS_LESSONS,
  defaultsFor,
  advanceSimulation,
  evaluatePhysics,
  initialSimulation,
  formatReading,
  type PhysicsId,
  type Parameters,
  type SimulationState,
  type PhysicsResult,
  type Variable,
} from "@/lib/physicsStudio";
import StudioApparatus, { StudioLighting } from "./StudioApparatus";
import WebGLErrorBoundary from "./WebGLErrorBoundary";
import Lab3DAITutorVoice from "./Lab3DAITutorVoice";

interface Sample {
  id: number;
  time: number;
  parameters: Parameters;
  result: PhysicsResult;
}
interface PlotPoint {
  time: number;
  value: number;
}
function CameraFit({
  id,
  p,
  controls,
  apparatus,
}: {
  id: PhysicsId;
  p: Parameters;
  controls: React.RefObject<React.ElementRef<typeof OrbitControls>>;
  apparatus: React.RefObject<THREE.Group>;
}) {
  const { camera, size } = useThree();
  const dirty = useRef(true);
  useEffect(() => {
    dirty.current = true;
  }, [id, p, size.width, size.height]);
  useFrame(() => {
    if (!dirty.current || !apparatus.current) return;
    apparatus.current.updateWorldMatrix(true, true);
    const box = new THREE.Box3().setFromObject(apparatus.current);
    if (box.isEmpty()) return;
    if (id === "pendulum") {
      const span = p.length * Math.sin((p.angle * Math.PI) / 180) + 0.16;
      box.min.x = Math.min(box.min.x, 0.12 - span);
      box.max.x = Math.max(box.max.x, 0.12 + span);
    }
    const framed = frameApparatus(
      box,
      size.width / size.height,
      (camera as THREE.PerspectiveCamera).fov,
    );
    camera.position.copy(framed.position);
    camera.lookAt(framed.target);
    controls.current?.target.copy(framed.target);
    controls.current?.update();
    dirty.current = false;
  });
  return null;
}
function FrameClock({
  id,
  p,
  state,
  running,
  onRead,
  onEnd,
  handStateRef,
  onHandSet,
}: {
  id: PhysicsId;
  p: Parameters;
  state: MutableRefObject<SimulationState>;
  running: boolean;
  onRead: (r: PhysicsResult) => void;
  onEnd: () => void;
  handStateRef: MutableRefObject<HandState>;
  onHandSet: (key: string, value: number, release?: boolean) => void;
}) {
  const commandLatch = useRef(new SignLatch());
  const lastRead = useRef(0),
    reportedTime = useRef(-1),
    grabbed = useRef(false),
    lastHand = useRef(0);
  useFrame((_, delta) => {
    const now = performance.now(),
      hand = handStateRef.current;
    const command = commandLatch.current.update(
      labCommandSign(hand),
      now,
      hand.detected,
    );
    const modalOpen = Boolean(
      document.querySelector('[role="dialog"][aria-modal="true"]'),
    );
    if (!modalOpen && command === "victory") onHandSet("@toggle", 0);
    if (!modalOpen && command === "palm") onHandSet("@pause", 0);
    if (!modalOpen && command === "pinky") onHandSet("@catalog", 0);
    if (running) {
      state.current = advanceSimulation(id, p, state.current, delta);
      const result = evaluatePhysics(id, p, state.current);
      if (
        (id === "projectile" && state.current.time >= result.pose.flight) ||
        (id === "incline" && result.pose.distance >= 3) ||
        (id === "collision" &&
          (Math.abs(result.pose.x1) > 2.6 || Math.abs(result.pose.x2) > 2.6))
      )
        onEnd();
    }
    if (
      state.current.time !== reportedTime.current &&
      now - lastRead.current >= 100
    ) {
      lastRead.current = now;
      reportedTime.current = state.current.time;
      onRead(evaluatePhysics(id, p, state.current));
    }
  });
  return null;
}
function Trace({
  points,
  label,
  unit,
}: {
  points: PlotPoint[];
  label: string;
  unit: string;
}) {
  const values = points.map((p) => p.value).filter(Number.isFinite),
    low = Math.min(0, ...values),
    high = Math.max(0.001, ...values),
    span = Math.max(0.001, high - low),
    end = Math.max(1, ...points.map((p) => p.time));
  const d = points
    .filter((p) => Number.isFinite(p.value))
    .map(
      (p, i) =>
        `${i ? "L" : "M"}${35 + (p.time / end) * 260},${105 - ((p.value - low) / span) * 80}`,
    )
    .join(" ");
  return (
    <figure className="studio-trace">
      <figcaption>
        {label} <span>({unit})</span>
      </figcaption>
      <svg
        viewBox="0 0 320 135"
        role="img"
        aria-label={`${label} theo thời gian mô phỏng`}
      >
        <path d="M35 20V105H300" stroke="#cbd5cb" fill="none" />
        {[0, 0.5, 1].map((f) => (
          <g key={f}>
            <path d={`M35 ${105 - f * 80}H300`} stroke="#e7ece5" />
            <text x="29" y={108 - f * 80} textAnchor="end">
              {formatReading(low + f * span, 2)}
            </text>
          </g>
        ))}
        <path d={d} stroke="#35745b" strokeWidth="2" fill="none" />
        <text x="35" y="126">
          0
        </text>
        <text x="299" y="126" textAnchor="end">
          {formatReading(end, 1)} s
        </text>
      </svg>
      {points.length < 2 && <p>Bấm Chạy để thu đường biểu diễn.</p>}
    </figure>
  );
}
function VariableInput({
  variable,
  value,
  onChange,
}: {
  variable: Variable;
  value: number;
  onChange: (key: string, value: number) => void;
}) {
  const [draft, setDraft] = useState(String(value));
  useEffect(() => setDraft(String(value)), [value]);
  const commit = () => {
    const n = Number(draft);
    if (draft.trim() && Number.isFinite(n)) {
      const next = Math.max(variable.min, Math.min(variable.max, n));
      setDraft(String(next));
      onChange(variable.key, next);
    } else setDraft(String(value));
  };
  if (variable.options)
    return (
      <fieldset className="studio-variable-options">
        <legend>{variable.label}</legend>
        <div>
          {variable.options.map((option) => (
            <button
              data-hand-action
              key={option.value}
              aria-pressed={value === option.value}
              onClick={() => onChange(variable.key, option.value)}
            >
              {option.label}
            </button>
          ))}
        </div>
      </fieldset>
    );
  return (
    <label className="studio-variable">
      <span>{variable.label}</span>
      <div>
        <input
          aria-label={variable.label}
          type="number"
          min={variable.min}
          max={variable.max}
          step={variable.step}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === "Enter") e.currentTarget.blur();
          }}
        />
        <span>{variable.unit}</span>
      </div>
      <span className="physics-step-buttons">
        <button
          type="button"
          data-hand-action
          aria-label={`Giảm ${variable.label}`}
          onClick={() =>
            onChange(
              variable.key,
              Math.max(
                variable.min,
                Number((value - variable.step).toFixed(6)),
              ),
            )
          }
        >
          −
        </button>
        <small>Trỏ giữ để chỉnh từng bước</small>
        <button
          type="button"
          data-hand-action
          aria-label={`Tăng ${variable.label}`}
          onClick={() =>
            onChange(
              variable.key,
              Math.min(
                variable.max,
                Number((value + variable.step).toFixed(6)),
              ),
            )
          }
        >
          +
        </button>
      </span>
      <input
        aria-label={`${variable.label} — thanh trượt`}
        type="range"
        min={variable.min}
        max={variable.max}
        step={variable.step}
        value={value}
        onChange={(e) => onChange(variable.key, Number(e.target.value))}
      />
    </label>
  );
}
export default function PhysicsWorkbench({
  experiment,
  handStateRef,
}: {
  experiment: PhysicsId;
  handStateRef: MutableRefObject<HandState>;
}) {
  const apparatusRef = useRef<THREE.Group>(null);
  const lesson = PHYSICS_LESSONS.find((l) => l.id === experiment)!;
  const dynamicExperiment = [
    "pendulum",
    "spring",
    "projectile",
    "incline",
    "collision",
    "waves",
  ].includes(experiment);
  const [parameters, setParameters] = useState<Parameters>(() =>
    defaultsFor(experiment),
  );
  const [running, setRunning] = useState(false),
    [tab, setTab] = useState<"controls" | "guide" | "records">("controls");
  const state = useRef<SimulationState>(initialSimulation(parameters));
  const controlsRef = useRef<React.ElementRef<typeof OrbitControls>>(null);
  const [result, setResult] = useState(() =>
    evaluatePhysics(experiment, parameters, state.current),
  );
  const [time, setTime] = useState(0),
    [points, setPoints] = useState<PlotPoint[]>([]),
    [samples, setSamples] = useState<Sample[]>([]),
    [notice, setNotice] = useState("");
  const [view, setView] = useState(0),
    [handControl, setHandControl] = useState(false);
  const lastPlot = useRef(-1),
    parametersRef = useRef(parameters);
  parametersRef.current = parameters;
  const pause = useCallback(() => setRunning(false), []);
  const moveView = (action: "left"|"right"|"in"|"out") => {
    const orbit=controlsRef.current;
    if(!orbit)return;
    const camera=orbit.object, offset=camera.position.clone().sub(orbit.target);
    if(action==="left"||action==="right")offset.applyAxisAngle(new THREE.Vector3(0,1,0),action==="left"?-.2:.2);
    else offset.setLength(THREE.MathUtils.clamp(offset.length()*(action==="in"?.85:1.18),orbit.minDistance,orbit.maxDistance));
    camera.position.copy(orbit.target).add(offset);orbit.update();
  };
  const receive = useCallback((r: PhysicsResult) => {
    setResult(r);
    setTime(state.current.time);
    if (state.current.time - lastPlot.current >= 0.12) {
      lastPlot.current = state.current.time;
      setPoints((prev) =>
        [...prev, { time: state.current.time, value: r.plot }].slice(-400),
      );
    }
  }, []);
  const reset = useCallback(() => {
    setRunning(false);
    state.current = initialSimulation(parametersRef.current);
    setTime(0);
    setResult(
      evaluatePhysics(experiment, parametersRef.current, state.current),
    );
    setPoints([]);
    lastPlot.current = -1;
  }, [experiment]);
  const change = useCallback(
    (key: string, value: number) => {
      const next = { ...parametersRef.current, [key]: value };
      parametersRef.current = next;
      state.current = initialSimulation(next);
      setParameters(next);
      setResult(evaluatePhysics(experiment, next, state.current));
      setRunning(false);
      setTime(0);
      setPoints([]);
      lastPlot.current = -1;
    },
    [experiment],
  );
  useEffect(() => {
    const handleVisibility = () => {
      if (document.hidden) setRunning(false);
    };
    document.addEventListener("visibilitychange", handleVisibility);
    return () =>
      document.removeEventListener("visibilitychange", handleVisibility);
  }, []);
  // Phone gestures control the relevant apparatus only after the student opts in.
  useEffect(() => {
    if (!handControl || !["pendulum", "spring", "optics"].includes(experiment))
      return;
    let last = 0;
    return deviceSensors.subscribe((data) => {
      if (
        !data.lastUpdated ||
        Date.now() - data.lastUpdated > 650 ||
        Date.now() - last < 180
      )
        return;
      if (experiment === "pendulum")
        change("angle", Math.max(5, Math.min(60, Math.abs(data.roll ?? 0))));
      else if (experiment === "spring")
        change(
          "amplitude",
          Math.max(0.02, Math.min(0.3, 0.02 + Math.abs(data.roll ?? 0) / 300)),
        );
      else
        change(
          "distance",
          Math.max(5, Math.min(60, 30 + (data.roll ?? 0) / 3)),
        );
      last = Date.now();
    });
  }, [handControl, experiment, change]);
  const record = () => {
    const current = evaluatePhysics(
      experiment,
      parametersRef.current,
      state.current,
    );
    setSamples((prev) =>
      [
        ...prev,
        {
          id: Date.now(),
          time: state.current.time,
          parameters: { ...parametersRef.current },
          result: current,
        },
      ].slice(-100),
    );
    setNotice(`Đã lưu lần đo ${samples.length + 1} vào sổ đo.`);
  };
  const handSet = (key: string, value: number) => {
    if (!handControl) return;
    if (key === "@toggle") {
      if (dynamicExperiment) setRunning((v) => !v);
      else record();
    } else if (key === "@pause") setRunning(false);
    else if (key === "@catalog")
      window.dispatchEvent(new CustomEvent("open-experiment-picker"));
    else change(key, value);
  };
  const exportCsv = () => {
    const escape = (v: unknown) => `"${String(v).replaceAll('"', '""')}"`;
    const rows = [
      [
        "Thí nghiệm",
        "Lần đo",
        "Thời gian (s)",
        ...lesson.variables.map((v) => `${v.label} (${v.unit})`),
        ...result.readings.map((r) => `${r.label} (${r.unit})`),
      ],
      ...samples.map((sample, i) => [
        lesson.title,
        i + 1,
        sample.time.toFixed(3),
        ...lesson.variables.map((v) => sample.parameters[v.key]),
        ...sample.result.readings.map((r) =>
          Number.isFinite(r.value) ? r.value : "",
        ),
      ]),
    ];
    const url = URL.createObjectURL(
      new Blob(
        ["\uFEFF" + rows.map((row) => row.map(escape).join(",")).join("\r\n")],
        { type: "text/csv;charset=utf-8;" },
      ),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = `simlab-${experiment}-so-do.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const camera = useMemo(
    () => ({ position: [4.3, 3, 5.4] as [number, number, number], fov: 40 }),
    [],
  );
  const getPhysicsContext = useCallback(
    () => ({
      physicsTopic: lesson.title,
      physicsDetail: JSON.stringify({
        parameters: parametersRef.current,
        time: state.current.time,
        measurements: evaluatePhysics(
          experiment,
          parametersRef.current,
          state.current,
        ).readings,
        assumptions: lesson.assumptions,
      }),
    }),
    [experiment, lesson],
  );
  return (
    <div className="studio-bench physics-workbench">
      <section
        className="studio-stage-column"
        aria-label={`Bàn thí nghiệm ${lesson.title}`}
      >
        <div className="studio-stage-topline">
          <span>
            <span
              className={`studio-status-dot ${running ? "is-running" : ""}`}
            />
            {running ? "Đang thực hiện" : "Sẵn sàng thực hành"}
          </span>
          <span>t = {formatReading(time, 2)} s</span>
        </div>
        <p className="physics-workflow">1. Chỉnh thông số <span>→</span> 2. {dynamicExperiment?"Chạy thí nghiệm":"Quan sát kết quả"} <span>→</span> 3. Ghi số đo để so sánh</p>
        <div
          className="studio-canvas"
          tabIndex={0}
          data-keyboard-workspace="physics"
          onPointerDownCapture={(event) => { if ((event.target as HTMLElement).tagName === "CANVAS") event.currentTarget.focus({preventScroll:true}); }}
          onKeyDown={(event) => {
            if (event.target !== event.currentTarget && (event.target as HTMLElement).tagName !== "CANVAS") return;
            if (event.ctrlKey || event.metaKey || event.altKey || document.querySelector('dialog[open],[role="dialog"][aria-modal="true"]')) return;
            const key = event.key.toLowerCase();
            if (![" ","r","m","home"].includes(key)) return;
            event.preventDefault();
            if (event.repeat) return;
            if (key === " ") { if (dynamicExperiment) setRunning((value) => !value); else record(); }
            if (key === "r") reset();
            if (key === "m") record();
            if (key === "home") setView((value) => value + 1);
          }}
          role="group"
          aria-label={`Mô hình 3D tương tác: ${lesson.title}`}
        >
          <WebGLErrorBoundary>
            <Canvas
              key={view}
              shadows={{ type: THREE.PCFShadowMap }}
              camera={camera}
              dpr={[1, 1.5]}
              gl={{ antialias: true, powerPreference: "default" }}
            >
              <StudioLighting />
              <group ref={apparatusRef}>
                <StudioApparatus
                  id={experiment}
                  parameters={parameters}
                  state={state}
                />
              </group>
              <FrameClock
                id={experiment}
                p={parameters}
                state={state}
                running={running}
                onRead={receive}
                onEnd={pause}
                handStateRef={handStateRef}
                onHandSet={handSet}
              />
              <OrbitControls
                ref={controlsRef}
                makeDefault
                minDistance={1}
                maxDistance={25}
                maxPolarAngle={Math.PI * 0.48}
                enablePan={false}
              />
              <DesktopCameraControls />
              <CameraFit
                id={experiment}
                p={parameters}
                controls={controlsRef}
                apparatus={apparatusRef}
              />
            </Canvas>
          </WebGLErrorBoundary>
          <div className="studio-canvas-caption">
            <Move size={14} /> Kéo để xoay · Cuộn để phóng to · Nhấp vùng 3D: WASD / + − đổi góc nhìn, Space chạy/dừng, R đặt lại, M ghi số liệu
          </div>
          <div className="studio-view-controls" role="group" aria-label="Điều chỉnh góc nhìn vật lý">
          <button onClick={()=>moveView("left")} aria-label="Xoay góc nhìn sang trái">←</button>
          <button onClick={()=>moveView("right")} aria-label="Xoay góc nhìn sang phải">→</button>
          <button onClick={()=>moveView("in")} aria-label="Phóng to mô hình">+</button>
          <button onClick={()=>moveView("out")} aria-label="Thu nhỏ mô hình">−</button>
          <button
            onClick={() => setView((v) => v + 1)}
            title="Đưa góc nhìn về ban đầu"
            aria-label="Đặt lại góc nhìn"
          >
            <RotateCcw size={16} /> Về gốc
          </button>
          </div>
        </div>
        <div className="studio-transport">
          <ExperimentVideoLibrary />
          <button
            data-hand-action
            className="studio-primary"
            disabled={!dynamicExperiment && samples.length >= 100}
            onClick={() =>
              dynamicExperiment ? setRunning((v) => !v) : record()
            }
          >
            {!dynamicExperiment ? (
              <Plus size={16} />
            ) : running ? (
              <Pause size={16} />
            ) : (
              <Play size={16} />
            )}{" "}
            {!dynamicExperiment
              ? "Ghi số đo"
              : running
                ? "Tạm dừng"
                : time > 0
                  ? "Tiếp tục"
                  : "Chạy thí nghiệm"}
          </button>
          <button data-hand-action onClick={reset}>
            <RotateCcw size={16} /> Đặt lại
          </button>
          {dynamicExperiment && (
            <button
              data-hand-action
              onClick={record}
              disabled={samples.length >= 100}
            >
              <Plus size={16} /> Ghi số đo
            </button>
          )}
        </div>
        <div className="studio-readings">
          {result.readings.map((r) => (
            <div key={r.label}>
              <span>{r.label}</span>
              <strong>
                {formatReading(r.value, r.digits)} <small>{r.unit}</small>
              </strong>
            </div>
          ))}
        </div>
        <p className="studio-result-status" role="status">
          {result.status}
        </p>
      </section>
      <aside className="studio-panel">
        <div
          className="studio-panel-tabs"
          role="tablist"
          aria-label="Nội dung thực hành"
        >
          {(
            [
              { id: "controls", label: "Thiết lập", icon: ScanLine },
              { id: "guide", label: "Hướng dẫn", icon: BookOpen },
              {
                id: "records",
                label: `Sổ đo (${samples.length})`,
                icon: Table2,
              },
            ] as const
          ).map((item, i) => (
            <button
              key={item.id}
              id={`physics-tab-${item.id}`}
              data-hand-action
              role="tab"
              aria-selected={tab === item.id}
              aria-controls="physics-inspector"
              tabIndex={tab === item.id ? 0 : -1}
              onClick={() => setTab(item.id)}
              onKeyDown={(e) => {
                if (["ArrowLeft", "ArrowRight"].includes(e.key)) {
                  e.preventDefault();
                  const ids = ["controls", "guide", "records"] as const,
                    next = ids[(i + (e.key === "ArrowRight" ? 1 : 2)) % 3];
                  setTab(next);
                  document.getElementById(`physics-tab-${next}`)?.focus();
                }
              }}
            >
              <item.icon size={14} />
              {item.label}
            </button>
          ))}
        </div>
        <div
          id="physics-inspector"
          role="tabpanel"
          aria-labelledby={`physics-tab-${tab}`}
          className="studio-panel-content"
        >
          {tab === "controls" && (
            <>
              <p className="studio-kicker">CÂU HỎI NGHIÊN CỨU</p>
              <h2>{lesson.question}</h2>
              <p className="studio-help">
                {dynamicExperiment
                  ? "Thay một thông số, chạy và ghi số đo để so sánh."
                  : "Điều chỉnh thông số và quan sát kết quả cập nhật trực tiếp. Ghi từng lần đo để so sánh."}
              </p>
              <div className="studio-variables">
                {lesson.variables.map((variable) => (
                  <VariableInput
                    key={variable.key}
                    variable={variable}
                    value={parameters[variable.key]}
                    onChange={change}
                  />
                ))}
              </div>
              {
                <label className="studio-check">
                  <input
                    data-hand-action
                    type="checkbox"
                    checked={handControl}
                    onChange={(e) => {
                      setHandControl(e.target.checked);
                      setRunning(false);
                    }}
                  />
                  <span>
                    <Hand size={15} /> Bật ký hiệu tay · V: chạy/dừng · xòe tay:
                    dừng
                  </span>
                </label>
              }
              <p className="studio-footnote">
                Đổi thông số sẽ dừng và đưa thí nghiệm về lúc bắt đầu. Các lần
                đo đã ghi vẫn được giữ.
              </p>
            </>
          )}
          {tab === "guide" && (
            <>
              <p className="studio-kicker">MỤC TIÊU</p>
              <h2>{lesson.title}</h2>
              <p>{lesson.summary}</p>
              <ol className="studio-procedure">
                <li>Chọn thông số ban đầu và dự đoán kết quả.</li>
                <li>
                  {dynamicExperiment
                    ? "Bấm Chạy, quan sát mô hình và số đo."
                    : "Điều chỉnh thông số, quan sát mô hình và số đo cập nhật trực tiếp."}
                </li>
                <li>Ghi số đo. Đổi một biến và lặp lại.</li>
                <li>Mở Sổ đo, so sánh và xuất CSV để viết báo cáo.</li>
              </ol>
              <div className="studio-formula">{lesson.formula}</div>
              <h3>Phạm vi mô hình</h3>
              <p>{lesson.assumptions}</p>
              {
                <p>
                  Bật “Bật ký hiệu tay · V: chạy/dừng · xòe tay: dừng” trong
                  Thiết lập. Khi thí nghiệm đang dừng, nắm tay và di chuyển
                  ngang để đổi{" "}
                  {experiment === "pendulum"
                    ? "góc thả"
                    : experiment === "spring"
                      ? "biên độ"
                      : "khoảng cách vật"}
                  . Xòe tay để thả con lắc / lò xo. Camera chỉ bật khi bạn chọn
                  Bật camera.
                </p>
              }
              <a href={lesson.source} target="_blank" rel="noreferrer">
                Đọc cơ sở lý thuyết · OpenStax ↗
              </a>
            </>
          )}
          {tab === "records" && (
            <>
              <div className="studio-record-heading">
                <div>
                  <p className="studio-kicker">SỔ THỰC HÀNH</p>
                  <h2>{samples.length} lần đo</h2>
                </div>
                <button
                  data-hand-action
                  onClick={exportCsv}
                  disabled={!samples.length}
                >
                  <Download size={15} /> CSV
                </button>
              </div>
              {dynamicExperiment && (
                <Trace
                  points={points}
                  label={result.plotLabel}
                  unit={result.plotUnit}
                />
              )}
              {samples.length ? (
                <div className="studio-table-scroll">
                  <table>
                    <caption>Các lần đo của {lesson.title}</caption>
                    <thead>
                      <tr>
                        <th>Lần</th>
                        <th>t (s)</th>
                        {result.readings.map((r) => (
                          <th key={r.label}>
                            {r.label}
                            <small>{r.unit}</small>
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {samples.map((sample, i) => (
                        <tr key={sample.id}>
                          <th>{i + 1}</th>
                          <td>{formatReading(sample.time, 2)}</td>
                          {sample.result.readings.map((r) => (
                            <td key={r.label}>
                              {formatReading(r.value, r.digits)}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="studio-empty">
                  <Table2 size={26} />
                  <h3>Ghi lại khám phá đầu tiên</h3>
                  <p>
                    Bấm “Ghi số đo” tại thời điểm bạn muốn lưu. Mỗi lần đo giữ
                    cả thông số đầu vào và kết quả trong file CSV.
                  </p>
                </div>
              )}
              <p className="studio-footnote">
                Sổ đo giữ trong phiên thí nghiệm này, tối đa 100 lần. Tải CSV
                trước khi đổi bài hoặc rời trang.
              </p>
            </>
          )}
        </div>
        <p className="studio-sr-only" role="status" aria-live="polite">
          {notice}
        </p>
      </aside>
      <Lab3DAITutorVoice
        subject="physics"
        handStateRef={handStateRef}
        show3DTeacher={false}
        getLabContext={getPhysicsContext}
      />
    </div>
  );
}
