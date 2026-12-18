"use client";

import React from "react";
import { REACTION_TYPE_LABELS, type ReactionResult } from "@/lib/reactions";
import { BookOpen, RotateCcw } from "lucide-react";
import { ReactionVideoResources } from "./ExperimentMedia";
import { equationMarkup } from "@/lib/equationMarkup";
import "./ReactionInfo.css";

interface ReactionInfoProps {
  reaction: ReactionResult;
  onReset?: () => void;
  onReplay?: () => void;
  onOpenExperiments?: () => void;
}

export default function ReactionInfo({
  reaction,
  onReset,
  onReplay,
  onOpenExperiments,
}: ReactionInfoProps) {
  return (
    <section
      id="reaction-details-area"
      className="reaction-result-note"
      aria-label="Kết quả và tư liệu thí nghiệm"
    >
      <header>
        <div>
          <span>KẾT QUẢ THỰC HÀNH</span>
          <h2>{REACTION_TYPE_LABELS[reaction.type] || "Quan sát phản ứng"}</h2>
        </div>
        <small>
          {reaction.heatChange === "exothermic"
            ? "Tỏa nhiệt"
            : reaction.heatChange === "endothermic"
              ? "Thu nhiệt"
              : "Nhiệt độ ít thay đổi"}
        </small>
      </header>
      <div className="reaction-result-content">
        <p>{reaction.description}</p>
        <div className="reaction-equation">
          <span>Phương trình</span>
          {reaction.equationHtml ? (
            <strong aria-label={reaction.equation} dangerouslySetInnerHTML={{ __html: equationMarkup(reaction.equationHtml) }} />
          ) : <strong>{reaction.equation}</strong>}
        </div>
        <h3>Hiện tượng quan sát</h3>
        <ol>
          {reaction.observations.map((observation) => (
            <li key={observation}>{observation}</li>
          ))}
        </ol>
        {!!reaction.conditions?.length && (
          <p className="reaction-conditions">
            Điều kiện: {reaction.conditions.join(" · ")}
          </p>
        )}
        <ReactionVideoResources key={reaction.equation} reaction={reaction}/>
      </div>
      <footer className="reaction-result-actions">
        {onReset && (
          <button className="ui-button" onClick={onReset}>
            <RotateCcw size={15} />
            Dọn bàn
          </button>
        )}
        {onReplay && (
          <button className="ui-button" onClick={onReplay}>
            Làm lại
          </button>
        )}
        {onOpenExperiments && (
          <button className="ui-button" onClick={onOpenExperiments}>
            <BookOpen size={15} />
            Đổi bài mẫu
          </button>
        )}
      </footer>

    </section>
  );
}
