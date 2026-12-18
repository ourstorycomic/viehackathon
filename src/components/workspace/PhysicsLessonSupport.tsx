"use client";
import React, { createContext, useContext, useState } from "react";
import type { Physics2DLesson } from "@/lib/physics2dCatalog";
import PhysicsQuickStart from "./PhysicsQuickStart";
import Modal from "./Modal";
import { BookOpen } from "lucide-react";

export const PhysicsLessonContext = createContext<Physics2DLesson | null>(null);
export function PhysicsHelpButton() {
  const lesson = useContext(PhysicsLessonContext);
  const [open, setOpen] = useState(false);
  if (!lesson) return null;
  return (
    <>
      <button className="ui-button" onClick={() => setOpen(true)}>
        <BookOpen size={15} />
        <span className="physics-action-label">Cách dùng</span>
      </button>
      {open && (
        <Modal
          wide
          title={`Cách thực hành · ${lesson.title}`}
          description="Làm quen với thao tác, sau đó thực hiện các câu khảo sát của bài."
          onClose={() => setOpen(false)}
        >
          <div className="physics-help-content">
            <PhysicsQuickStart lesson={lesson} />
            <h3>Khảo sát trong bài này</h3>
            <ol>
              {lesson.steps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
            <p>
              Các lần đo được giữ trong phiên trình duyệt hiện tại. Chọn Xuất
              CSV trong Sổ thực hành để lưu về máy.
            </p>
          </div>
        </Modal>
      )}
    </>
  );
}
function Investigation({ lesson }: { lesson: Physics2DLesson }) {
  const [done, setDone] = useState<number[]>([]),
    [answer, setAnswer] = useState<number | null>(null),
    [checked, setChecked] = useState(false);
  return (
    <div className="physics-investigation">
      <details open className="physics-visual-guide">
        <summary>Cách dùng bàn thực hành</summary>
        <PhysicsQuickStart lesson={lesson} />
      </details>
      <details open>
        <summary>
          Quy trình khảo sát{" "}
          <small>
            {done.length}/{lesson.steps.length}
          </small>
        </summary>
        <ol>
          {lesson.steps.map((step, i) => (
            <li key={step}>
              <label>
                <input
                  type="checkbox"
                  checked={done.includes(i)}
                  onChange={() =>
                    setDone((previous) =>
                      previous.includes(i)
                        ? previous.filter((n) => n !== i)
                        : [...previous, i],
                    )
                  }
                />
                <span>{step}</span>
              </label>
            </li>
          ))}
        </ol>
      </details>
      <details>
        <summary>Tự kiểm tra kiến thức</summary>
        <fieldset>
          <legend>{lesson.check.question}</legend>
          {lesson.check.options.map((option, i) => (
            <label className="physics-check-option" key={option}>
              <input
                type="radio"
                name={`self-check-${lesson.id}`}
                value={i}
                checked={answer === i}
                onChange={() => {
                  setAnswer(i);
                  setChecked(false);
                }}
              />
              <span>{option}</span>
            </label>
          ))}
        </fieldset>
        <button
          className="ui-button"
          disabled={answer === null}
          onClick={() => setChecked(true)}
        >
          Kiểm tra câu trả lời
        </button>
        {checked && (
          <p
            role="status"
            className={
              answer === lesson.check.correct ? "check-correct" : "check-review"
            }
          >
            <strong>
              {answer === lesson.check.correct ? "Đúng. " : "Xem lại. "}
            </strong>
            {lesson.check.explanation}
          </p>
        )}
      </details>
      <a href={lesson.source} target="_blank" rel="noopener noreferrer">
        Đọc cơ sở lý thuyết · OpenStax ↗
      </a>
    </div>
  );
}
export default function PhysicsLessonSupport() {
  const lesson = useContext(PhysicsLessonContext);
  return lesson ? <Investigation key={lesson.id} lesson={lesson} /> : null;
}
