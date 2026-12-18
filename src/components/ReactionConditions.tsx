"use client";
import React from "react";
import type { ReactionConditions as Conditions } from "@/lib/reactions";
export type ConditionMode = "room" | "heated" | "concentrated" | "concentrated-heated" | "ignited";
export function conditionsForMode(mode: ConditionMode): Conditions {
  return { heated: mode.includes("heated"), concentrated: mode.includes("concentrated"), ignited: mode === "ignited" };
}
export default function ReactionConditions({value,onChange,disabled}:{value:ConditionMode;onChange:(mode:ConditionMode)=>void;disabled?:boolean}) {
  return <div className="reaction-condition-controls" role="group" aria-label="Điều kiện phản ứng">
    <span>Điều kiện khảo sát</span>
    {([ ["room","Nhiệt độ phòng"], ["heated","Đun nóng"], ["concentrated","Axit đặc"], ["concentrated-heated","Đặc + đun nóng"], ["ignited","Có mồi phản ứng"] ] as const).map(([mode,label])=><button type="button" key={mode} aria-pressed={value===mode} disabled={disabled} onClick={()=>onChange(mode)}>{label}</button>)}
  </div>;
}
