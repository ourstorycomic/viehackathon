"use client";
import { useState } from "react";
import { ArrowLeftRight, ChevronDown, ShieldCheck } from "lucide-react";
import { getMission, missionReaction, type Locale } from "@/lib/learning";

/** A controlled comparison: the acid and conditions stay fixed. */
export default function CounterfactualBench({
  locale,
  initialMetal,
}: {
  locale: Locale;
  initialMetal: "zn" | "cu";
}) {
  const [open, setOpen] = useState(false);
  const [metal, setMetal] = useState(initialMetal);
  const mission = getMission(
    metal === "zn" ? "invisible-gas" : "copper-exception",
  )!;
  const reaction = missionReaction(mission);
  const vi = locale === "vi";
  return (
    <section className="counterfactual-bench">
      <button
        className="counterfactual-toggle"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <ArrowLeftRight size={17} />
        <span>
          {vi
            ? "Nếu chỉ đổi kim loại thì sao?"
            : "What if we change only the metal?"}
        </span>
        <ChevronDown size={16} />
      </button>
      {open && (
        <div className="counterfactual-content">
          <span className="eyebrow">
            {vi
              ? "MỘT BIẾN THAY ĐỔI · MỘT SO SÁNH CÔNG BẰNG"
              : "ONE VARIABLE CHANGED · A FAIR COMPARISON"}
          </span>
          <p>
            {vi
              ? "Giữ nguyên HCl loãng và nhiệt độ phòng. Chuyển giữa kẽm và đồng để kiểm tra quy tắc của bạn."
              : "Keep dilute HCl and room temperature fixed. Switch between zinc and copper to test your rule."}
          </p>
          <div
            className="counterfactual-options"
            role="group"
            aria-label={
              vi ? "Chọn kim loại để so sánh" : "Choose comparison metal"
            }
          >
            <button
              aria-pressed={metal === "zn"}
              onClick={() => setMetal("zn")}
            >
              Zn <span>{vi ? "Kẽm" : "Zinc"}</span>
            </button>
            <button
              aria-pressed={metal === "cu"}
              onClick={() => setMetal("cu")}
            >
              Cu <span>{vi ? "Đồng" : "Copper"}</span>
            </button>
            <span>
              + HCl <small>25 °C</small>
            </span>
          </div>
          <div className="counterfactual-result" aria-live="polite">
            <b>{reaction?.equation}</b>
            <p>{mission.observation[locale]}</p>
          </div>
          <span className="counterfactual-source">
            <ShieldCheck size={13} />
            {vi
              ? "Từ bộ dữ liệu phản ứng, không phải suy đoán của AI"
              : "From the reaction dataset, not an AI prediction"}
          </span>
        </div>
      )}
    </section>
  );
}
