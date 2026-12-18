"use client";

import React, { useState } from "react";
import { circuitMeasurements } from "@/lib/physics";
import ExperimentWorkspace, {
  ParameterControl,
} from "@/components/workspace/ExperimentWorkspace";

export default function Circuit() {
  const [voltage, setVoltage] = useState(12);
  const [resistor, setResistor] = useState(10);
  const [isClosed, setIsClosed] = useState(false);
  const bulbResistance = 5;
  const { totalResistance, current, bulbVoltage, bulbPower } =
    circuitMeasurements(voltage, resistor, bulbResistance, isClosed);
  const conducting = isClosed && current > 0;
  const toggle = () => setIsClosed((value) => !value);
  return (
    <ExperimentWorkspace
      code="VL · 02"
      title="Mạch điện một chiều"
      instruction="Chọn công tắc K trên sơ đồ để đóng mạch. Thay đổi U và R, rồi ghi lại các lần đo để so sánh."
      parameters={[
        { label: "Nguồn điện U", value: String(voltage), unit: "V" },
        { label: "Điện trở R", value: String(resistor), unit: "Ω" },
      ]}
      onReset={() => {
        setVoltage(12);
        setResistor(10);
        setIsClosed(false);
      }}
      controls={
        <>
          <div className="experiment-switch">
            <span>
              Công tắc K<small>{isClosed ? "Mạch kín" : "Mạch hở"}</small>
            </span>
            <button
              role="switch"
              aria-checked={isClosed}
              aria-label="Công tắc K"
              onClick={toggle}
            >
              {isClosed ? "Đang đóng" : "Đang mở"}
            </button>
          </div>
          <ParameterControl
            label="Hiệu điện thế nguồn"
            symbol="U"
            unit="V"
            min={0}
            max={24}
            step={0.5}
            value={voltage}
            onChange={setVoltage}
          />
          <ParameterControl
            label="Điện trở biến đổi"
            symbol="R"
            unit="Ω"
            min={1}
            max={100}
            value={resistor}
            onChange={setResistor}
          />
          <div className="experiment-select">
            <span>Điện trở bóng đèn</span>
            <strong>
              Rđ = 5 Ω <small>· Giữ cố định</small>
            </strong>
          </div>
        </>
      }
      readings={[
        { label: "Cường độ dòng điện I", value: current.toFixed(2), unit: "A" },
        {
          label: "Hiệu điện thế trên đèn",
          value: bulbVoltage.toFixed(2),
          unit: "V",
        },
        { label: "Công suất bóng đèn", value: bulbPower.toFixed(2), unit: "W" },
        {
          label: "Tổng điện trở",
          value: totalResistance.toFixed(1),
          unit: "Ω",
        },
      ]}
      guide={
        <>
          <p>
            Đóng công tắc để tạo mạch kín. Giữ nguyên điện trở, tăng điện áp và
            quan sát cường độ dòng điện.
          </p>
          <span className="formula">I = U / (R + Rđ)</span>
          <p>
            Đèn được mô hình hóa như điện trở 5 Ω không đổi. Công suất đèn Pđ =
            I²Rđ. Dấu chuyển động trên dây biểu diễn chiều dòng điện quy ước,
            không phải chiều electron.
          </p>
        </>
      }
    >
      <div className={`circuit-caption ${conducting ? "is-closed" : ""}`}>
        <i />
        {conducting
          ? "Mạch kín · Có dòng điện"
          : isClosed
            ? "Mạch kín · Điện áp bằng 0"
            : "Mạch hở · Chưa có dòng điện"}
      </div>
      <svg
        viewBox="0 0 940 500"
        role="img"
        aria-label={`Mạch điện gồm nguồn ${voltage} vôn, công tắc ${isClosed ? "đóng" : "mở"}, điện trở ${resistor} ôm và bóng đèn 5 ôm`}
      >
        <defs>
          <radialGradient id="bulb-light">
            <stop offset="0" stopColor="#f7cd70" stopOpacity=".5" />
            <stop offset="1" stopColor="#f7cd70" stopOpacity="0" />
          </radialGradient>
        </defs>
        <g
          fill="none"
          stroke="#4c6557"
          strokeWidth="2.5"
          strokeLinejoin="round"
        >
          <path d="M220 220V125H450 M525 125H730V219 M730 281V375H550 M450 375H220V270" />
          {conducting && (
            <path
              className="circuit-flow"
              style={{ animationDuration: `${Math.max(0.25, 1 / current)}s` }}
              d="M220 220V125H450 M525 125H730V219 M730 281V375H550 M450 375H220V270"
              stroke="#4a9d69"
              strokeWidth="5"
            />
          )}
          <path d="M450 357H550V393H450Z" fill="#f1f5f0" />
          <path
            d="M200 220H240 M208 237H232 M220 237V253 M200 253H240 M208 270H232"
            strokeWidth="3"
          />
        </g>
        <g fill="#718178" fontSize="12" fontFamily="inherit">
          <text x="172" y="224">
            +
          </text>
          <text x="174" y="273">
            −
          </text>
          <text x="150" y="305" textAnchor="middle">
            Nguồn U = {voltage} V
          </text>
          <text x="500" y="422" textAnchor="middle">
            R = {resistor} Ω
          </text>
        </g>
        <g
          className="circuit-switch"
          role="button"
          tabIndex={0}
          aria-label={isClosed ? "Mở công tắc K" : "Đóng công tắc K"}
          aria-pressed={isClosed}
          onClick={toggle}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              toggle();
            }
          }}
        >
          <rect
            className="switch-focus"
            x="424"
            y="57"
            width="125"
            height="105"
            rx="8"
            fill="transparent"
            stroke="transparent"
          />
          <circle cx="450" cy="125" r="5" fill="#4c6557" />
          <circle cx="525" cy="125" r="5" fill="#4c6557" />
          <path
            d={isClosed ? "M450 125H525" : "M450 125L510 86"}
            fill="none"
            stroke="#21624a"
            strokeWidth="4"
            strokeLinecap="round"
          />
          <text x="487" y="56" textAnchor="middle" fill="#43594a" fontSize="12">
            Công tắc K
          </text>
          <text
            x="487"
            y="186"
            textAnchor="middle"
            fill="#809084"
            fontSize="10"
          >
            Nhấp hoặc nhấn Enter
          </text>
        </g>
        {conducting && (
          <circle
            cx="730"
            cy="250"
            r="85"
            fill="url(#bulb-light)"
            opacity={Math.min(1, bulbPower / 10)}
          />
        )}
        <g
          fill={conducting ? "#fff5d7" : "#fbfcfb"}
          stroke={conducting ? "#b18737" : "#526b5a"}
          strokeWidth="2.5"
        >
          <circle cx="730" cy="250" r="31" />
          <path d="M708 228L752 272M708 272L752 228" />
        </g>
        <text x="786" y="247" fill="#43594a" fontSize="12">
          Bóng đèn
        </text>
        <text x="786" y="266" fill="#7a887e" fontSize="11">
          Rđ = 5 Ω
        </text>
        <g fill="#21624a" fontSize="12">
          <text x="500" y="294" textAnchor="middle">
            {conducting
              ? `I = ${current.toFixed(2)} A`
              : "Chọn công tắc K để bắt đầu"}
          </text>
          <text
            x="500"
            y="316"
            textAnchor="middle"
            fill="#87928a"
            fontSize="10"
          >
            Nguồn lý tưởng · Dây dẫn không có điện trở
          </text>
        </g>
      </svg>
    </ExperimentWorkspace>
  );
}
