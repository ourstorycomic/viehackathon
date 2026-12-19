"use client";
import Link from "next/link";
import { ArrowUpRight, CalendarDays } from "lucide-react";
import { useDailyQuestions } from "../daily-question/useDailyQuestions";
import { getDaySummary, getStreakSummary } from "@/lib/dailyQuestions";

export default function DailyExamCard({ vi = false }: { vi?: boolean }) {
  const { today, progress } = useDailyQuestions("guest");
  const day = today ? getDaySummary(progress, today) : null;
  const streak = today ? getStreakSummary(progress, today) : null;
  return (
    <section
      className="daily-exam-card"
      aria-label={vi ? "Bài kiểm tra hằng ngày" : "Daily exam"}
    >
      <div className="daily-exam-heading">
        <CalendarDays size={20} />
        <div>
          <h2>{vi ? "Bài kiểm tra hôm nay" : "Today's daily exam"}</h2>
          <p>
            {vi
              ? "5 tình huống • Đề riêng mỗi ngày • Giữ chuỗi học tập"
              : "5 different reactions · A personal set each day · Keep your streak"}
          </p>
        </div>
      </div>
      <div className="daily-exam-stats">
        <span>
          <b>{streak?.current ?? "—"}</b>
          {vi ? "ngày liên tiếp" : "day streak"}
        </span>
        <span>
          <b>{day?.answered ?? 0}/5</b>
          {vi ? "đã trả lời" : "answered today"}
        </span>
      </div>
      <Link href="/daily-question" className="button button-dark">
        {day?.completed
          ? vi
            ? "Xem bài hôm nay"
            : "Review today's exam"
          : day?.answered
            ? vi
              ? "Làm tiếp"
              : "Continue exam"
            : vi
              ? "Làm bài hôm nay"
              : "Start daily exam"}
        <ArrowUpRight size={15} />
      </Link>
    </section>
  );
}
