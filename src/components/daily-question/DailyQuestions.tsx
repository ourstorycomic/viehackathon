"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import {
  DAILY_QUESTION_COUNT, getDailyQuestions, getDaySummary, getStreakSummary,
  shiftDate, type ChemistryQuestion,
} from "@/lib/dailyQuestions";
import { useDailyQuestions } from "./useDailyQuestions";

const dateLabel = (date: string) => new Intl.DateTimeFormat("vi-VN", {
  timeZone: "UTC", day: "numeric", month: "long", year: "numeric",
}).format(new Date(`${date}T12:00:00Z`));

export default function DailyQuestions({ person }: { person: string }) {
  const { today, progress, storageUnavailable, announcement, submitAnswer } = useDailyQuestions(person);

  if (!today) return (
    <main className="daily-page" lang="vi">
      <div className="daily-loading" role="status">Đang chuẩn bị câu hỏi hôm nay…</div>
    </main>
  );

  const questions = getDailyQuestions(today);
  const summary = getDaySummary(progress, today);
  const streak = getStreakSummary(progress, today);
  const completed = new Set(streak.completedDates);
  const recentDays = Array.from({ length: 7 }, (_, index) => shiftDate(today, index - 6));

  return (
    <main className="daily-page" lang="vi">
      <div className="daily-container">
        <nav className="daily-nav" aria-label="Điều hướng">
          <Link href="/lab" className="daily-back">← Phòng thí nghiệm</Link>
          <span className="daily-brand">Câu hỏi Hóa mỗi ngày</span>
        </nav>

        <header className="daily-heading">
          <p className="daily-eyebrow">MỖI NGÀY MỘT CHÚT HÓA HỌC</p>
          <h1>5 câu hỏi. <span>Một thói quen tốt.</span></h1>
          <p>Luyện phương trình Hóa cơ bản qua 5 câu trắc nghiệm. Mỗi câu chọn một đáp án A, B, C hoặc D.</p>
          <div className="daily-date"><span aria-hidden="true">◷</span> {dateLabel(today)} · Đổi câu hỏi lúc 00:00, giờ Việt Nam</div>
        </header>

        {storageUnavailable && <p className="daily-storage-warning" role="alert">
          Trình duyệt đang chặn lưu tiến độ. Bạn vẫn có thể làm bài, nhưng kết quả và chuỗi có thể mất khi đóng hoặc tải lại trang.
        </p>}
        <p className="daily-sr-only" role="status">{announcement}</p>

        <div className="daily-layout">
          <section className="daily-quiz" aria-label="Câu hỏi Hóa hôm nay">
            <div className="daily-progress-card">
              <div className="daily-section-heading">
                <div><p className="daily-eyebrow">THỬ THÁCH HÔM NAY</p><h2>{summary.completed ? "Bạn đã hoàn thành!" : "Từng câu một, tiến bộ mỗi ngày"}</h2></div>
                <span className="daily-count">{summary.answered}<span> / {DAILY_QUESTION_COUNT}</span></span>
              </div>
              <progress className="daily-progress" value={summary.answered} max={DAILY_QUESTION_COUNT} aria-label="Số câu đã hoàn thành" />
              <p>{summary.completed ? `Đúng ${summary.correct}/${DAILY_QUESTION_COUNT} câu · Hôm nay đã được ghi nhận vào chuỗi.` : "Trả lời đủ 5 câu để tích chuỗi. Mỗi câu đều có giải thích giúp bạn học thêm."}</p>
            </div>

            {summary.completed && <section className="daily-complete" role="status" aria-label="Kết quả hôm nay">
              <span className="daily-complete-icon" aria-hidden="true">✓</span>
              <div><h2>Thêm một ngày học Hóa!</h2><p>Bạn trả lời đúng <strong>{summary.correct}/5 câu</strong> và đang có chuỗi <strong>{streak.current} ngày</strong>. Hẹn bạn ngày mai với 5 câu hỏi mới.</p><a href="#daily-question-list">Xem lại đáp án và giải thích ↓</a></div>
            </section>}

            <div id="daily-question-list" className="daily-question-list" key={today}>
              {questions.map((question, index) => <QuestionCard
                key={`${today}:${question.id}`}
                question={question}
                number={index + 1}
                answer={progress.days[today]?.[question.id]}
                onSubmit={(choice) => submitAnswer(today, question.id, choice)}
              />)}
            </div>
          </section>

          <aside className="daily-sidebar" aria-label="Chuỗi học tập">
            <section className={`daily-streak-card ${summary.completed ? "is-complete" : ""}`}>
              <div className="daily-streak-top"><span className="daily-flame" aria-hidden="true">🔥</span><span>CHUỖI HỌC TẬP</span></div>
              <div className="daily-streak-value">{streak.current}<span>ngày liên tiếp</span></div>
              <p>{summary.completed ? "Hôm nay đã hoàn thành. Giữ nhịp này vào ngày mai nhé!" : streak.current > 0 ? "Hoàn thành 5 câu hôm nay để nối dài chuỗi của bạn." : "Bắt đầu chuỗi của bạn bằng 5 câu hỏi hôm nay."}</p>
              <div className="daily-streak-record"><span>Kỷ lục của bạn</span><strong>{streak.longest} ngày</strong></div>
            </section>

            <section className="daily-week-card">
              <h2>7 ngày gần đây</h2>
              <ol className="daily-week">
                {recentDays.map((date) => {
                  const done = completed.has(date);
                  const day = new Date(`${date}T12:00:00Z`);
                  const weekday = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"][day.getUTCDay()];
                  return <li key={date} className={`${done ? "is-done" : ""} ${date === today ? "is-today" : ""}`} aria-current={date === today ? "date" : undefined} aria-label={`${dateLabel(date)}: ${done ? "đã hoàn thành" : "chưa hoàn thành"}`}>
                    <span>{weekday}</span><span className="daily-day-circle" aria-hidden="true">{done ? "✓" : day.getUTCDate()}</span>
                  </li>;
                })}
              </ol>
              <p><span className="daily-legend-dot" /> Đã hoàn thành 5 câu</p>
            </section>

            <section className="daily-how-card">
              <h2>Một chút mỗi ngày</h2>
              <ul><li>5 câu trắc nghiệm phương trình đơn giản mỗi ngày.</li><li>Chọn sản phẩm hoặc hệ số cân bằng từ 4 đáp án A–D.</li><li>Trả lời đủ 5 câu để tính một ngày, không cần đúng tất cả.</li><li>Bỏ lỡ một ngày sẽ ngắt chuỗi.</li></ul>
              <p>{person === "guest" ? "Bạn đang học với tư cách khách. Tiến độ khách được lưu riêng trên trình duyệt này." : "Tiến độ được lưu riêng cho tài khoản của bạn trên trình duyệt này."} Hãy quay lại bằng cùng trình duyệt để tiếp tục chuỗi.</p>
            </section>
          </aside>
        </div>
        <footer className="daily-footer">Kiến thức nhỏ hôm nay. Nền tảng vững ngày mai.</footer>
      </div>
    </main>
  );
}

