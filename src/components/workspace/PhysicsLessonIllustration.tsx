"use client";

import React from "react";
import Physics2DDiagram from "@/app/physics/components/Physics2DDiagram";
import { physics2DDefaults, type Physics2DId } from "@/lib/physics2dCatalog";
import {
  evaluatePhysics2D,
  physics2DDuration,
  INITIAL_PHYSICS_2D,
} from "@/lib/physics2d";

/** Uses the workbench's own geometry and calculations; no animation loop in the list. */
export default function PhysicsLessonIllustration({ id }: { id: Physics2DId }) {
  const parameters = physics2DDefaults(id);
  const time = physics2DDuration(id, parameters) * 0.22;
  const result = evaluatePhysics2D(id, parameters, {
    ...INITIAL_PHYSICS_2D(id),
    time,
  });
  return (
    <span
      className="physics-lesson-illustration"
      data-lesson-preview={id}
      aria-hidden="true"
    >
      {id === "pendulum" ? (
        <svg viewBox="0 0 600 400" fill="none">
          <path
            d="M110 330H480M170 330V65H430"
            stroke="#708477"
            strokeWidth="9"
          />
          <path
            d="M325 75V315"
            stroke="#bacabd"
            strokeWidth="3"
            strokeDasharray="8 8"
          />
          <path d="M325 75L416 266" stroke="#3e6652" strokeWidth="5" />
          <path
            d="M235 270Q325 330 416 266"
            stroke="#87a9b5"
            strokeWidth="3"
            strokeDasharray="8 8"
          />
          <circle cx="325" cy="75" r="9" fill="#486952" />
          <circle
            cx="416"
            cy="266"
            r="30"
            fill="#c49b62"
            stroke="#806243"
            strokeWidth="4"
          />
          <path d="M325 145Q343 145 354 137" stroke="#ae7752" strokeWidth="4" />
        </svg>
      ) : id === "circuit" ? (
        <svg viewBox="0 0 600 400" fill="none">
          <path
            d="M120 175V95H450V300H120V225"
            stroke="#54725e"
            strokeWidth="6"
          />
          <path
            d="M100 175H140M90 200H150M100 225H140"
            stroke="#3d6055"
            strokeWidth="7"
          />
          <path d="M260 95H320" stroke="#f0f5ed" strokeWidth="15" />
          <path d="M260 95L310 63" stroke="#b8874e" strokeWidth="6" />
          <circle
            cx="450"
            cy="200"
            r="44"
            fill="#fcf1cb"
            stroke="#b18b48"
            strokeWidth="4"
          />
          <path
            d="M425 177L475 223M475 177L425 223"
            stroke="#b18b48"
            strokeWidth="4"
          />
          <path
            d="M210 300L224 280L248 320L272 280L296 320L320 280L334 300"
            stroke="#a57550"
            strokeWidth="5"
          />
        </svg>
      ) : id === "optics" ? (
        <svg viewBox="0 0 600 400" fill="none">
          <path d="M45 230H555" stroke="#a4b7a6" strokeWidth="3" />
          <path
            d="M300 65Q335 230 300 340Q265 230 300 65Z"
            fill="#c6e4e9"
            stroke="#638a9d"
            strokeWidth="3"
          />
          <path
            d="M115 230V115L103 132M115 115L127 132"
            stroke="#467a58"
            strokeWidth="7"
          />
          <path
            d="M115 115H300L495 351M115 115L495 351"
            stroke="#bb8d4c"
            strokeWidth="3"
          />
          <path
            d="M495 230V351L483 334M495 351L507 334"
            stroke="#9c7155"
            strokeWidth="6"
          />
          <circle cx="395" cy="230" r="5" fill="#638a9d" />
        </svg>
      ) : (
        <Physics2DDiagram
          id={id}
          p={parameters}
          result={result}
          time={time}
          onSet={() => {}}
          interactive={false}
        />
      )}
    </span>
  );
}
