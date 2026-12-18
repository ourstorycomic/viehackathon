import type { Metadata } from "next";
import DailyQuestionScreen from "@/components/daily-question/DailyQuestionScreen";
import "./daily-question.css";

export const metadata: Metadata = {
  title: "Daily Question — Five Chemistry Questions a Day",
  description: "Practise products and balancing coefficients using recorded equations from the chemistry API. Complete five questions to continue your daily streak.",
};

export default function DailyQuestionPage() {
  return (
    <div className="daily-popup">
      <div className="daily-popup-panel">
        <DailyQuestionScreen />
      </div>
    </div>
  );
}