function QuestionCard({ question, number, answer, onSubmit }: {
  question: ChemistryQuestion; number: number; answer: number | undefined; onSubmit: (choice: number) => void;
}) {
  const [selected, setSelected] = useState<number | null>(null);
  const feedbackRef = useRef<HTMLDivElement>(null);
  const answered = answer !== undefined;
  const correct = answer === question.correctAnswer;
  const feedbackId = `feedback-${question.id}`;

  return (
    <article className={`daily-question-card ${answered ? "is-answered" : ""}`} aria-labelledby={`title-${question.id}`}>
      <div className="daily-question-meta"><span className="daily-question-number">CÂU {String(number).padStart(2, "0")}</span><span className="daily-topic">{question.topic}</span>{answered && <span className={`daily-answer-state ${correct ? "is-correct" : ""}`}>{correct ? "✓ Chính xác" : "Đã trả lời"}</span>}</div>
      <h3 id={`title-${question.id}`}>{question.prompt}</h3>
      <form onSubmit={(event) => {
        event.preventDefault();
        if (selected === null || answered) return;
        onSubmit(selected);
        // Move keyboard users directly to the explanation after submitting.
        window.requestAnimationFrame(() => feedbackRef.current?.focus());
      }}>
        <fieldset disabled={answered} className="daily-options" aria-describedby={answered ? feedbackId : undefined}>
          <legend className="daily-sr-only">Chọn đáp án cho câu {number}: {question.prompt}</legend>
          {question.options.map((option, index) => {
            const chosen = answered ? answer === index : selected === index;
            const right = answered && index === question.correctAnswer;
            const wrong = answered && chosen && !right;
            return <label key={index} className={`daily-option ${chosen ? "is-selected" : ""} ${right ? "is-right" : ""} ${wrong ? "is-wrong" : ""}`}>
              <input type="radio" name={question.id} value={index} checked={chosen} onChange={() => setSelected(index)} />
              <span className="daily-option-letter" aria-hidden="true">{String.fromCharCode(65 + index)}</span>
              <span>{option}</span><span className="daily-option-mark">{right ? <><span aria-hidden="true">✓</span><span className="daily-sr-only"> Đáp án đúng</span></> : wrong ? <><span aria-hidden="true">✕</span><span className="daily-sr-only"> Bạn đã chọn, chưa chính xác</span></> : null}</span>
            </label>;
          })}
        </fieldset>
        {!answered && <div className="daily-question-actions"><span>Chọn một đáp án</span><button type="submit" className="daily-submit" disabled={selected === null}>Kiểm tra đáp án <span aria-hidden="true">→</span></button></div>}
      </form>
      {answered && <div id={feedbackId} ref={feedbackRef} tabIndex={-1} className={`daily-feedback ${correct ? "is-correct" : ""}`}>
        <strong>{correct ? "Chính xác!" : `Đáp án đúng: ${String.fromCharCode(65 + question.correctAnswer)}. ${question.options[question.correctAnswer]}`}</strong><p>{question.explanation}</p>
      </div>}
    </article>
  );
}
