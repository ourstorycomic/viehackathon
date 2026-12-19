import type { Metadata } from "next";
import DailyQuestionScreen from "@/components/daily-question/DailyQuestionScreen";
import WorkspaceHeader from "@/components/bond/WorkspaceHeader";
import "./daily-question.css";

export const metadata: Metadata = {
  title: "Daily Question — Five Chemistry Questions a Day",
  description:
    "Practise products and balancing coefficients using recorded equations from the chemistry API. Complete five questions to continue your daily streak.",
};

export default function DailyQuestionPage() {
  return (
    <div className="standalone-quiz">
      <WorkspaceHeader section="Daily questions" />
      <main className="daily-popup standalone-quiz-content">
        <div className="daily-popup-panel">
          <DailyQuestionScreen />
        </div>
      </main>
    </div>
  );
}
