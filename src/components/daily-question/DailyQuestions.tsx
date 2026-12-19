"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  DAILY_QUESTION_COUNT,
  getDailyQuestions,
  getDaySummary,
  getStreakSummary,
  shiftDate,
  type ChemistryQuestion,
} from "@/lib/dailyQuestions";
import { useDailyQuestions } from "./useDailyQuestions";

const dateLabel = (date: string) =>
  new Intl.DateTimeFormat("en-GB", {
    timeZone: "UTC",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(`${date}T12:00:00Z`));

export default function DailyQuestions({
  person,
  onClose,
}: {
  person: string;
  onClose?: () => void;
}) {
  const { today, progress, storageUnavailable, announcement, submitAnswer } =
    useDailyQuestions(person);
  useEffect(() => {
    if (!onClose) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  if (!today)
    return (
      <main className="daily-page" lang="en">
        <div className="daily-loading" role="status">
          Preparing today's questions…
        </div>
      </main>
    );

  const questions = getDailyQuestions(today, progress);
  const summary = getDaySummary(progress, today);
  const streak = getStreakSummary(progress, today);
  const completed = new Set(streak.completedDates);
  const recentDays = Array.from({ length: 7 }, (_, index) =>
    shiftDate(today, index - 6),
  );
  const available = questions.length === DAILY_QUESTION_COUNT;

  return (
    <main className="daily-page" lang="en">
      <div className="daily-container">
        <nav className="daily-nav" aria-label="Navigation">
          {onClose ? (
            <button type="button" className="daily-back" onClick={onClose}>
              Close
            </button>
          ) : (
            <Link href="/lab" className="daily-back">
              ← Chemistry lab
            </Link>
          )}
          <span className="daily-brand">Daily exam</span>
        </nav>

        <header className="daily-heading">
          <p className="daily-eyebrow">A LITTLE CHEMISTRY EVERY DAY</p>
          <h1>
            Today's exam. <span>Keep your streak.</span>
          </h1>
          <p>
            Five varied reactions. Reason from evidence, calculate amounts and
            balance equations. Your question set stays fixed while you work.
          </p>
          <div className="daily-date">
            <span aria-hidden="true">◷</span> {dateLabel(today)} · New questions
            at 00:00, Vietnam time (UTC+7)
          </div>
        </header>

        {storageUnavailable && (
          <p className="daily-storage-warning" role="alert">
            Your browser could not save progress. You can keep answering, but
            your answers and streak may be lost when this page closes or
            reloads.
          </p>
        )}
        <p className="daily-sr-only" role="status">
          {announcement}
        </p>

        <div className="daily-layout">
          <section
            className="daily-quiz"
            aria-label="Today's chemistry questions"
          >
            <div className="daily-progress-card">
              <div className="daily-section-heading">
                <div>
                  <p className="daily-eyebrow">TODAY'S CHALLENGE</p>
                  <h2>
                    {summary.completed
                      ? "You have completed today's quiz!"
                      : available
                        ? "One question at a time"
                        : "No quiz available today"}
                  </h2>
                </div>
                <span className="daily-count">
                  {summary.answered}
                  <span> / {DAILY_QUESTION_COUNT}</span>
                </span>
              </div>
              <progress
                className="daily-progress"
                value={summary.answered}
                max={DAILY_QUESTION_COUNT}
                aria-label="Questions completed"
              />
              <p>
                {summary.completed
                  ? `${summary.correct}/${DAILY_QUESTION_COUNT} correct · Today has been added to your streak.`
                  : available
                    ? "Answer all five questions to complete the day. Every answer includes an explanation."
                    : "An empty day does not count as a completed quiz."}
              </p>
            </div>

            {!available && (
              <section className="daily-empty" role="status">
                <h2>No recorded equations available</h2>
                <p>
                  There are not enough verified, recorded chemistry results for
                  five questions. Please check again later.
                </p>
                <Link href="/lab">Return to the chemistry lab →</Link>
              </section>
            )}

            {summary.completed && (
              <section
                className="daily-complete"
                role="status"
                aria-label="Today's results"
              >
                <span className="daily-complete-icon" aria-hidden="true">
                  ✓
                </span>
                <div>
                  <h2>Another day of chemistry!</h2>
                  <p>
                    You answered <strong>{summary.correct}/5 correctly</strong>{" "}
                    and your streak is{" "}
                    <strong>
                      {streak.current} {streak.current === 1 ? "day" : "days"}
                    </strong>
                    . Come back tomorrow for five more questions.
                  </p>
                  <a href="#daily-question-list">
                    Review the answers and explanations ↓
                  </a>
                </div>
              </section>
            )}

            <div
              id="daily-question-list"
              className="daily-question-list"
              key={today}
            >
              {questions.map((question, index) => (
                <QuestionCard
                  key={`${today}:${question.id}`}
                  question={question}
                  number={index + 1}
                  answer={progress.days[today]?.[question.id]}
                  onSubmit={(choice) =>
                    submitAnswer(today, question.id, choice)
                  }
                />
              ))}
            </div>
          </section>

          <aside className="daily-sidebar" aria-label="Study streak">
            <section
              className={`daily-streak-card ${summary.completed ? "is-complete" : ""}`}
            >
              <div className="daily-streak-top">
                <span className="daily-flame" aria-hidden="true">
                  🔥
                </span>
                <span>STUDY STREAK</span>
              </div>
              <div className="daily-streak-value">
                {streak.current}
                <span>
                  {streak.current === 1
                    ? "consecutive day"
                    : "consecutive days"}
                </span>
              </div>
              <p>
                {summary.completed
                  ? "Today is complete. Keep it going tomorrow!"
                  : streak.current > 0
                    ? "Complete all five questions today to continue your streak."
                    : "Start your streak with today's five questions."}
              </p>
              <div className="daily-streak-record">
                <span>Your best streak</span>
                <strong>
                  {streak.longest} {streak.longest === 1 ? "day" : "days"}
                </strong>
              </div>
            </section>

            <section className="daily-week-card">
              <h2>The last 7 days</h2>
              <ol className="daily-week">
                {recentDays.map((date) => {
                  const done = completed.has(date);
                  const day = new Date(`${date}T12:00:00Z`);
                  const weekday = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"][
                    day.getUTCDay()
                  ];
                  return (
                    <li
                      key={date}
                      className={`${done ? "is-done" : ""} ${date === today ? "is-today" : ""}`}
                      aria-current={date === today ? "date" : undefined}
                      aria-label={`${dateLabel(date)}: ${done ? "completed" : "not completed"}`}
                    >
                      <span>{weekday}</span>
                      <span className="daily-day-circle" aria-hidden="true">
                        {done ? "✓" : day.getUTCDate()}
                      </span>
                    </li>
                  );
                })}
              </ol>
              <p>
                <span className="daily-legend-dot" /> All five questions
                completed
              </p>
            </section>

            <section className="daily-how-card">
              <h2>A little every day</h2>
              <ul>
                <li>
                  A personal set of five different reaction setups each day.
                </li>
                <li>
                  Amounts, question types and option order vary; reloading keeps
                  your current set.
                </li>
                <li>
                  Answer all five to complete the day, regardless of score.
                </li>
                <li>Missing a day breaks the streak.</li>
              </ul>
              <p>
                {person === "guest"
                  ? "You are studying as a guest. Guest progress is saved separately in this browser."
                  : "Your account's progress is saved separately in this browser."}{" "}
                Use the same browser to continue your streak.
              </p>
            </section>
          </aside>
        </div>
        <footer className="daily-footer">
          Small steps today. A stronger foundation tomorrow.
        </footer>
      </div>
    </main>
  );
}

function QuestionCard({
  question,
  number,
  answer,
  onSubmit,
}: {
  question: ChemistryQuestion;
  number: number;
  answer: number | undefined;
  onSubmit: (choice: number) => void;
}) {
  const [selected, setSelected] = useState<number | null>(null);
  const feedbackRef = useRef<HTMLDivElement>(null);
  const answered = answer !== undefined;
  const correct = answer === question.correctAnswer;
  const feedbackId = `feedback-${question.id}`;

  return (
    <article
      className={`daily-question-card ${answered ? "is-answered" : ""}`}
      aria-labelledby={`title-${question.id}`}
    >
      <div className="daily-question-meta">
        <span className="daily-question-number">
          QUESTION {String(number).padStart(2, "0")}
        </span>
        <span className="daily-topic">{question.topic}</span>
        {answered && (
          <span className={`daily-answer-state ${correct ? "is-correct" : ""}`}>
            {correct ? "✓ Correct" : "Answered"}
          </span>
        )}
      </div>
      <h3 id={`title-${question.id}`}>{question.prompt}</h3>
      <p className="daily-equation-prompt">
        {question.kind === "products"
          ? `${question.reactants} → ?`
          : question.skeleton}
      </p>
      <p className="daily-condition">Conditions: {question.condition}</p>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (selected === null || answered) return;
          onSubmit(selected);
          // Move keyboard users directly to the explanation after submitting.
          window.requestAnimationFrame(() => feedbackRef.current?.focus());
        }}
      >
        <fieldset
          disabled={answered}
          className="daily-options"
          aria-describedby={answered ? feedbackId : undefined}
        >
          <legend className="daily-sr-only">
            Choose an answer for question {number}: {question.prompt}
          </legend>
          {question.options.map((option, index) => {
            const chosen = answered ? answer === index : selected === index;
            const right = answered && index === question.correctAnswer;
            const wrong = answered && chosen && !right;
            return (
              <label
                key={option.value}
                className={`daily-option ${chosen ? "is-selected" : ""} ${right ? "is-right" : ""} ${wrong ? "is-wrong" : ""}`}
              >
                <input
                  type="radio"
                  name={question.id}
                  value={index}
                  checked={chosen}
                  onChange={() => setSelected(index)}
                />
                <span className="daily-option-letter" aria-hidden="true">
                  {String.fromCharCode(65 + index)}
                </span>
                <span>{option.label}</span>
                <span className="daily-option-mark">
                  {right ? (
                    <>
                      <span aria-hidden="true">✓</span>
                      <span className="daily-sr-only"> Correct answer</span>
                    </>
                  ) : wrong ? (
                    <>
                      <span aria-hidden="true">✕</span>
                      <span className="daily-sr-only">
                        {" "}
                        Your choice is incorrect
                      </span>
                    </>
                  ) : null}
                </span>
              </label>
            );
          })}
        </fieldset>
        {!answered && (
          <div className="daily-question-actions">
            <span>Choose one answer</span>
            <button
              type="submit"
              className="daily-submit"
              disabled={selected === null}
            >
              Check answer <span aria-hidden="true">→</span>
            </button>
          </div>
        )}
      </form>
      {answered && (
        <div
          id={feedbackId}
          ref={feedbackRef}
          tabIndex={-1}
          className={`daily-feedback ${correct ? "is-correct" : ""}`}
        >
          <strong>
            {correct
              ? "Correct!"
              : `Correct answer: ${String.fromCharCode(65 + question.correctAnswer)}. ${question.options[question.correctAnswer].label}`}
          </strong>
          <p>{question.explanation}</p>
          <div
            className="daily-recorded-equation"
            dangerouslySetInnerHTML={{ __html: question.equationHtml }}
          />
        </div>
      )}
    </article>
  );
}
