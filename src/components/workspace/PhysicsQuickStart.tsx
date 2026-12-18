"use client";

import React from "react";
import PhysicsLessonIllustration from "./PhysicsLessonIllustration";
import {
  PHYSICS_2D_DYNAMIC,
  type Physics2DLesson,
} from "@/lib/physics2dCatalog";

export default function PhysicsQuickStart({
  lesson,
}: {
  lesson: Physics2DLesson;
}) {
  const variable = lesson.variables[0];
  const moving = lesson.id === "pendulum" || PHYSICS_2D_DYNAMIC.has(lesson.id);
  return (
    <div className="physics-quick-start" aria-label="Hướng dẫn bằng hình">
      <figure>
        <svg viewBox="0 0 240 110" aria-hidden="true">
          <rect
            x="15"
            y="9"
            width="210"
            height="91"
            rx="5"
            fill="#fff"
            stroke="#d0ddd0"
          />
          <text x="28" y="33" fill="#496451" fontSize="11">
            {variable.label}
          </text>
          <rect
            x="130"
            y="19"
            width="78"
            height="25"
            rx="3"
            fill="#f1f6ef"
            stroke="#cad8c9"
          />
          <text x="169" y="36" textAnchor="middle" fill="#335d46" fontSize="12">
            {variable.value} {variable.unit}
          </text>
          <path
            d="M30 70H207"
            stroke="#dce5d8"
            strokeWidth="5"
            strokeLinecap="round"
          />
          <path
            d="M30 70H109"
            stroke="#4e825e"
            strokeWidth="5"
            strokeLinecap="round"
          />
          <circle
            cx="109"
            cy="70"
            r="8"
            fill="#fff"
            stroke="#447655"
            strokeWidth="2"
          />
          <path
            d="M113 79L117 98L122 92L129 93Z"
            fill="#3a5b48"
            stroke="#fff"
          />
          <path
            d="M131 75H153M148 70L153 75L148 80"
            fill="none"
            stroke="#8aab8d"
            strokeWidth="1.5"
          />
        </svg>
        <figcaption>
          <b>01 · Đặt thông số</b>
          <span>Kéo thanh trượt hoặc nhập số vào ô.</span>
        </figcaption>
      </figure>
      <figure>
        <div className="physics-quick-model">
          <PhysicsLessonIllustration id={lesson.id} />
        </div>
        <figcaption>
          <b>02 · Quan sát mô hình</b>
          <span>
            {moving
              ? "Bấm Chạy; dùng Tạm dừng để đọc kết quả."
              : "Đổi thông số và quan sát mô hình cập nhật."}
          </span>
        </figcaption>
      </figure>
      <figure>
        <svg viewBox="0 0 240 110" aria-hidden="true">
          <rect
            x="15"
            y="8"
            width="210"
            height="92"
            rx="5"
            fill="#fff"
            stroke="#d0ddd0"
          />
          <rect x="26" y="18" width="188" height="24" rx="3" fill="#edf4e9" />
          <text x="120" y="34" textAnchor="middle" fill="#436c4d" fontSize="12">
            ＋ Ghi số liệu
          </text>
          <path
            d="M28 53H212M28 69H212M28 85H212M70 49V90M139 49V90"
            stroke="#dbe5d8"
          />
          <text x="40" y="65" fill="#7a8d79" fontSize="10">
            01
          </text>
          <text x="40" y="81" fill="#7a8d79" fontSize="10">
            02
          </text>
          <path
            d="M172 35L177 54L182 47L189 48Z"
            fill="#3a5b48"
            stroke="#fff"
          />
        </svg>
        <figcaption>
          <b>03 · Lưu lần đo</b>
          <span>Bấm Ghi số liệu. Mở Sổ thực hành để so sánh và xuất CSV.</span>
        </figcaption>
      </figure>
    </div>
  );
}
