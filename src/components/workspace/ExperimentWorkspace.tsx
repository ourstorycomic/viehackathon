"use client";

import React, { useEffect, useRef, useState } from "react";
import PhysicsLessonSupport, {
  PhysicsHelpButton,
} from "./PhysicsLessonSupport";
import {
  Download,
  Expand,
  Minimize2,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  X,
} from "lucide-react";

export type Reading = { label: string; value: string; unit?: string };

export function ParameterControl({
  label,
  symbol,
  unit,
  value,
  min,
  max,
  step = 1,
  onChange,
}: {
  label: string;
  symbol?: string;
  unit: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (value: number) => void;
}) {
  const [draft, setDraft] = useState(String(value));
  useEffect(() => setDraft(String(value)), [value]);
  const commit = () => {
    const parsed = draft.trim() === "" ? NaN : Number(draft);
    const bounded = Number.isFinite(parsed)
      ? Math.min(max, Math.max(min, parsed))
      : value;
    const next = Number(
      Math.min(
        max,
        Math.max(min, min + Math.round((bounded - min) / step) * step),
      ).toFixed(8),
    );
    onChange(next);
    setDraft(String(next));
  };
  return (
    <label className="parameter-field">
      <span className="parameter-label">
        {label}
        {symbol && <small>{symbol}</small>}
      </span>
      <span className="parameter-value">
        <input
          type="number"
          aria-label={label}
          min={min}
          max={max}
          step={step}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === "Enter") e.currentTarget.blur();
            if (e.key === "Escape") setDraft(String(value));
          }}
        />
        <span>{unit}</span>
      </span>
      <input
        className="parameter-range"
        type="range"
        aria-label={`${label} — thanh trượt`}
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
      />
      <span className="parameter-bounds">
        <span>
          {min} {unit}
        </span>
        <span>
          {max} {unit}
        </span>
      </span>
    </label>
  );
}

