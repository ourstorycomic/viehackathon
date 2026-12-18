"use client";

import DailyQuestions from "./DailyQuestions";

// This branch has no authentication layer; the shared quiz uses guest history.
export default function DailyQuestionScreen() {
  return <DailyQuestions key="guest" person="guest" />;
}
