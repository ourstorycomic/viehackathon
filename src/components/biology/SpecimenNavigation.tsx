"use client";
import React from "react";
import Image from "next/image";
import { CELL_TYPES } from "./data/organellesData";

const groups = [
  { title: "Tế bào nhân thực", ids: ["plant", "animal", "yeast"] },
  { title: "Tế bào chuyên hóa", ids: ["neuron", "sperm", "blood"] },
  { title: "Vi khuẩn & Virus", ids: ["bacteria", "virus"] },
];
export default function SpecimenNavigation({
  selectedId,
  onSelect,
}: {
  selectedId: string;
  onSelect: (id: string) => void;
}) {
  return (
    <nav
      id="cell-specimen-navigation"
      className="specimen-navigation"
      aria-label="Danh mục mẫu Sinh học"
    >
      <header>
        <strong>Mẫu quan sát</strong>
        <span>{CELL_TYPES.length} mô hình</span>
      </header>
      {groups.map((group) => (
        <section key={group.title}>
          <h3>{group.title}</h3>
          <div>
            {group.ids.map((id) => {
              const specimen = CELL_TYPES.find((item) => item.id === id)!;
              return (
                <button
                  key={id}
                  aria-pressed={selectedId === id}
                  onClick={() => onSelect(id)}
                >
                  <Image
                    src={specimen.thumbnail}
                    alt=""
                    width={44}
                    height={40}
                  />
                  <span>
                    <strong>{specimen.name}</strong>
                    <small>{specimen.nameEn}</small>
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      ))}
    </nav>
  );
}