export default function ExperimentWorkspace({
  title,
  code,
  instruction,
  controls,
  readings,
  parameters = [],
  children,
  actions,
  onReset,
  guide,
}: {
  title: string;
  code: string;
  instruction: string;
  controls: React.ReactNode;
  readings: Reading[];
  parameters?: Reading[];
  children: React.ReactNode;
  actions?: React.ReactNode;
  onReset: () => void;
  guide: React.ReactNode;
}) {
  const [focus, setFocus] = useState(false);
  const [settings, setSettings] = useState(true);
  const [records, setRecords] = useState<{ time: string; values: string[] }[]>(
    [],
  );
  const [showRecords, setShowRecords] = useState(false);
  const returnFocus = useRef<HTMLButtonElement>(null);
  const allReadings = [...parameters, ...readings];
  const fieldCount = allReadings.length;
  const storageKey = `simlab-practice:${code}`;
  useEffect(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(storageKey) || "[]");
      if (Array.isArray(saved))
        setRecords(
          saved
            .filter(
              (row) =>
                typeof row?.time === "string" &&
                Array.isArray(row.values) &&
                row.values.length === fieldCount &&
                row.values.every((v: unknown) => typeof v === "string"),
            )
            .slice(-100),
        );
    } catch {
      /* Storage may be unavailable in a private browser. */
    }
  }, [storageKey, fieldCount]);
  useEffect(() => {
    if (!focus) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setFocus(false);
        returnFocus.current?.focus();
      }
    };
    document.addEventListener("keydown", escape);
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener("keydown", escape);
    };
  }, [focus]);
  const capture = () => {
    const next = [
      ...records.slice(-99),
      {
        time: new Date().toLocaleTimeString("vi-VN"),
        values: allReadings.map((r) => r.value),
      },
    ];
    setRecords(next);
    try {
      sessionStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      /* In-memory recording remains available. */
    }
    setShowRecords(true);
  };
  const exportRecords = () => {
    const quote = (s: string) => `"${s.replaceAll('"', '""')}"`;
    const csv = [
      [
        "Lần đo",
        "Thời gian",
        ...allReadings.map((r) => `${r.label}${r.unit ? ` (${r.unit})` : ""}`),
      ],
      ...records.map((r, i) => [String(i + 1), r.time, ...r.values]),
    ]
      .map((row) => row.map(quote).join(","))
      .join("\r\n");
    const url = URL.createObjectURL(
      new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = `${code}-so-lieu.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  return (
    <section
      className={`experiment-workspace ${focus ? "experiment-focus" : ""} ${settings ? "" : "settings-collapsed"}`}
      aria-label={title}
    >
      <div className="experiment-commandbar">
        <div>
          <span className="experiment-code">{code}</span>
          <strong>{title}</strong>
        </div>
        <div className="experiment-actions">
          {actions}
          <PhysicsHelpButton />
          <button
            className="ui-button"
            aria-pressed={settings}
            aria-label={settings ? "Ẩn bảng thông số" : "Hiện bảng thông số"}
            title={settings ? "Ẩn bảng thông số" : "Hiện bảng thông số"}
            onClick={() => setSettings(!settings)}
          >
            <SlidersHorizontal size={15} />
            <span>Thông số</span>
          </button>
          <button
            className="ui-button"
            onClick={onReset}
            title="Đặt lại thí nghiệm"
          >
            <RotateCcw size={15} />
            <span>Đặt lại</span>
          </button>
          <button className="ui-button ui-button-primary" onClick={capture}>
            <Plus size={15} />
            Ghi số liệu
          </button>
          <button
            ref={returnFocus}
            className="ui-button icon-button"
            aria-label={focus ? "Thoát trình chiếu" : "Mở chế độ trình chiếu"}
            onClick={() => setFocus(!focus)}
          >
            {focus ? <Minimize2 size={16} /> : <Expand size={16} />}
          </button>
        </div>
      </div>
      <div className="experiment-body">
        {settings && (
          <aside id="physics-parameters" className="experiment-parameters">
            <h2>Thiết lập thí nghiệm</h2>
            {controls}
            <details className="experiment-guide" open>
              <summary>Nguyên lý & cách thực hành</summary>
              <div>{guide}</div>
            </details>
            <PhysicsLessonSupport />
          </aside>
        )}
        <div className="experiment-main">
          <div className="experiment-instruction">
            <span>Thao tác</span>
            {instruction}
          </div>
          <div className="experiment-stage">{children}</div>
          <dl className="experiment-readings">
            {readings.map((r) => (
              <div key={r.label}>
                <dt>{r.label}</dt>
                <dd>
                  {r.value}
                  <small>{r.unit}</small>
                </dd>
              </div>
            ))}
          </dl>
          <div className="experiment-logbar">
            <span>
              Sổ thực hành <b>{records.length}</b>
            </span>
            <button
              onClick={() => setShowRecords(!showRecords)}
              className="text-action"
            >
              {showRecords ? "Thu gọn" : "Xem số liệu đã ghi"}
            </button>
            <span className="experiment-model-note">
              Mô hình lý tưởng · Đơn vị SI
            </span>
          </div>
          {showRecords && (
            <div className="experiment-records">
              <div>
                <strong>Các lần đo</strong>
                <button
                  className="ui-button"
                  disabled={!records.length}
                  onClick={exportRecords}
                >
                  <Download size={14} />
                  Xuất CSV
                </button>
                <button
                  className="ui-button icon-button"
                  onClick={() => setShowRecords(false)}
                  aria-label="Đóng bảng số liệu"
                >
                  <X size={14} />
                </button>
              </div>
              {records.length ? (
                <table>
                  <thead>
                    <tr>
                      <th>Lần</th>
                      <th>Thời gian</th>
                      {allReadings.map((r) => (
                        <th key={r.label}>
                          {r.label}
                          {r.unit && ` (${r.unit})`}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {records.map((r, i) => (
                      <tr key={`${i}-${r.time}`}>
                        <td>{i + 1}</td>
                        <td>{r.time}</td>
                        {r.values.map((v, j) => (
                          <td key={j}>{v}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <p>
                  Chọn “Ghi số liệu” để lưu thông số và kết quả hiện tại. Số
                  liệu được giữ trong phiên thực hành này.
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
