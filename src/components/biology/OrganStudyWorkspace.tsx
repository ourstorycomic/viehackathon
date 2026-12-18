"use client";

import React from "react";
import Image from "next/image";
import { ArrowLeft, ChevronRight, Layers, Lightbulb, X } from "lucide-react";
import ModelViewer, { HotspotData } from "../ModelViewer";
import type { Organ } from "./BioOrganViewer";
import type { HandState } from "@/lib/handTracking";

const ORGAN_GROUPS = [
  { name: "Tuần hoàn & hô hấp", ids: ["heart", "lungs"] },
  { name: "Tiêu hóa", ids: ["liver", "stomach", "pancreas", "intestine"] },
  { name: "Tiết niệu", ids: ["kidney"] },
  { name: "Thần kinh & giác quan", ids: ["brain", "eyeball"] },
];
const THUMBNAILS = new Set(["heart", "brain", "liver", "lungs"]);

export function OrganCatalog({
  organs,
  selectedId,
  onSelect,
}: {
  organs: Organ[];
  selectedId: string;
  onSelect: (id: string) => void;
}) {
  return (
    <nav className="organ-catalog" aria-label="Danh mục cơ quan">
      <div className="organ-panel-heading">
        <h2>Cơ quan</h2>
        <span>{organs.length} mô hình</span>
      </div>
      <div className="organ-catalog-scroll">
        {ORGAN_GROUPS.map((group) => (
          <section key={group.name}>
            <h3>{group.name}</h3>
            {group.ids.map((id) => {
              const organ = organs.find((item) => item.id === id);
              if (!organ) return null;
              return (
                <button
                  key={id}
                  type="button"
                  aria-pressed={id === selectedId}
                  className="organ-catalog-item"
                  onClick={() => onSelect(id)}
                >
                  <span className="organ-catalog-preview" aria-hidden="true">
                    {THUMBNAILS.has(id) ? (
                      <Image
                        src={`/images/organs/${id}.webp`}
                        alt=""
                        width={42}
                        height={42}
                      />
                    ) : (
                      <Layers size={21} />
                    )}
                  </span>
                  <span>
                    <strong>{organ.name}</strong>
                    <small>{organ.latin}</small>
                  </span>
                  <ChevronRight size={14} aria-hidden="true" />
                </button>
              );
            })}
          </section>
        ))}
      </div>
      <p className="organ-catalog-hint">
        Chọn cơ quan, sau đó chọn cấu trúc để quan sát.
      </p>
    </nav>
  );
}

export function OrganInspector({
  organ,
  selected,
  onSelect,
}: {
  organ: Organ;
  selected: HotspotData | null;
  onSelect: (hotspot: HotspotData | null) => void;
}) {
  const specs = organ.specs && [
    ["Vị trí", organ.specs.location],
    ["Kích thước", organ.specs.size],
    ["Khối lượng", organ.specs.weight],
    ["Cấp máu", organ.specs.bloodSupply],
    ["Mô", organ.specs.tissue],
  ];
  return (
    <aside className="organ-inspector" aria-label={`Thông tin ${organ.name}`}>
      <div className="organ-panel-heading">
        <h2>Quan sát & tìm hiểu</h2>
        <Layers size={16} />
      </div>
      <div className="organ-inspector-scroll">
        <header className="organ-introduction">
          <p className="organ-eyebrow">{organ.systems[0]}</p>
          <h2>{organ.name}</h2>
          <span>{organ.latin}</span>
        </header>
        <section
          className={`organ-explanation ${selected ? "is-selected" : ""}`}
          aria-live="polite"
          aria-atomic="true"
        >
          <div className="organ-section-heading">
            <h3>{selected ? selected.label : "Chức năng chính"}</h3>
            {selected && (
              <button
                type="button"
                onClick={() => onSelect(null)}
                aria-label="Bỏ chọn cấu trúc"
              >
                <X size={15} />
              </button>
            )}
          </div>
          <p>{selected?.description || organ.function}</p>
        </section>
        <section
          className="organ-structures"
          aria-label="Chọn cấu trúc giải phẫu"
        >
          <div className="organ-section-heading">
            <h3>Cấu trúc giải phẫu</h3>
            <span>{organ.hotspots?.length ?? 0}</span>
          </div>
          <p>Chọn trong danh sách hoặc nhấp vào điểm trên mô hình.</p>
          <div className="organ-structure-list">
            {organ.hotspots?.map((hotspot, index) => (
              <button
                key={hotspot.id}
                type="button"
                aria-pressed={selected?.id === hotspot.id}
                onClick={() => onSelect(hotspot)}
              >
                <span className="organ-structure-number">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <span>{hotspot.label}</span>
                <ChevronRight size={14} />
              </button>
            ))}
          </div>
        </section>
        {specs && (
          <section className="organ-facts">
            <h3>Thông tin cơ quan</h3>
            <p>{organ.description}</p>
            <dl>
              {specs.map(([label, value]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
          </section>
        )}
        {organ.note && (
          <div className="organ-study-note">
            <Lightbulb size={17} />
            <p>{organ.note}</p>
          </div>
        )}
      </div>
    </aside>
  );
}

export default function OrganStudyWorkspace({
  organs,
  organ,
  selected,
  onSelectOrgan,
  onSelectStructure,
  onBackToBody,
  handStateRef,
  light = true,
  className = "",
}: {
  organs: Organ[];
  organ: Organ;
  selected: HotspotData | null;
  onSelectOrgan: (id: string) => void;
  onSelectStructure: (hotspot: HotspotData | null) => void;
  onBackToBody?: () => void;
  handStateRef?: React.MutableRefObject<HandState>;
  light?: boolean;
  className?: string;
}) {
  return (
    <div className={`organ-study-workspace ${className}`}>
      <OrganCatalog
        organs={organs}
        selectedId={organ.id}
        onSelect={onSelectOrgan}
      />
      <main
        className="organ-study-stage"
        aria-label={`Mô hình 3D ${organ.name}`}
      >
        <div className="organ-stage-heading">
          <div>
            {onBackToBody && (
              <button
                type="button"
                className="organ-back"
                onClick={onBackToBody}
                aria-label="Quay lại cơ thể"
              >
                <ArrowLeft size={16} />
              </button>
            )}
            <h2>{organ.name}</h2>
            <span>{organ.latin}</span>
          </div>
          <span>{organ.hotspots?.length ?? 0} cấu trúc có chú giải</span>
        </div>
        <div className="organ-model-area">
          <ModelViewer
            light={light}
            modelUrl={organ.file}
            hotspots={organ.hotspots}
            showSelectionTooltip={false}
            onHotspotClick={onSelectStructure}
            selectedHotspotId={selected?.id ?? null}
            onClearSelection={() => onSelectStructure(null)}
            handStateRef={handStateRef}
          />
        </div>
      </main>
      <OrganInspector
        key={organ.id}
        organ={organ}
        selected={selected}
        onSelect={onSelectStructure}
      />
    </div>
  );
}
