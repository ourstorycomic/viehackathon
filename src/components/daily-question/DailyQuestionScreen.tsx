"use client";

import { useEffect, useState } from "react";
import UnifiedNavbar from "@/components/UnifiedNavbar";
import { WorkspaceGuide } from "@/components/workspace/GuideProvider";
import type { WorkspaceGuideDefinition } from "@/lib/guideCatalog";
import { getCurrentUser, onDataChange } from "@/lib/storage";
import DailyQuestions from "./DailyQuestions";

const dailyGuide: WorkspaceGuideDefinition = {
  id: "daily-question",
  auto: false,
  steps: [
    { target: ".daily-progress-card", title: "5 câu hỏi mỗi ngày", description: "Chọn một đáp án cho mỗi câu, rồi kiểm tra để xem giải thích. Hoàn thành đủ 5 câu sẽ ghi nhận ngày học hôm nay." },
    { target: ".daily-streak-card", title: "Nối dài chuỗi học tập", description: "Hoàn thành mỗi ngày để giữ chuỗi. Câu hỏi đổi lúc 00:00 giờ Việt Nam; bỏ lỡ một ngày sẽ ngắt chuỗi." },
  ],
};

export default function DailyQuestionScreen() {
  const [person, setPerson] = useState<string | null>(null);

  useEffect(() => {
    const updatePerson = () => setPerson(getCurrentUser()?.id || "guest");
    updatePerson();
    return onDataChange(updatePerson);
  }, []);

  return (
    <div className="workspace daily-workspace">
      <WorkspaceGuide guide={dailyGuide} />
      <UnifiedNavbar currentSubject="daily-question" />
      {person === null ? (
        <main className="daily-page"><p className="daily-loading" role="status">Đang chuẩn bị câu hỏi hôm nay…</p></main>
      ) : (
        <DailyQuestions key={person} person={person} />
      )}
    </div>
  );
}
