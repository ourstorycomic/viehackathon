"use client";

import React, { useState, useMemo, useCallback } from "react";
import {
  Chemical,
  labChemicals as chemicals,
  chemicalCategories,
  getStateLabel,
} from "@/lib/chemicals";

import { getReaction } from "@/lib/reactions";
import ChemicalSampleIllustration from "./workspace/ChemicalSampleIllustration";

interface ChemicalSelectorProps {
  onSelect: (chemical: Chemical) => void;
  disabled: boolean;
  selectedIds: string[];
  slot1: Chemical | null;
  slot2: Chemical | null;
  onReplace: (slot: 1 | 2, chemical: Chemical) => void;
  onReset?: () => void;
  onTouchDragStart?: (chemical: Chemical, x: number, y: number) => void;
  onTouchDragMove?: (x: number, y: number) => void;
  onTouchDragEnd?: () => void;
}

// ─── Chuẩn hóa tiếng Việt (bỏ dấu) để tìm kiếm linh hoạt (dong -> Đồng, sat -> Sắt) ───
export function normalizeVietnamese(str: string): string {
  if (!str) return "";
  return str
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "d")
    .toLowerCase()
    .trim();
}

// ─── Chuyển đổi ký tự chỉ số dưới (subscript) sang số thường (H₂SO₄ -> H2SO4, Cu(OH)₂ -> Cu(OH)2) ───
export function normalizeChemicalFormula(formula: string): string {
  if (!formula) return "";
  const subscriptMap: Record<string, string> = {
    "₀": "0",
    "₁": "1",
    "₂": "2",
    "₃": "3",
    "₄": "4",
    "₅": "5",
    "₆": "6",
    "₇": "7",
    "₈": "8",
    "₉": "9",
    "⁺": "+",
    "⁻": "-",
  };
  return formula.replace(/[₀-₉⁺⁻]/g, (char) => subscriptMap[char] || char);
}

