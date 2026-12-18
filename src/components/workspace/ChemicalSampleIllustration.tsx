"use client";

import React from "react";
import { isLiquidState, type Chemical } from "@/lib/chemicals";

export default function ChemicalSampleIllustration({
  chemical,
}: {
  chemical: Chemical;
}) {
  const liquid = isLiquidState(chemical.state);
  const color = liquid
    ? chemical.liquidColor
    : chemical.solidColor || chemical.color;
  return (
    <svg
      viewBox="0 0 48 64"
      className="chemical-sample-illustration"
      aria-hidden="true"
      data-sample-state={chemical.state}
    >
      <ellipse cx="24" cy="60" rx="18" ry="2" fill="#d9e2d7" />
      <path
        d="M17 10V18L9 26V55Q9 58 13 58H35Q39 58 39 55V26L31 18V10Z"
        fill="#f2f7f4"
        stroke="#8da59a"
        strokeWidth="1.2"
      />
      <rect
        x="15"
        y="5"
        width="18"
        height="7"
        rx="1.5"
        fill={
          chemical.category === "acid"
            ? "#b18b67"
            : chemical.category === "base"
              ? "#698e7a"
              : "#78909c"
        }
      />
      {liquid ? (
        <>
          <path
            d="M10 33H38V54Q38 57 34 57H14Q10 57 10 54Z"
            fill={color}
            fillOpacity="0.8"
          />
          <path
            d="M10 33Q24 36 38 33"
            fill="none"
            stroke="#8da59a"
            strokeWidth="0.7"
          />
        </>
      ) : chemical.state === "gas" ? (
        <g fill={chemical.color} stroke="#91a49b" strokeWidth="0.5">
          <circle cx="15" cy="29" r="2" />
          <circle cx="30" cy="25" r="2" />
          <circle cx="25" cy="49" r="2" />
          <circle cx="33" cy="52" r="2" />
          <circle cx="14" cy="51" r="2" />
        </g>
      ) : chemical.solidType === "metal" ? (
        <g fill={color} stroke="#75857b" strokeWidth="0.7">
          <path d="M12 51L25 44L29 48L16 55Z" />
          <path d="M23 53L32 45L36 49L28 56Z" />
        </g>
      ) : (
        <g fill={color} stroke="#a1b0a4" strokeWidth="0.6">
          <path d="M11 55L15 47L21 50L25 44L32 47L37 55Z" />
          <path d="M18 54L22 49L29 56M30 48L27 52" fill="none" />
        </g>
      )}
      <rect
        x="13"
        y="35"
        width="22"
        height="13"
        rx="1"
        fill="#fff"
        stroke="#d8e1d9"
        strokeWidth="0.5"
      />
      <path d="M17 39H31M17 42H28M17 45H24" stroke="#96a69a" strokeWidth="1" />
      <path
        d="M13 27V32M13 50V53"
        stroke="#fff"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}
