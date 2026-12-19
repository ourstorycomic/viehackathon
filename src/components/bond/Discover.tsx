"use client";
import { useState } from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Search, Check } from "lucide-react";
import {
  missions,
  learningSummary,
  topicLabels,
  type Topic,
} from "@/lib/learning";
import { useLearning } from "./LearningProvider";
import DailyExamCard from "./DailyExamCard";

export default function Discover() {
  const { locale, attempts, ready } = useLearning();
  const vi = locale === "vi";
  const [filter, setFilter] = useState<Topic | "all">("all");
  const [search, setSearch] = useState("");
  const summary = learningSummary(attempts);
  const next = summary.next;
  const filtered = missions.filter(
    (m) =>
      (filter === "all" || m.topic === filter) &&
      `${m.title.en} ${m.title.vi} ${m.subtitle.en} ${topicLabels[m.topic][locale]}`
        .toLocaleLowerCase()
        .includes(search.toLocaleLowerCase()),
  );
  return (
    <>
      <div className="page-intro">
        <div>
          <h1>{vi ? "Bài học của bạn" : "Your lessons"}</h1>
          <p>
            {vi
              ? "Chọn một phản ứng để tìm hiểu. Ghi chép và kết quả được lưu trong sổ tay."
              : "Choose a reaction to study. Your notes and answers are saved in the notebook."}
          </p>
        </div>
        <span className="course-count">
          {missions.length} {vi ? "bài học" : "lessons"}
          <small>{vi ? "3 chủ đề" : "3 topics"}</small>
        </span>
      </div>
      <DailyExamCard vi={vi} />
      <section className="featured-mission" aria-labelledby="next-title">
        <div className="featured-copy">
          <span className="section-label">
            {attempts.length
              ? vi
                ? "Bài nên học tiếp"
                : "Suggested next lesson"
              : vi
                ? "Bắt đầu tại đây"
                : "Start here"}
          </span>
          <h2 id="next-title">{next.title[locale]}</h2>
          <p>
            {summary.focus
              ? vi
                ? `Bạn nên xem lại chủ đề ${topicLabels[summary.focus.topic].vi.toLowerCase()} sau câu vận dụng gần nhất.`
                : `Your latest follow-up answer suggests more practice with ${topicLabels[summary.focus.topic].en.toLowerCase()}.`
              : next.subtitle[locale]}
          </p>
          <Link href={`/learn/${next.id}`} className="button button-dark">
            {vi ? "Mở bài học" : "Open lesson"}
            <ArrowRight size={16} />
          </Link>
        </div>
        <div className="featured-reference">
          <span>{vi ? "Chất tham gia" : "Reactants"}</span>
          <p>
            {next.formulas[0]}
            <span>+</span>
            {next.formulas[1]}
          </p>
          <span>
            {topicLabels[next.topic][locale]} / {next.minutes}{" "}
            {vi ? "phút" : "minutes"}
          </span>
        </div>
      </section>
      <div
        className="learning-stats"
        aria-label={vi ? "Tiến độ học tập" : "Your progress"}
      >
        <div>
          <b>
            {ready ? summary.completed : "—"}
            <small> / 6</small>
          </b>
          <span>{vi ? "Bài đã hoàn thành" : "Lessons completed"}</span>
        </div>
        <div>
          <b>{ready ? summary.applied : "—"}</b>
          <span>
            {vi
              ? "Câu vận dụng gần nhất đúng"
              : "Latest follow-up answers correct"}
          </span>
        </div>
        <div>
          <b>
            {summary.calibration === null ? "—" : `${summary.calibration}%`}
          </b>
          <span>
            {vi ? "Độ khớp giữa tự tin và đáp án" : "Confidence check"}
          </span>
        </div>
        <Link href="/learn/notebook">
          {vi ? "Mở sổ tay" : "View notebook"}
          <ArrowUpRight size={15} />
        </Link>
      </div>
      <div className="mission-section-head">
        <h2>{vi ? "Nội dung học" : "Course contents"}</h2>
        <label className="mission-search">
          <Search size={15} />
          <input
            aria-label={vi ? "Tìm nhiệm vụ" : "Search missions"}
            placeholder={vi ? "Tìm bài học" : "Search lessons"}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </label>
      </div>
      <div
        className="topic-filters"
        role="group"
        aria-label={vi ? "Lọc chủ đề" : "Filter by topic"}
      >
        {(["all", "precipitation", "reactivity", "gases"] as const).map(
          (topic) => (
            <button
              key={topic}
              aria-pressed={filter === topic}
              onClick={() => setFilter(topic)}
            >
              {topic === "all"
                ? vi
                  ? "Tất cả"
                  : "All lessons"
                : topicLabels[topic][locale]}
            </button>
          ),
        )}
      </div>
      <div className="mission-grid">
        {filtered.map((mission) => {
          const done = summary.latest.get(mission.id);
          return (
            <Link
              href={`/learn/${mission.id}`}
              className="mission-card"
              key={mission.id}
            >
              <span className="mission-row-number">{mission.number}</span>
              <div className="mission-row-content">
                <span className="lesson-topic">
                  {topicLabels[mission.topic][locale]}
                </span>
                <h3>{mission.title[locale]}</h3>
                <p>{mission.subtitle[locale]}</p>
              </div>
              <span className="mission-row-formula">
                {mission.formulas.join(" + ")}
              </span>
              <span className="mission-row-status">
                {done ? (
                  <>
                    <Check size={13} />
                    {vi ? "Đã học" : "Completed"}
                  </>
                ) : (
                  `${mission.minutes} ${vi ? "phút" : "min"}`
                )}
              </span>
              <ArrowUpRight size={17} />
            </Link>
          );
        })}
      </div>
      {!filtered.length && (
        <div className="empty-state">
          <h3>{vi ? "Không có bài học phù hợp" : "No matching lessons"}</h3>
          <p>
            {vi
              ? "Thử từ khóa khác hoặc bỏ bộ lọc."
              : "Try a different search or clear the topic filter."}
          </p>
          <button
            className="button button-light"
            onClick={() => {
              setSearch("");
              setFilter("all");
            }}
          >
            {vi ? "Xem tất cả" : "Show all lessons"}
          </button>
        </div>
      )}
      <div className="open-lab-banner">
        <div>
          <h3>{vi ? "Phòng thí nghiệm tự do" : "Open laboratory"}</h3>
          <p>
            {vi
              ? "Chọn các chất từ danh mục và xem phản ứng được ghi nhận."
              : "Choose chemicals from the catalog and inspect the recorded reaction."}
          </p>
        </div>
        <Link href="/lab" className="text-link">
          {vi ? "Mở phòng lab" : "Open laboratory"}
          <ArrowUpRight size={16} />
        </Link>
      </div>
    </>
  );
}
