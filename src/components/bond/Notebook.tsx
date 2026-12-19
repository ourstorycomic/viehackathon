"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Download,
  RefreshCw,
  Trash2,
  Cloud,
  HardDrive,
  CheckCircle2,
  Lightbulb,
  Printer,
  Loader2,
  X,
  ShieldCheck,
} from "lucide-react";
import {
  getMission,
  learningSummary,
  missions,
  topicLabels,
  type Topic,
} from "@/lib/learning";
import { useLearning } from "./LearningProvider";

export default function Notebook() {
  const { locale, attempts, ready, storage, pending, sync, erase, message } =
    useLearning();
  const vi = locale === "vi";
  const summary = learningSummary(attempts);
  const [syncing, setSyncing] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const deleteDialog = useRef<HTMLDialogElement>(null);
  const topics = Object.keys(topicLabels) as Topic[];
  const highConfidence = [...summary.latest.values()].filter(
    (a) => !a.predictionCorrect && a.confidence >= 75,
  );
  const due = [...summary.latest.values()].filter(
    (a) => Date.now() - Date.parse(a.createdAt) >= 86400000,
  );
  async function retry() {
    setSyncing(true);
    await sync();
    setSyncing(false);
  }
  async function remove() {
    setDeleting(true);
    if (await erase()) {
      setConfirm(false);
      deleteDialog.current?.close();
    }
    setDeleting(false);
  }
  function exportNotebook() {
    const data = {
      application: "VieHackathon",
      schemaVersion: 1,
      exportedAt: new Date().toISOString(),
      note: "Objective results are calculated from authored checks. Confidence alignment is descriptive, not a validated educational assessment. AI responses are not stored in this export.",
      attempts: attempts.map((a) => ({
        ...a,
        missionTitle: getMission(a.missionId)?.title[locale],
        equationSource: "Recorded reaction dataset",
      })),
    };
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = `viehackathon-notebook-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return (
    <>
      <div className="page-intro notebook-intro">
        <div>
          <span className="eyebrow">
            {vi ? "Ghi chép học tập" : "Lesson records"}
          </span>
          <h1>
            {vi ? "Sổ tay " : "Your "}
            <span className="serif-word">{vi ? "của bạn" : "notebook"}</span>
          </h1>
          <p>
            {vi
              ? "Dự đoán, giải thích và câu trả lời của các bài đã hoàn thành."
              : "Predictions, explanations, and answers from your completed lessons."}
          </p>
        </div>
        <div className="notebook-tools">
          <button
            className="button button-light"
            onClick={() => window.print()}
            disabled={!attempts.length}
          >
            <Printer size={15} />
            {vi ? "In" : "Print"}
          </button>
          <button
            className="button button-dark"
            onClick={exportNotebook}
            disabled={!attempts.length}
          >
            <Download size={15} />
            {vi ? "Xuất sổ tay" : "Export notebook"}
          </button>
        </div>
      </div>
      <div className="notebook-storage">
        <span>
          {storage === "cloud" ? <Cloud size={17} /> : <HardDrive size={17} />}
          <span>
            <b>
              {storage === "cloud"
                ? vi
                  ? "Đã kết nối PostgreSQL"
                  : "PostgreSQL connected"
                : storage === "memory"
                  ? vi
                    ? "Sổ tay tạm trong phiên này"
                    : "Temporary session notebook"
                  : vi
                    ? "Sổ tay trên thiết bị"
                    : "Your device notebook"}
            </b>
            <small>
              {storage === "cloud"
                ? vi
                  ? `Dữ liệu thuộc phiên khách trên trình duyệt này. ${pending} mục chờ đồng bộ.`
                  : `Entries belong to this browser’s guest session. ${pending} pending sync.`
                : storage === "memory"
                  ? vi
                    ? "Trình duyệt không cho lưu dữ liệu. Hãy xuất sổ tay trước khi rời trang."
                    : "Browser storage is unavailable. Export your notebook before leaving."
                  : vi
                    ? "Lưu trong trình duyệt này. Chưa có lưu trữ cloud được xác nhận."
                    : "Saved in this browser. Cloud storage has not been confirmed."}
            </small>
          </span>
        </span>
        <button className="icon-text-button" onClick={retry} disabled={syncing}>
          <RefreshCw size={14} className={syncing ? "spin" : ""} />
          {vi ? "Đồng bộ lại" : "Retry sync"}
        </button>
      </div>
      {message && (
        <div className="notebook-message" role="status">
          {message}
        </div>
      )}
      {!ready ? (
        <div className="notebook-loading" role="status">
          <Loader2 className="spin" size={24} />
          {vi ? "Đang mở sổ tay của bạn…" : "Opening your notebook…"}
        </div>
      ) : !attempts.length ? (
        <div className="notebook-empty">
          <span className="empty-notebook-art">
            <BookOpen size={48} strokeWidth={1} />
          </span>
          <span className="eyebrow">
            {vi ? "Chưa có bài đã lưu" : "No saved lessons"}
          </span>
          <h2>{vi ? "Sổ tay chưa có ghi chép" : "Your notebook is empty"}</h2>
          <p>
            {vi
              ? "Hoàn thành một nhiệm vụ để lưu dự đoán, mức tự tin, giải thích và câu vận dụng ở đây."
              : "Finish a mission to capture your prediction, confidence, explanation, and transfer check here."}
          </p>
          <Link href="/learn/blue-mystery" className="button button-dark">
            {vi ? "Bắt đầu một bài học" : "Start a lesson"}
            <ArrowUpRight size={16} />
          </Link>
        </div>
      ) : (
        <>
          <div className="notebook-overview">
            <section className="topic-evidence">
              <span className="eyebrow">
                {vi ? "Kết quả theo chủ đề" : "Results by topic"}
              </span>
              <h2>
                {summary.applied}
                <span>/ {summary.completed}</span>{" "}
                <small>
                  {vi
                    ? "câu vận dụng gần nhất đúng"
                    : "latest transfer checks correct"}
                </small>
              </h2>
              {topics.map((topic) => {
                const done = [...summary.latest.values()].filter(
                  (a) => getMission(a.missionId)?.topic === topic,
                );
                const correct = done.filter((a) => a.transferCorrect).length;
                return (
                  <div className="topic-progress" key={topic}>
                    <div>
                      <span>{topicLabels[topic][locale]}</span>
                      <span>
                        {correct}/{done.length} {vi ? "đúng" : "correct"}
                      </span>
                    </div>
                    <div
                      className="topic-track"
                      role="meter"
                      aria-label={topicLabels[topic][locale]}
                      aria-valuemin={0}
                      aria-valuemax={2}
                      aria-valuenow={correct}
                    >
                      <span style={{ width: `${(correct / 2) * 100}%` }} />
                    </div>
                  </div>
                );
              })}
              <p className="metric-note">
                {vi
                  ? "Mỗi chủ đề có 2 nhiệm vụ. Kết quả mới nhất được dùng; học lại không làm tăng số bài hoàn thành."
                  : "Two missions per topic. Only the latest result counts; retakes never inflate completed missions."}
              </p>
            </section>
            <section className="next-step-card">
              <span className="eyebrow">
                {vi ? "Bài nên học tiếp" : "Suggested next lesson"}
              </span>
              <h3>{summary.next.title[locale]}</h3>
              <p>
                {summary.focus
                  ? vi
                    ? `Câu vận dụng trong “${summary.focus.title.vi}” chưa đúng. Thử thêm một bối cảnh về ${topicLabels[summary.focus.topic].vi.toLowerCase()}.`
                    : `The transfer check in “${summary.focus.title.en}” needs another look. Explore another ${topicLabels[summary.focus.topic].en.toLowerCase()} context.`
                  : vi
                    ? "Tiếp tục với một câu hỏi mới. Gợi ý này dựa trên các nhiệm vụ bạn chưa của bạn"
                    : "Continue with this lesson, or choose another from the course."}
              </p>
              <Link
                href={`/learn/${summary.next.id}`}
                className="button button-dark"
              >
                {vi ? "Bài tiếp theo" : "Open lesson"}
                <ArrowRight size={15} />
              </Link>
            </section>
          </div>
          {highConfidence.length > 0 && (
            <section className="thinking-signal">
              <Lightbulb size={21} />
              <div>
                <h3>
                  {vi
                    ? "Một ý tưởng đáng kiểm tra lại"
                    : "Review your prediction"}
                </h3>
                <p>
                  {vi
                    ? `Bạn rất tự tin ở ${highConfidence.length} dự đoán chưa khớp với bằng chứng. Đây là dấu hiệu để kiểm tra, chưa phải chẩn đoán hiểu nhầm.`
                    : `You were highly confident in ${highConfidence.length} prediction${highConfidence.length > 1 ? "s" : ""} that didn’t match the evidence. This is a prompt to investigate, not a diagnosis of a misconception.`}
                </p>
                {highConfidence.map((a) => {
                  const mission = getMission(a.missionId)!;
                  return (
                    <Link href={`/learn/${mission.id}`} key={a.id}>
                      {mission.title[locale]}
                      <ArrowUpRight size={13} />
                    </Link>
                  );
                })}
              </div>
            </section>
          )}
          {due.length > 0 && (
            <div className="review-due">
              <RefreshCw size={17} />
              <span>
                {vi
                  ? `${due.length} bài đã học từ ít nhất một ngày trước. Thử lại mà không xem sổ tay để kiểm tra khả năng nhớ.`
                  : `${due.length} mission${due.length > 1 ? "s" : ""} explored at least a day ago. Try again without your notes to check what stuck.`}
              </span>
              <Link href={`/learn/${due[0].missionId}`} className="text-link">
                {vi ? "Ôn lại" : "Revisit"}
                <ArrowRight size={14} />
              </Link>
            </div>
          )}
          <div className="notebook-section-heading">
            <h2>{vi ? "Bài đã lưu" : "Saved lessons"}</h2>
            <span>
              {attempts.length} {vi ? "bản ghi" : "saved entries"}
            </span>
          </div>
          <div className="notebook-entries">
            {attempts.map((attempt) => {
              const mission = getMission(attempt.missionId);
              if (!mission) return null;
              return (
                <details className="notebook-entry" key={attempt.id}>
                  <summary>
                    <span
                      className={`entry-status ${attempt.transferCorrect ? "applied" : "revisit"}`}
                    >
                      {attempt.transferCorrect ? (
                        <CheckCircle2 size={19} />
                      ) : (
                        <Lightbulb size={19} />
                      )}
                    </span>
                    <div>
                      <span>
                        {topicLabels[mission.topic][locale]} ·{" "}
                        {new Date(attempt.createdAt).toLocaleDateString(
                          vi ? "vi-VN" : "en-US",
                          { month: "short", day: "numeric", year: "numeric" },
                        )}
                      </span>
                      <h3>{mission.title[locale]}</h3>
                    </div>
                    <span className="entry-outcome">
                      {attempt.transferCorrect
                        ? vi
                          ? "Vận dụng đúng"
                          : "Transfer correct"
                        : vi
                          ? "Cần thử thêm"
                          : "Try another context"}
                    </span>
                    <span className="expand-entry">+</span>
                  </summary>
                  <div className="entry-detail">
                    <div className="entry-answer-grid">
                      <div>
                        <span className="eyebrow">
                          {vi ? "DỰ ĐOÁN BAN ĐẦU" : "YOUR ORIGINAL PREDICTION"}
                        </span>
                        <p>{mission.options[attempt.prediction][locale]}</p>
                        <small>
                          {attempt.confidence}% {vi ? "tự tin" : "confident"} ·{" "}
                          {attempt.predictionCorrect
                            ? vi
                              ? "khớp bằng chứng"
                              : "matched evidence"
                            : vi
                              ? "chưa khớp"
                              : "didn’t match"}
                        </small>
                      </div>
                      <div>
                        <span className="eyebrow">
                          {vi ? "CÂU VẬN DỤNG" : "YOUR TRANSFER CHECK"}
                        </span>
                        <p>
                          {mission.transfer.options[attempt.transfer][locale]}
                        </p>
                        <small>
                          {attempt.transferConfidence}%{" "}
                          {vi ? "tự tin" : "confident"} ·{" "}
                          {attempt.transferCorrect
                            ? vi
                              ? "đúng"
                              : "correct"
                            : vi
                              ? "chưa đúng"
                              : "needs another look"}
                        </small>
                      </div>
                    </div>
                    <div className="entry-reflection">
                      <span className="eyebrow">
                        {vi ? "GIẢI THÍCH CỦA BẠN" : "IN YOUR OWN WORDS"}
                      </span>
                      <blockquote>{attempt.explanation}</blockquote>
                    </div>
                    <div className="entry-reference">
                      <ShieldCheck size={16} />
                      <p>{mission.explanation[locale]}</p>
                    </div>
                    <div className="entry-detail-footer">
                      <span>
                        {vi ? "Độ khớp tự tin" : "Confidence alignment"}:{" "}
                        {attempt.calibration}%{" "}
                        <abbr
                          title={
                            vi
                              ? "100 trừ trung bình sai lệch giữa độ tự tin và kết quả 0 hoặc 100. Chỉ là mô tả, không phải thang đo được kiểm định."
                              : "100 minus mean absolute gap between confidence and binary correctness. Descriptive only, not a validated assessment."
                          }
                        >
                          ⓘ
                        </abbr>
                      </span>
                      <Link className="text-link" href={`/learn/${mission.id}`}>
                        {vi ? "Thử lại" : "Review lesson"}
                        <ArrowUpRight size={13} />
                      </Link>
                    </div>
                  </div>
                </details>
              );
            })}
          </div>
          <div className="notebook-limitations">
            <BookOpen size={17} />
            <p>
              {vi
                ? "Sổ tay này ghi nhận câu trả lời trong 6 nhiệm vụ ngắn. Kết quả không đại diện cho điểm học tập hay hiệu quả đã được nghiên cứu. Giải thích tự viết chưa được chấm điểm; AI chỉ gợi mở."
                : "This notebook records responses to six short missions. Results are not school grades or research evidence of learning effectiveness. Written explanations are not scored; AI coaching supports reflection."}
            </p>
          </div>
          <div className="notebook-delete">
            <span>
              {vi
                ? "Bạn kiểm soát dữ liệu học tập của mình."
                : "Your data is yours to control."}
            </span>
            <button
              className="icon-text-button"
              onClick={() => {
                setConfirm(true);
                deleteDialog.current?.showModal();
              }}
            >
              <Trash2 size={14} />
              {vi ? "Xóa sổ tay của tôi" : "Delete my notebook"}
            </button>
          </div>
        </>
      )}
      <dialog
        ref={deleteDialog}
        className="delete-dialog"
        onCancel={() => setConfirm(false)}
      >
        {confirm && (
          <>
            <button
              className="dialog-close"
              aria-label={vi ? "Đóng" : "Close"}
              onClick={() => {
                setConfirm(false);
                deleteDialog.current?.close();
              }}
            >
              <X size={18} />
            </button>
            <Trash2 size={27} />
            <h2>{vi ? "Xóa sổ tay này?" : "Delete this notebook?"}</h2>
            <p>
              {vi
                ? "Các mục của phiên khách này trên cloud và thiết bị sẽ bị xóa vĩnh viễn. Hãy xuất bản sao trước nếu bạn muốn giữ lại."
                : "This permanently removes this guest session’s entries from cloud storage and this device. Export a copy first if you want to keep it."}
            </p>
            <div>
              <button
                className="button button-light"
                onClick={() => {
                  setConfirm(false);
                  deleteDialog.current?.close();
                }}
              >
                {vi ? "Giữ lại" : "Keep my notebook"}
              </button>
              <button
                className="button danger-button"
                onClick={remove}
                disabled={deleting}
              >
                {deleting ? (
                  <Loader2 className="spin" size={15} />
                ) : (
                  <Trash2 size={15} />
                )}{" "}
                {vi ? "Xóa vĩnh viễn" : "Delete permanently"}
              </button>
            </div>
            {message && <p role="alert">{message}</p>}
          </>
        )}
      </dialog>
    </>
  );
}