export default function ChemicalSelector({
  onSelect,
  disabled,
  selectedIds,
  slot1,
  slot2,
  onReplace,
  onReset,
  onTouchDragStart,
  onTouchDragMove,
  onTouchDragEnd,
}: ChemicalSelectorProps) {
  const [activeCategory, setActiveCategory] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [replaceSlot, setReplaceSlot] = useState<0 | 1 | 2>(0);
  const [suggestedOnly, setSuggestedOnly] = useState(false);

  // ─── Xác định chất tham chiếu (khi người dùng đã chọn 1 chất duy nhất) ───
  const refChemical = useMemo(() => {
    if (slot1 && !slot2) return slot1;
    if (!slot1 && slot2) return slot2;
    return null;
  }, [slot1, slot2]);

  // ─── Lập danh sách các hóa chất có phản ứng với refChemical ───
  const reactableIds = useMemo(() => {
    if (!refChemical) return new Set<string>();
    const set = new Set<string>();
    for (const c of chemicals) {
      if (c.id === refChemical.id) continue;
      const r = getReaction(refChemical, c) || getReaction(c, refChemical);
      // Chỉ coi là có phản ứng nếu r tồn tại và r.type !== "none"
      if (r && r.type !== "none") {
        set.add(c.id);
      }
    }
    return set;
  }, [refChemical]);

  const filteredChemicals = useMemo(() => {
    const q = searchQuery.trim();
    if (!q) {
      return chemicals.filter(
        (c) => activeCategory === "all" || c.category === activeCategory,
      );
    }

    const normQuery = normalizeVietnamese(normalizeChemicalFormula(q));
    const rawQueryLower = q.toLowerCase();

    // Tính điểm phù hợp cho mỗi chất để đưa kết quả chính xác nhất lên đầu
    const scored: { chemical: Chemical; score: number }[] = [];

    for (const c of chemicals) {
      if (activeCategory !== "all" && c.category !== activeCategory) {
        continue;
      }

      const rawFormula = c.formula || "";
      const flatFormula = normalizeChemicalFormula(rawFormula);
      const normName = normalizeVietnamese(c.name);
      const normFormula = normalizeVietnamese(flatFormula);
      const normId = normalizeVietnamese(c.id);

      let score = 0;

      // 1. Khớp chính xác công thức hóa học (Tuyệt đối ưu tiên, ví dụ: "Cu", "Fe", "H2SO4", "NaCl")
      if (
        flatFormula.toLowerCase() === rawQueryLower ||
        rawFormula.toLowerCase() === rawQueryLower ||
        normFormula === normQuery
      ) {
        score = Math.max(score, 1000);
      }
      // 2. Khớp chính xác tên hóa chất (ví dụ: "Đồng", "dong", "Sắt", "sat")
      else if (normName === normQuery) {
        score = Math.max(score, 900);
      }
      // 3. Tên hoặc công thức bắt đầu bằng từ khóa (ví dụ: "Axit Sun...", "CuSO4...")
      else if (
        flatFormula.toLowerCase().startsWith(rawQueryLower) ||
        normFormula.startsWith(normQuery)
      ) {
        score = Math.max(score, 800);
      } else if (normName.startsWith(normQuery)) {
        score = Math.max(score, 700);
      }
      // 4. Tên chứa từ khóa như một từ hoàn chỉnh (ví dụ: "Đồng" trong "Đồng(II) Sunfat", "vôi" trong "Nước Vôi Trong")
      else {
        const nameWords = normName.split(/[\s()_,-]+/).filter(Boolean);
        const isNameWordMatch = nameWords.some(
          (w) => w === normQuery || w.startsWith(normQuery),
        );
        if (isNameWordMatch) {
          score = Math.max(score, 600);
        } else if (normName.includes(normQuery)) {
          score = Math.max(score, 500);
        } else if (
          flatFormula.toLowerCase().includes(rawQueryLower) ||
          normFormula.includes(normQuery)
        ) {
          score = Math.max(score, 400);
        } else if (normId === normQuery || normId.includes(normQuery)) {
          score = Math.max(score, 300);
        } else if (q.length >= 3) {
          // Hỗ trợ từ đồng nghĩa IUPAC (sulf <-> sunf, chlor <-> clor)
          const synonymName =
            normName.replace(/sunf/g, "sulf").replace(/clor/g, "chlor") +
            " " +
            normName.replace(/sulf/g, "sunf").replace(/chlor/g, "clor");
          if (synonymName.includes(normQuery)) {
            score = Math.max(score, 250);
          }
        }
      }

      if (score > 0) {
        scored.push({ chemical: c, score });
      }
    }

    // Sắp xếp theo điểm số giảm dần
    scored.sort((a, b) => b.score - a.score);
    return scored.map((s) => s.chemical);
  }, [activeCategory, searchQuery]);

  const handleChemicalClick = useCallback(
    (chemical: Chemical) => {
      if (replaceSlot) {
        onReplace(replaceSlot, chemical);
        return;
      }
      if (disabled) {
        // Khi đang có phản ứng hoàn thành hoặc bị khóa, bấm vào bất kỳ chất nào sẽ dọn bàn và chọn ngay chất đó làm chất đầu tiên
        if (onReset) {
          onReset();
          setTimeout(() => {
            onSelect(chemical);
          }, 40);
        }
        return;
      }
      if (selectedIds.includes(chemical.id)) return;
      onSelect(chemical);
    },
    [disabled, onReset, onSelect, onReplace, replaceSlot, selectedIds],
  );

  const handleDragStart = useCallback(
    (e: React.DragEvent, chemical: Chemical) => {
      if (disabled) {
        if (onReset) {
          onReset();
        } else {
          e.preventDefault();
          return;
        }
      }
      e.dataTransfer.setData("application/simlab-chemical", chemical.id);
      e.dataTransfer.effectAllowed = "copy";
      const dragImage = e.currentTarget as HTMLElement;
      e.dataTransfer.setDragImage(
        dragImage,
        dragImage.offsetWidth / 2,
        dragImage.offsetHeight / 2,
      );
    },
    [disabled, onReset],
  );

  // ─── Touch Drag & Drop cho Mobile & Tablet ───
  const touchDataRef = React.useRef<{
    startX: number;
    startY: number;
    chemical: Chemical;
    isDragging: boolean;
    time: number;
  } | null>(null);
  const lastTouchTapTimeRef = React.useRef<number>(0);

  const handleTouchStart = useCallback(
    (e: React.TouchEvent, chemical: Chemical) => {
      if (e.touches.length === 0) return;
      if (disabled && !onReset) return;
      if (selectedIds.includes(chemical.id)) return;

      const touch = e.touches[0];
      touchDataRef.current = {
        startX: touch.clientX,
        startY: touch.clientY,
        chemical,
        isDragging: false,
        time: Date.now(),
      };
    },
    [disabled, onReset, selectedIds],
  );

  const handleTouchMove = useCallback(
    (e: React.TouchEvent) => {
      if (!touchDataRef.current || e.touches.length === 0) return;
      const touch = e.touches[0];
      const dx = touch.clientX - touchDataRef.current.startX;
      const dy = touch.clientY - touchDataRef.current.startY;
      const dist = Math.sqrt(dx * dx + dy * dy);

      // Khi di chuyển ngón tay quá 8px -> kích hoạt kéo thả
      if (!touchDataRef.current.isDragging && dist > 8) {
        touchDataRef.current.isDragging = true;
        onTouchDragStart?.(
          touchDataRef.current.chemical,
          touch.clientX,
          touch.clientY,
        );
        if (typeof window !== "undefined" && navigator.vibrate) {
          navigator.vibrate(20);
        }
      }

      if (touchDataRef.current.isDragging) {
        if (e.cancelable) e.preventDefault();
        onTouchDragMove?.(touch.clientX, touch.clientY);
      }
    },
    [onTouchDragStart, touchDataRef, onTouchDragMove],
  );

  const handleTouchEnd = useCallback(() => {
    if (!touchDataRef.current) return;
    if (touchDataRef.current.isDragging) {
      onTouchDragEnd?.();
    } else {
      // Chạm nhanh (Tap) -> Thêm trực tiếp vào ống nghiệm
      const chem = touchDataRef.current.chemical;
      lastTouchTapTimeRef.current = Date.now();
      handleChemicalClick(chem);
      if (typeof window !== "undefined" && navigator.vibrate) {
        navigator.vibrate(30);
      }
    }
    touchDataRef.current = null;
  }, [handleChemicalClick, onTouchDragEnd]);

  const handleTouchCancel = useCallback(() => {
    if (touchDataRef.current?.isDragging) {
      onTouchDragEnd?.();
    }
    touchDataRef.current = null;
  }, [onTouchDragEnd]);

  const getChemicalState = (id: string) => {
    if (!slot1 && !slot2) return "available";
    if (slot1?.id === id) return "slot1";
    if (slot2?.id === id) return "slot2";
    return "available";
  };

  const visible =
    suggestedOnly && refChemical
      ? filteredChemicals.filter((c) => reactableIds.has(c.id))
      : filteredChemicals;
  return (
    <section className="chemical-register" aria-label="Danh mục hóa chất">
      <div className="chemical-register-heading">
        <div>
          <h2>Kho hóa chất</h2>
          <span>{chemicals.length} chất</span>
        </div>
        <input
          type="search"
          aria-label="Tìm hóa chất theo tên hoặc công thức"
          placeholder="Tên chất hoặc công thức…"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
        <div
          className="chemical-placement"
          role="group"
          aria-label="Vị trí nhận hóa chất"
        >
          {([0, 1, 2] as const).map((slot) => (
            <button
              key={slot}
              type="button"
              aria-pressed={replaceSlot === slot}
              onClick={() => setReplaceSlot(slot)}
            >
              {slot === 0 ? "Tự thêm" : `Thay chất ${slot}`}
            </button>
          ))}
        </div>
        <div className="chemical-slots">
          <span>
            01 <b>{slot1?.formula || "Chưa chọn"}</b>
          </span>
          <span>
            02 <b>{slot2?.formula || "Chưa chọn"}</b>
          </span>
          {onReset && (
            <button onClick={onReset} disabled={!slot1 && !slot2}>
              Dọn bàn
            </button>
          )}
        </div>
        {refChemical && (
          <label className="chemical-suggest">
            <input
              type="checkbox"
              checked={suggestedOnly}
              onChange={(e) => setSuggestedOnly(e.target.checked)}
            />
            Chỉ gợi ý cặp có dữ liệu phản ứng
          </label>
        )}
        <p>
          {disabled
            ? "Chọn một chất để bắt đầu lượt thực hành mới."
            : "Chọn bằng chuột hoặc kéo chất vào dụng cụ."}
        </p>
      </div>
      <div className="chemical-register-count">
        {visible.length} kết quả<span>Công thức · Trạng thái</span>
      </div>
      <div className="chemical-register-body">
        <nav className="chemical-category-nav" aria-label="Nhóm hóa chất">
          {chemicalCategories.map((category) => (
            <button
              key={category.id}
              type="button"
              aria-pressed={activeCategory === category.id}
              onClick={() => setActiveCategory(category.id)}
            >
              <span>{category.name}</span>
              <small>
                {category.id === "all"
                  ? chemicals.length
                  : chemicals.filter(
                      (chemical) => chemical.category === category.id,
                    ).length}
              </small>
            </button>
          ))}
        </nav>
        <div className="chemical-register-list">
          {visible.map((chemical) => {
            const placed = selectedIds.includes(chemical.id);
            return (
              <button
                key={chemical.id}
                className={
                  "chemical-register-row" + (placed ? " is-selected" : "")
                }
                aria-pressed={placed}
                disabled={placed && !replaceSlot}
                draggable={!placed && (!disabled || !!onReset)}
                onClick={() => {
                  if (Date.now() - lastTouchTapTimeRef.current < 650) return;
                  handleChemicalClick(chemical);
                }}
                onDragStart={(e) => handleDragStart(e, chemical)}
                onTouchStart={(e) => handleTouchStart(e, chemical)}
                onTouchMove={handleTouchMove}
                onTouchEnd={handleTouchEnd}
                onTouchCancel={handleTouchCancel}
                title={chemical.name + " (" + chemical.formula + ")"}
              >
                <ChemicalSampleIllustration chemical={chemical} />
                <span>
                  <strong>{chemical.formula}</strong>
                  <small>{chemical.name}</small>
                </span>
                <span className="chemical-row-state">
                  {placed ? "Đã chọn" : getStateLabel(chemical.state)}
                </span>
                {(chemical.corrosive ||
                  chemical.toxic ||
                  chemical.flammable ||
                  chemical.hazardous) && (
                  <em>
                    {[
                      chemical.corrosive && "Ăn mòn",
                      chemical.toxic && "Độc",
                      chemical.flammable && "Dễ cháy",
                      chemical.hazardous &&
                        !chemical.corrosive &&
                        !chemical.toxic &&
                        !chemical.flammable &&
                        "Nguy hại",
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </em>
                )}
              </button>
            );
          })}
          {!visible.length && (
            <div className="chemical-register-empty">
              <p>Không tìm thấy hóa chất phù hợp.</p>
              <button
                onClick={() => {
                  setSearchQuery("");
                  setActiveCategory("all");
                  setSuggestedOnly(false);
                }}
              >
                Xóa bộ lọc
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
