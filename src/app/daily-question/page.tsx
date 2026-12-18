import type { Metadata } from "next";
import DailyQuestionScreen from "@/components/daily-question/DailyQuestionScreen";
import "./daily-question.css";

export const metadata: Metadata = {
  title: "Daily Question — 5 câu hỏi Hóa mỗi ngày",
  description: "5 câu hỏi Hóa mỗi ngày. Hoàn thành thử thách và duy trì chuỗi học tập của bạn.",
};

export default function DailyQuestionPage() {
  return <DailyQuestionScreen />;
}
