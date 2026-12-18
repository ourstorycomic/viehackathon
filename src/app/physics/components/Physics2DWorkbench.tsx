"use client";
import React, { useEffect, useRef, useState } from "react";
import { Play, Pause, LineChart } from "lucide-react";
import ExperimentWorkspace, {
  ParameterControl,
} from "@/components/workspace/ExperimentWorkspace";
import {
  PHYSICS_2D_DYNAMIC,
  physics2DDefaults,
  normalizePhysics2DParameters,
  type Physics2DLesson,
} from "@/lib/physics2dCatalog";
import {
  evaluatePhysics2D,
  physics2DDuration,
  stepPhysics2D,
} from "@/lib/physics2d";
import { initialSimulation, formatReading } from "@/lib/physicsStudio";
import Physics2DDiagram from "./Physics2DDiagram";
import Physics2DPlot from "./Physics2DPlot";

export default function Physics2DWorkbench({
  lesson,
}: {
  lesson: Physics2DLesson;
}) {
  const [p, setP] = useState(() => physics2DDefaults(lesson.id)),
    [state, setState] = useState(() => initialSimulation(p));
  const [running, setRunning] = useState(false),
    [rate, setRate] = useState(1),
    [graph, setGraph] = useState(false);
  const live = useRef(state),
    dynamic = PHYSICS_2D_DYNAMIC.has(lesson.id),
    end = physics2DDuration(lesson.id, p);
  const reset = () => {
    setRunning(false);
    const s = initialSimulation(p);
    live.current = s;
    setState(s);
  };
  const set = (key: string, value: number) => {
    setRunning(false);
    const next = normalizePhysics2DParameters(lesson.id, {
      ...p,
      [key]: value,
    });
    setP(next);
    const s = initialSimulation(next);
    live.current = s;
    setState(s);
  };
  useEffect(() => {
    if (!running) return;
    let frame = 0,
      last = 0;
    const tick = (now: number) => {
      if (last) {
        const next = stepPhysics2D(
          lesson.id,
          p,
          live.current,
          Math.min(0.05, Math.max(0, (now - last) / 1000)) * rate,
        );
        live.current = next;
        setState(next);
        if (next.time >= end - 1e-9) {
          setRunning(false);
          return;
        }
      }
      last = now;
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [running, lesson.id, p, rate, end]);
  useEffect(() => {
    const pause = () => {
      if (document.hidden) setRunning(false);
    };
    document.addEventListener("visibilitychange", pause);
    return () => document.removeEventListener("visibilitychange", pause);
  }, []);
  const result = evaluatePhysics2D(lesson.id, p, state);
  return (
    <ExperimentWorkspace
      code={`VL2D-${lesson.id}`}
      title={lesson.title}
      instruction={
        dynamic
          ? "Đặt thông số, chọn Chạy. Có thể tạm dừng hoặc kéo thời gian để đo; đổi thông số sẽ bắt đầu lại."
          : lesson.id === "gas"
            ? "Kéo piston hoặc nhập thể tích. Mở Đồ thị để khảo sát P–V khi giữ nhiệt độ và lượng khí."
            : "Thay đổi thông số, so sánh sơ đồ với Đồ thị rồi ghi số liệu để đối chiếu."
      }
      parameters={[
        ...lesson.variables.map((v) => ({
          label: v.label,
          value: String(p[v.key]),
          unit: v.unit,
        })),
        ...(dynamic
          ? [
              {
                label:
                  lesson.id === "waves"
                    ? "Thời gian hiển thị (chậm 20×)"
                    : "Thời gian mô phỏng",
                value: formatReading(state.time, 6),
                unit: "s",
              },
            ]
          : []),
      ]}
      readings={result.readings.map((r) => ({
        label: r.label,
        value: formatReading(r.value, r.digits ?? 2),
        unit: r.unit,
      }))}
      actions={
        <>
          {dynamic && (
            <button
              className="ui-button"
              onClick={() => {
                if (!running && state.time >= end - 1e-9) reset();
                setRunning((previous) => !previous);
              }}
            >
              {running ? <Pause size={15} /> : <Play size={15} />}
              <span className="physics-action-label">
                {running
                  ? "Tạm dừng"
                  : state.time >= end - 1e-9
                    ? "Chạy lại"
                    : "Chạy"}
              </span>
            </button>
          )}
          <button
            className="ui-button"
            aria-pressed={graph}
            onClick={() => setGraph(!graph)}
          >
            <LineChart size={15} />
            <span className="physics-action-label">
              {graph ? "Xem sơ đồ" : "Đồ thị"}
            </span>
          </button>
        </>
      }
      onReset={() => {
        const next = physics2DDefaults(lesson.id);
        setRunning(false);
        setP(next);
        const s = initialSimulation(next);
        live.current = s;
        setState(s);
      }}
      controls={
        <>
          {lesson.variables.map((v) =>
            v.options ? (
              <label className="experiment-select" key={v.key}>
                {v.label}
                <select
                  value={p[v.key]}
                  aria-label={v.label}
                  onChange={(e) => set(v.key, Number(e.target.value))}
                >
                  {v.options.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </label>
            ) : (
              <ParameterControl
                key={v.key}
                label={v.label}
                unit={v.unit}
                value={p[v.key]}
                min={v.min}
                max={v.max}
                step={v.step}
                onChange={(value) => set(v.key, value)}
              />
            ),
          )}
          {dynamic && (
            <div className="physics-time-controls">
              <label>
                Thời gian t <strong>{formatReading(state.time, 3)} s</strong>
                <input
                  type="range"
                  min={0}
                  max={end}
                  step={end / 1000}
                  value={state.time}
                  aria-label="Tua thời gian thí nghiệm"
                  onChange={(e) => {
                    setRunning(false);
                    const s = { ...live.current, time: Number(e.target.value) };
                    live.current = s;
                    setState(s);
                  }}
                />
              </label>
              <label>
                Tốc độ phát
                <select
                  aria-label="Tốc độ phát mô phỏng"
                  value={rate}
                  onChange={(e) => setRate(Number(e.target.value))}
                >
                  {[0.5, 1, 2, 5].map((n) => (
                    <option key={n} value={n}>
                      {n}×
                    </option>
                  ))}
                </select>
              </label>
            </div>
          )}
        </>
      }
      guide={
        <>
          <p>{lesson.question}</p>
          <span className="formula">{lesson.formula}</span>
          <p>{lesson.assumptions}</p>
        </>
      }
    >
      <div className="physics-research-stage">
        <div className="physics-model-status" role="status">
          {result.status}
        </div>
        {graph ? (
          <Physics2DPlot id={lesson.id} p={p} state={state} />
        ) : (
          <Physics2DDiagram
            id={lesson.id}
            p={p}
            result={result}
            time={state.time}
            onSet={set}
          />
        )}
      </div>
    </ExperimentWorkspace>
  );
}
