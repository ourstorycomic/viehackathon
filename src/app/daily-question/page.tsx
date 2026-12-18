import type { Metadata } from "next";
import DailyQuestionScreen from "@/components/daily-question/DailyQuestionScreen";
import "./daily-question.css";

export const metadata: Metadata = {
  title: "Daily Question — 5 câu hỏi Hóa mỗi ngày",
  description: "5 câu trắc nghiệm phương trình Hóa cơ bản mỗi ngày. Chọn sản phẩm, hệ số cân bằng và duy trì chuỗi học tập.",
};

export default function DailyQuestionPage() {
  return <DailyQuestionScreen />;
}
