"use client";

import React from "react";
import Beaker from "../Beaker";
import { BookOpen, FlaskConical } from "lucide-react";

export default function ChemistryBenchWelcome({
  onOpen,
  onExamples,
}: {
  onOpen: () => void;
  onExamples: () => void;
}) {
  return (
    <div className="chemistry-bench-welcome">
      <div
        className="chemistry-empty-apparatus"
        aria-label="Ống nghiệm trống sẵn sàng nhận hóa chất"
      >
        <Beaker
          chemical={null}
          reaction={null}
          isReacting={false}
          slotNumber={1}
          onClear={() => {}}
        />
        <span>Dụng cụ đã sẵn sàng</span>
      </div>
      <div className="chemistry-start-guide">
        <p className="chemistry-guide-eyebrow">BÀN THỰC HÀNH · HÓA HỌC</p>
        <h3>Chọn chất. Quan sát sự thay đổi.</h3>
        <p>
          Ống nghiệm nhận các chất em chọn từ kho. Bắt đầu với thí nghiệm mẫu
          nếu em chưa biết chọn cặp chất nào.
        </p>
        <ol className="chemistry-visual-steps">
          <li>
            <svg viewBox="0 0 64 64" aria-hidden="true">
              <path
                d="M25 12V23L17 32V54H47V32L39 23V12"
                fill="#ecf3ee"
                stroke="#6e8977"
                strokeWidth="1.5"
              />
              <path d="M23 7H41V14H23Z" fill="#72947d" />
              <path d="M18 39H46V53H18Z" fill="#91b9c7" />
              <rect x="23" y="34" width="18" height="12" rx="1" fill="white" />
              <path
                d="M43 41L47 58L51 52L57 53Z"
                fill="#496a56"
                stroke="white"
              />
            </svg>
            <b>01 · Chọn chất</b>
            <span>Nhấp vào lọ trong kho.</span>
          </li>
          <li>
            <svg viewBox="0 0 64 64" aria-hidden="true">
              <path
                d="M8 15L20 9L33 31L21 37Z"
                fill="#eaf2ef"
                stroke="#6e8977"
                strokeWidth="1.5"
              />
              <path d="M18 29L27 24L32 31L22 36Z" fill="#91b9c7" />
              <path
                d="M34 37V51Q34 59 41 59Q48 59 48 51V28H34"
                fill="#edf5ef"
                stroke="#6e8977"
                strokeWidth="1.5"
              />
              <path d="M35 46H47V51Q47 57 41 57Q35 57 35 51Z" fill="#91b9c7" />
              <path
                d="M30 32Q37 32 40 43"
                fill="none"
                stroke="#91b9c7"
                strokeWidth="2"
              />
              <circle cx="42" cy="33" r="2" fill="#91b9c7" />
            </svg>
            <b>02 · Thêm chất thứ hai</b>
            <span>Chọn lọ tiếp theo để hòa trộn.</span>
          </li>
          <li>
            <svg viewBox="0 0 64 64" aria-hidden="true">
              <path
                d="M19 12V48Q19 59 32 59Q45 59 45 48V12"
                fill="#edf5ef"
                stroke="#6e8977"
                strokeWidth="1.5"
              />
              <path d="M20 42H44V48Q44 58 32 58Q20 58 20 48Z" fill="#9bb9c5" />
              <path
                d="M22 52L27 49L32 53L38 50L42 54"
                fill="none"
                stroke="#4e8299"
                strokeWidth="3"
              />
              <circle cx="27" cy="34" r="2" fill="none" stroke="#739cb0" />
              <circle cx="36" cy="27" r="3" fill="none" stroke="#739cb0" />
              <path
                d="M49 17L53 21L59 12"
                fill="none"
                stroke="#5d8c67"
                strokeWidth="2"
              />
            </svg>
            <b>03 · Bấm Phản ứng</b>
            <span>Đọc hiện tượng và phương trình.</span>
          </li>
        </ol>
        <div className="chemistry-start-actions">
          <button className="ui-button ui-button-primary" onClick={onExamples}>
            <BookOpen size={16} />
            Chọn thí nghiệm mẫu
          </button>
          <button className="ui-button" onClick={onOpen}>
            <FlaskConical size={16} />
            Mở kho hóa chất
          </button>
        </div>
        <small>
          Hình hướng dẫn minh họa thao tác; hiện tượng phụ thuộc cặp chất và
          điều kiện thí nghiệm.
        </small>
      </div>
    </div>
  );
}
