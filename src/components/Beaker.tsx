"use client";

import React, { useId } from "react";
import { glasswareGeometries, glasswareNames, type ChemicalSample, type GlasswareType, type ReactionPresentation } from "../lib/glassware";
import ReactionVesselEffects from "./ReactionVesselEffects";
import "./Beaker.css";

export interface BeakerProps {
  chemical: ChemicalSample | null;
  glassware?: GlasswareType;
  presentation?: ReactionPresentation | null;
  isReacting?: boolean;
  reactionStartedAt?: number;
  displayScale?: number;
  slotNumber?: number;
  onClear?: () => void;
  isDragOver?: boolean;
}

/** Draws supplied material and presentation data; never resolves a reaction. */
export default function Beaker({ chemical, glassware = "test-tube", presentation, isReacting = false, reactionStartedAt, displayScale = 1, slotNumber = 1, onClear, isDragOver = false }: BeakerProps) {
  const uid = `vessel-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const geometry = glasswareGeometries[glassware];
  const area = geometry.contentArea;
  const bottom = area.y + area.height;
  const liquid = chemical?.state === "liquid" || chemical?.state === "aqueous";
  const surface = bottom - area.height * .52;
  const colour = presentation?.liquidColor || chemical?.liquidColor || chemical?.color || "#c5e2ed";
  const solidColour = chemical?.solidColor || chemical?.color || "#82938c";
  const solidScale = Math.min(1, area.width / 80);
  return <figure className={`dat-vessel ${isDragOver ? "dat-vessel--drop" : ""}`} aria-label={`${glasswareNames[glassware]} ${slotNumber}`}>
    <figcaption>{glasswareNames[glassware]} {slotNumber}</figcaption>
    <svg width={geometry.width * displayScale} height={geometry.height * displayScale} viewBox={geometry.viewBox} role="img" aria-label={chemical ? `${chemical.formula} in a ${glasswareNames[glassware].toLowerCase()}` : `Empty ${glasswareNames[glassware].toLowerCase()}`}>
      <defs>
        <clipPath id={`${uid}-inside`}><path d={geometry.interior}/></clipPath>
        <linearGradient id={`${uid}-glass`}><stop stopColor="#d8eaf2" stopOpacity=".5"/><stop offset=".45" stopColor="#fff" stopOpacity=".08"/><stop offset="1" stopColor="#b9d3dc" stopOpacity=".4"/></linearGradient>
        <linearGradient id={`${uid}-liquid`} x2="0" y2="1"><stop stopColor={colour} stopOpacity=".6"/><stop offset="1" stopColor={colour} stopOpacity=".92"/></linearGradient>
      </defs>
      <path d={geometry.body} fill={`url(#${uid}-glass)`} stroke="#7c9fac" strokeWidth="1.5"/>
      <g clipPath={`url(#${uid}-inside)`} data-material-state={chemical?.state || "empty"}>
        {liquid && <><rect x={area.x} y={surface} width={area.width} height={bottom - surface + 12} fill={`url(#${uid}-liquid)`}/><ellipse cx={area.x + area.width / 2} cy={surface} rx={area.width / 2} ry="3" fill={colour} stroke="#ffffff" strokeOpacity=".6"/></>}
        {chemical?.state === "solid" && (chemical.solidType === "powder" ? <g>
          <path d={`M${area.x} ${bottom}Q${area.x + area.width * .55} ${bottom - 30} ${area.x + area.width} ${bottom}Z`} fill={solidColour}/>
          {Array.from({ length: 22 }, (_, index) => <circle key={index} cx={area.x + 4 + ((index * 23) % Math.max(1, area.width - 8))} cy={bottom - 3 - (index * 7 % 15)} r={.8 + index % 3 * .35} fill={solidColour} stroke="#53665d" strokeWidth=".3"/>)}
        </g> : <g>{Array.from({ length: 5 }, (_, index) => <path key={index} d="M-8 0L-4-10L7-8L11 2L2 8Z" transform={`translate(${area.x + area.width * (.2 + index % 3 * .28)} ${bottom - 8 - Math.floor(index / 3) * 12}) scale(${solidScale})`} fill={solidColour} stroke="#526c65" strokeWidth=".6"/>)}</g>)}
        {chemical?.state === "gas" && <text x={area.x + area.width / 2} y={area.y + area.height / 2} textAnchor="middle" fontSize="10" fill="#496670">Gas: {chemical.formula}</text>}
      </g>
      <ReactionVesselEffects presentation={presentation || null} geometry={geometry} clipId={`${uid}-inside`} surfaceY={liquid ? surface : bottom - 20} active={isReacting} startedAt={reactionStartedAt}/>
      <path d={geometry.rim} fill="#e7f0f3" fillOpacity=".8" stroke="#86a8b3" strokeWidth="1.1"/>
      {glassware === "beaker" && [1, 2, 3, 4].map((mark) => <g key={mark}><path d={`M${area.x + 4} ${bottom - mark * 23}h12`} stroke="#668b97" strokeWidth=".7"/><text x={area.x + 19} y={bottom - mark * 23 + 3} fontSize="7" fill="#496873">{mark * 20}</text></g>)}
      <path d={`M${area.x + 6} ${area.y + 9}v${Math.max(12, area.height * .5)}`} stroke="white" strokeWidth="3" strokeLinecap="round" opacity=".65"/>
    </svg>
    <div className="dat-vessel__label">{chemical ? <><strong>{chemical.formula}</strong><small>{chemical.state === "aqueous" ? "Aqueous solution" : chemical.state.charAt(0).toUpperCase() + chemical.state.slice(1)}</small></> : <small>Add a chemical sample</small>}</div>
    {chemical && onClear && <button type="button" className="dat-vessel__clear" onClick={onClear} aria-label={`Clear ${glasswareNames[glassware].toLowerCase()} ${slotNumber}`}>Clear</button>}
  </figure>;
}
