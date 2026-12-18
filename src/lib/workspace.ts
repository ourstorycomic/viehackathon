import type { Experiment } from "./experiments";
import type { Submission } from "./storage";

export const SUBJECT_NAMES = {
  chemistry: "Hóa học",
  physics: "Vật lý",
  biology: "Sinh học",
};
export function experimentHref(
  experiment: Experiment,
  assignmentId?: string,
): string {
  const base = experiment.subject === "biology" ? "/biology" : "/lab";
  const params = new URLSearchParams({ experiment: experiment.id });
  if (assignmentId) params.set("assignment", assignmentId);
  return `${base}?${params.toString()}`;
}
export function submissionScore(submission: Submission): number {
  return submission.totalQuestions > 0
    ? Math.round((submission.correctCount / submission.totalQuestions) * 100) /
        10
    : 0;
}
export function formatDate(
  value?: string | number,
  includeTime = false,
): string {
  if (!value) return "Chưa đặt hạn";
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return "—";
  return date.toLocaleString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    ...(includeTime ? { hour: "2-digit", minute: "2-digit" } : {}),
  });
}
export function exportCSV(filename: string, rows: (string | number)[][]): void {
  const csv = rows
    .map((row) =>
      row
        .map((cell) => {
          let value = String(cell ?? "");
          if (/^[=+@\-\t\r]/.test(value)) value = `'${value}`;
          return `"${value.replace(/"/g, '""')}"`;
        })
        .join(","),
    )
    .join("\r\n");
  const url = URL.createObjectURL(
    new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }),
  );
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
