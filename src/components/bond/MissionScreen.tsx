"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  Play,
  RotateCcw,
  MessageSquare,
  Volume2,
  VolumeX,
  Lightbulb,
  BookOpen,
  ShieldCheck,
  ChevronRight,
  Loader2,
  CheckCircle2,
  CircleHelp,
  Layers3,
} from "lucide-react";
import {
  missionReaction,
  learningSummary,
  topicLabels,
  type Mission,
  type Attempt,
  type Text,
} from "@/lib/learning";
import { useLearning } from "./LearningProvider";
import ExperimentStage from "./ExperimentStage";
import CounterfactualBench from "./CounterfactualBench";
import ReactionVideoPlayer from "../ReactionVideoPlayer";
import { playLessonSound, stopLessonSound } from "@/lib/lessonSound";
import { shuffled } from "@/lib/questionVariation";

type Coach = {
  source: "groq" | "reference";
  feedback: string;
  question: string;
  notice?: string;
};
export default function MissionScreen({ mission }: { mission: Mission }) {
  const { locale, attempts, save, storage, ready } = useLearning();
  const vi = locale === "vi";
  const [step, setStep] = useState(0);
  const [prediction, setPrediction] = useState<number | null>(null);
  const [confidence, setConfidence] = useState(50);
  const [transfer, setTransfer] = useState<number | null>(null);
  const [transferConfidence, setTransferConfidence] = useState(50);
  const [ran, setRan] = useState(false);
  const [running, setRunning] = useState(false);
  const [particleView, setParticleView] = useState(false);
  const [explanation, setExplanation] = useState("");
  const [coach, setCoach] = useState<Coach | null>(null);
  const [coaching, setCoaching] = useState(false);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [result, setResult] = useState<Attempt | null>(null);
  const [reference, setReference] = useState(false);
  const [filmOpen, setFilmOpen] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [orders, setOrders] = useState<{
    prediction: number[];
    transfer: number[];
  } | null>(null);
  useEffect(() => {
    const seed = crypto.randomUUID();
    setOrders({
      prediction: shuffled([0, 1, 2, 3], seed + ":prediction"),
      transfer: shuffled([0, 1, 2, 3], seed + ":transfer"),
    });
  }, [mission.id]);
  const timer = useRef<ReturnType<typeof setTimeout>>();
  const controller = useRef<AbortController>();
  const attemptId = useRef<string>();
  const heading = useRef<HTMLHeadingElement>(null);
  const reaction = missionReaction(mission);
  useEffect(
    () => () => {
      clearTimeout(timer.current);
      stopLessonSound();
      controller.current?.abort();
      if (typeof window !== "undefined" && "speechSynthesis" in window)
        window.speechSynthesis.cancel();
    },
    [],
  );
  useEffect(() => {
    heading.current?.focus();
  }, [step, result]);
  useEffect(() => {
    try {
      setSoundEnabled(
        localStorage.getItem("viehackathon.lesson-sound") !== "off",
      );
    } catch {
      /* Use the session preference. */
    }
  }, []);
  useEffect(() => {
    setCoach(null);
    setError("");
    controller.current?.abort();
    setCoaching(false);
  }, [locale]);
  function changeStep(value: number) {
    stopLessonSound();
    setStep(value);
    setError("");
    window.scrollTo({ top: 0, behavior: "instant" });
  }
  function run() {
    if (running) return;
    document
      .querySelector(".experiment-stage")
      ?.scrollIntoView({
        block: "center",
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "auto"
          : "smooth",
      });
    if (soundEnabled) playLessonSound(mission.kind === "gas");
    setRunning(true);
    setRan(false);
    timer.current = setTimeout(() => {
      setRunning(false);
      setRan(true);
    }, 2800);
  }
  function listen() {
    stopLessonSound();
    if (!("speechSynthesis" in window)) {
      setError(
        vi
          ? "Trình duyệt chưa hỗ trợ đọc văn bản. Nội dung luôn có ở trên."
          : "Speech is not supported in this browser. All content is available as text.",
      );
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(
      step === 0 ? mission.question[locale] : mission.observation[locale],
    );
    utterance.lang = vi ? "vi-VN" : "en-US";
    utterance.rate = 0.9;
    window.speechSynthesis.speak(utterance);
  }
  async function askCoach(action: "hint" | "feedback") {
    if (coaching || prediction === null) return;
    setCoaching(true);
    setError("");
    const request = new AbortController();
    controller.current = request;
    const timeout = setTimeout(() => request.abort(), 23000);
    try {
      const response = await fetch("/api/coach", {
        method: "POST",
        signal: request.signal,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          missionId: mission.id,
          prediction,
          explanation,
          locale,
          action,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Coaching unavailable");
      if (!request.signal.aborted) setCoach(data);
    } catch {
      if (!request.signal.aborted)
        setError(
          vi
            ? "Không kết nối được AI. Bạn có thể xem hướng dẫn tham khảo bên dưới."
            : "Could not reach the coach. You can read the lesson reference below.",
        );
      else
        setError(
          vi
            ? "Yêu cầu đã dừng. Bạn có thể thử lại."
            : "Request stopped. You can try again.",
        );
    } finally {
      clearTimeout(timeout);
      if (controller.current === request) {
        setCoaching(false);
        controller.current = undefined;
      }
    }
  }
  async function complete() {
    if (prediction === null || transfer === null || saving) return;
    setSaving(true);
    setError("");
    try {
      attemptId.current ||= crypto.randomUUID();
      const attempt = await save({
        id: attemptId.current,
        missionId: mission.id,
        prediction,
        confidence,
        transfer,
        transferConfidence,
        explanation,
        locale,
      });
      setResult(attempt);
    } catch {
      setError(
        vi
          ? "Không lưu được. Vui lòng thử lại."
          : "Could not save your notebook. Please try again.",
      );
    } finally {
      setSaving(false);
    }
  }
  const choices = (
    options: Text[],
    value: number | null,
    setValue: (n: number) => void,
    disabled = false,
  ) => (
    <div
      className="answer-options"
      role="radiogroup"
      aria-label={vi ? "Chọn câu trả lời" : "Choose an answer"}
    >
      {(orders
        ? step === 3
          ? orders.transfer
          : orders.prediction
        : [0, 1, 2, 3]
      ).map((i, position) => (
        <label
          className={`answer-option ${value === i ? "is-selected" : ""} ${disabled ? "is-locked" : ""}`}
          key={i}
        >
          <span className="answer-letter">
            {String.fromCharCode(65 + position)}
          </span>
          <span>{options[i][locale]}</span>
          <input
            type="radio"
            name={step === 3 ? "transfer" : "prediction"}
            checked={value === i}
            onChange={() => setValue(i)}
            value={i}
            disabled={disabled || !orders}
            aria-label={`${String.fromCharCode(65 + position)} ${options[i][locale]}`}
          />
        </label>
      ))}
    </div>
  );
  const confidenceInput = (
    value: number,
    setValue: (n: number) => void,
    id: string,
    disabled = false,
  ) => (
    <div className="confidence-input">
      <div>
        <label htmlFor={id}>
          {vi ? "Bạn tự tin đến mức nào?" : "How sure are you?"}
        </label>
        <span>{value}%</span>
      </div>
      <input
        id={id}
        type="range"
        min="25"
        max="100"
        step="25"
        value={value}
        disabled={disabled}
        onChange={(e) => setValue(Number(e.target.value))}
        aria-valuetext={`${value}% ${vi ? "tự tin" : "confident"}`}
      />
      <div className="range-labels">
        <span>{vi ? "Đang đoán" : "Guessing"}</span>
        <span>{vi ? "Khá chắc" : "Fairly sure"}</span>
        <span>{vi ? "Rất chắc" : "Very sure"}</span>
      </div>
    </div>
  );
  if (result) {
    const next = learningSummary(attempts).next;
    return (
      <div className="mission-complete">
        <span className="eyebrow">
          {vi ? "Bản ghi bài học" : "Lesson record"}
        </span>
        <h1 ref={heading} tabIndex={-1}>
          {result.transferCorrect
            ? vi
              ? "Đã lưu bài học"
              : "Lesson saved"
            : vi
              ? "Đã lưu bài học"
              : "Lesson saved"}
        </h1>
        <p>
          {result.transferCorrect
            ? vi
              ? "Bạn đã trả lời đúng câu vận dụng. Xem lại lời giải bên dưới hoặc chuyển sang bài tiếp theo."
              : "Your follow-up answer is correct. Review the explanation below or continue to the next lesson."
            : vi
              ? "Câu vận dụng chưa đúng. Hãy xem lời giải và thử một tình huống liên quan; sổ tay giúp bạn tiếp tục từ đây."
              : "Review the explanation for the follow-up question, then try a related lesson."}
        </p>
        <div className="completion-evidence">
          <div>
            <span>{vi ? "Dự đoán ban đầu" : "Initial prediction"}</span>
            <b>
              {result.predictionCorrect
                ? vi
                  ? "Khớp bằng chứng"
                  : "Matched the evidence"
                : vi
                  ? "Chưa khớp kết quả"
                  : "Did not match the result"}
            </b>
            <small>
              {result.confidence}% {vi ? "tự tin" : "confident"}
            </small>
          </div>
          <ArrowRight size={24} />
          <div>
            <span>{vi ? "Câu vận dụng" : "Transfer check"}</span>
            <b>
              {result.transferCorrect
                ? vi
                  ? "Trả lời đúng"
                  : "Correct in a new context"
                : vi
                  ? "Cần khám phá thêm"
                  : "Review this answer"}
            </b>
            <small>
              {result.transferConfidence}% {vi ? "tự tin" : "confident"}
            </small>
          </div>
        </div>
        <div className="completion-explanation">
          <Lightbulb size={20} />
          <div>
            <b>{vi ? "Vì sao đáp án là vậy?" : "Why this answer?"}</b>
            <p>{mission.transfer.explanation[locale]}</p>
            <span>
              {vi ? "Đáp án" : "Answer"}:{" "}
              {mission.transfer.options[mission.transfer.answer][locale]}
            </span>
          </div>
        </div>
        <div className="completion-actions">
          <Link href="/learn/notebook" className="button button-dark">
            <BookOpen size={16} />
            {vi ? "Mở sổ tay" : "Open my notebook"}
          </Link>
          <Link href={`/learn/${next.id}`} className="button button-light">
            {vi ? "Bài tiếp theo" : "Next lesson"}
            <ArrowUpRight size={16} />
          </Link>
        </div>
        <span className="completion-save">
          <Check size={13} />
          {storage === "cloud"
            ? vi
              ? "Đã lưu vào PostgreSQL"
              : "Saved to PostgreSQL"
            : storage === "memory"
              ? vi
                ? "Chỉ lưu trong phiên này — hãy xuất sổ tay"
                : "This session only — please export your notebook"
              : vi
                ? "Đã lưu trên thiết bị này"
                : "Saved on this device"}
        </span>
        <Link href="/learn" className="text-link">
          {vi ? "Về danh sách bài" : "Back to lessons"}
          <ArrowRight size={14} />
        </Link>
      </div>
    );
  }
  return (
    <>
      <div className="mission-breadcrumb">
        <Link href="/learn">
          <ArrowLeft size={14} />
          {vi ? "Tất cả bài học" : "All lessons"}
        </Link>
        <ChevronRight size={12} />
        <span>{topicLabels[mission.topic][locale]}</span>
      </div>
      <div className="mission-heading">
        <div>
          <span className="eyebrow">EXPERIMENT {mission.number} / 06</span>
          <h1 ref={heading} tabIndex={-1}>
            {mission.title[locale]}
          </h1>
          <p>{mission.subtitle[locale]}</p>
        </div>
        <span className="mission-duration">
          ~{mission.minutes} {vi ? "phút" : "minutes"}
        </span>
      </div>
      <div
        className="stepper"
        aria-label={vi ? "Tiến trình bài học" : "Mission progress"}
      >
        {[
          vi ? "Dự đoán" : "Predict",
          vi ? "Quan sát" : "Observe",
          vi ? "Giải thích" : "Explain",
          vi ? "Vận dụng" : "Transfer",
        ].map((label, i) => (
          <div
            key={label}
            className={i === step ? "current" : i < step ? "passed" : ""}
            aria-current={i === step ? "step" : undefined}
          >
            <span>
              {i < step ? <Check size={13} /> : String(i + 1).padStart(2, "0")}
            </span>
            {label}
          </div>
        ))}
      </div>
      <div className="mission-workspace">
        <section className="mission-main-panel">
          <div className="panel-eyebrow">
            <span className="eyebrow">
              {vi ? "Ghi chép bài học" : "Lesson notes"}
            </span>
            <button
              className="icon-text-button"
              onClick={listen}
              aria-label={
                vi
                  ? "Đọc câu hỏi hoặc quan sát"
                  : "Read the question or observation aloud"
              }
            >
              <Volume2 size={15} />
              {vi ? "Nghe" : "Listen"}
            </button>
          </div>
          {step === 0 && (
            <>
              <h2>{vi ? "Dự đoán hiện tượng" : "Make a prediction"}</h2>
              <p className="question-prompt">{mission.question[locale]}</p>
              <div className="reagent-pair">
                <span>
                  {mission.formulas[0]}
                  <small>{vi ? "CHẤT ĐẦU A" : "REAGENT A"}</small>
                </span>
                <b>+</b>
                <span>
                  {mission.formulas[1]}
                  <small>{vi ? "CHẤT ĐẦU B" : "REAGENT B"}</small>
                </span>
                <b>→</b>
                <span className="unknown-result">?</span>
              </div>
              {choices(
                mission.options,
                prediction,
                setPrediction,
                ran || running,
              )}
              {confidenceInput(
                confidence,
                setConfidence,
                "prediction-confidence",
                ran || running,
              )}
              {(ran || running) && (
                <p className="prediction-locked-note">
                  {vi
                    ? "Dự đoán ban đầu được giữ nguyên sau khi chạy thí nghiệm để bạn có thể nhìn lại cách mình đã nghĩ."
                    : "Your original prediction is kept after the experiment starts, so you can see how your thinking changed."}
                </p>
              )}
              <div className="gentle-note">
                <CircleHelp size={16} />
                <span>
                  {vi
                    ? "Một dự đoán sai vẫn có giá trị. Hãy chọn điều bạn thực sự nghĩ."
                    : "An incorrect prediction is useful too. Choose what you actually think."}
                </span>
              </div>
              <button
                className="button button-dark panel-next"
                disabled={prediction === null}
                onClick={() => changeStep(1)}
              >
                {vi ? "Thử dự đoán của tôi" : "Test my prediction"}
                <ArrowRight size={16} />
              </button>
            </>
          )}
          {step === 1 && (
            <>
              <h2>{vi ? "Quan sát phản ứng" : "Observe the reaction"}</h2>
              <p className="question-prompt">
                {vi
                  ? "Chạy mô phỏng và chú ý những thay đổi. Mô hình minh họa hiện tượng định tính ở điều kiện đã nêu."
                  : "Run the simulation and notice what changes. The model illustrates qualitative observations under the stated conditions."}
              </p>
              <ExperimentStage
                mission={mission}
                locale={locale}
                ran={ran}
                running={running}
                particleView={particleView}
              />
              <div className="experiment-controls">
                <button
                  className="button button-dark"
                  onClick={run}
                  disabled={running}
                >
                  {running ? (
                    <Loader2 size={15} className="spin" />
                  ) : ran ? (
                    <RotateCcw size={15} />
                  ) : (
                    <Play size={15} />
                  )}{" "}
                  {running
                    ? vi
                      ? "Đang mô phỏng…"
                      : "Observing…"
                    : ran
                      ? vi
                        ? "Chạy lại"
                        : "Run again"
                      : vi
                        ? "Chạy thí nghiệm"
                        : "Run experiment"}
                </button>
                <button
                  className="button button-light"
                  aria-pressed={particleView}
                  onClick={() => setParticleView(!particleView)}
                >
                  <Layers3 size={15} />
                  {particleView
                    ? vi
                      ? "Xem dụng cụ"
                      : "Apparatus view"
                    : vi
                      ? "Mô hình hạt"
                      : "Particle view"}
                </button>
                <button
                  type="button"
                  className="button button-light"
                  aria-pressed={soundEnabled}
                  onClick={() => {
                    const enabled = !soundEnabled;
                    setSoundEnabled(enabled);
                    if (!enabled) stopLessonSound();
                    try {
                      localStorage.setItem(
                        "viehackathon.lesson-sound",
                        enabled ? "on" : "off",
                      );
                    } catch {
                      /* Use the session preference. */
                    }
                  }}
                >
                  {soundEnabled ? <Volume2 size={15} /> : <VolumeX size={15} />}{" "}
                  {soundEnabled
                    ? vi
                      ? "Âm thanh bật"
                      : "Sound on"
                    : vi
                      ? "Âm thanh tắt"
                      : "Sound off"}
                </button>
              </div>
              {ran && (
                <div className="observation-reveal" role="status">
                  <span className="eyebrow">
                    <CheckCircle2 size={14} />
                    {vi
                      ? "BẰNG CHỨNG TỪ MÔ PHỎNG"
                      : "EVIDENCE FROM THE SIMULATION"}
                  </span>
                  <p>{mission.observation[locale]}</p>
                  <div className="canonical-equation">{reaction?.equation}</div>
                  <span className="engine-tag">
                    <ShieldCheck size={12} />
                    {vi
                      ? "Phương trình từ bộ dữ liệu phản ứng · không do AI sinh"
                      : "Equation from the reaction dataset · not AI-generated"}
                  </span>
                </div>
              )}
              {ran &&
                (mission.id === "invisible-gas" ||
                  mission.id === "copper-exception") && (
                  <CounterfactualBench
                    locale={locale}
                    initialMetal={mission.id === "invisible-gas" ? "zn" : "cu"}
                  />
                )}
              {ran && (
                <details
                  className="lesson-film"
                  onToggle={(event) => setFilmOpen(event.currentTarget.open)}
                >
                  <summary>
                    {vi
                      ? "Đối chiếu với video thí nghiệm"
                      : "Compare with filmed evidence"}
                  </summary>
                  {filmOpen && (
                    <ReactionVideoPlayer
                      reactants={mission.reagents}
                      locale={locale}
                    />
                  )}
                </details>
              )}
              <button
                className="button button-dark panel-next"
                disabled={!ran}
                onClick={() => changeStep(2)}
              >
                {vi ? "Giải thích điều đã thấy" : "Write an explanation"}
                <ArrowRight size={16} />
              </button>
            </>
          )}
          {step === 2 && (
            <>
              <h2>{vi ? "Giải thích kết quả" : "Explain the result"}</h2>
              <p className="question-prompt">{mission.reflect[locale]}</p>
              <div className="evidence-reminder">
                <BeakerIcon />
                <p>{mission.observation[locale]}</p>
              </div>
              <label className="reflection-label" htmlFor="reflection">
                {vi
                  ? "Giải thích bằng lời của bạn"
                  : "Your explanation, in your own words"}
              </label>
              <textarea
                id="reflection"
                className="reflection-input"
                rows={5}
                maxLength={2000}
                value={explanation}
                onChange={(e) => setExplanation(e.target.value)}
                placeholder={
                  vi
                    ? "Tôi quan sát thấy… Tôi nghĩ nguyên nhân là…"
                    : "I noticed… I think this happened because…"
                }
              />
              <div className="reflection-meta">
                <span>
                  {vi
                    ? "Tối thiểu 12 ký tự. Không cần viết thật hoàn hảo."
                    : "At least 12 characters. It doesn’t need to be perfect."}
                </span>
                <span>{explanation.length}/2000</span>
              </div>
              <div className="coach-actions">
                <button
                  className="button button-dark"
                  disabled={explanation.trim().length < 12 || coaching}
                  onClick={() => askCoach("feedback")}
                >
                  {coaching ? (
                    <Loader2 size={15} className="spin" />
                  ) : (
                    <MessageSquare size={15} />
                  )}{" "}
                  {vi ? "Hỏi gia sư" : "Ask tutor"}
                </button>
                <button
                  className="icon-text-button"
                  disabled={explanation.trim().length < 12 || coaching}
                  onClick={() => askCoach("hint")}
                >
                  <Lightbulb size={15} />
                  {vi ? "Cho tôi gợi ý" : "Request a hint"}
                </button>
              </div>
              <p className="ai-consent">
                {vi
                  ? "Khi chọn AI, dự đoán và đoạn giải thích này sẽ được gửi đến Groq. Đừng nhập thông tin cá nhân. Bạn có thể tiếp tục mà không dùng AI."
                  : "Choosing AI sends this prediction and explanation to Groq. Please leave out personal information. AI coaching is optional."}
              </p>
              {coach && (
                <div className="coach-response" aria-live="polite">
                  <div>
                    <MessageSquare size={17} />
                    <b>
                      {coach.source === "groq"
                        ? vi
                          ? "Gia sư · Nội dung do AI tạo"
                          : "Tutor feedback · AI-generated"
                        : vi
                          ? "Tham khảo từ bài học"
                          : "Lesson reference"}
                    </b>
                  </div>
                  {coach.notice && (
                    <span className="coach-notice">{coach.notice}</span>
                  )}
                  <p>{coach.feedback}</p>
                  <blockquote>{coach.question}</blockquote>
                  <small>
                    {vi
                      ? "Bạn có thể sửa giải thích trước khi tiếp tục."
                      : "You can revise your explanation before moving on."}
                  </small>
                </div>
              )}
              <button
                className="reference-toggle"
                aria-expanded={reference}
                onClick={() => setReference(!reference)}
              >
                <BookOpen size={14} />
                {vi ? "Xem hướng dẫn tham khảo" : "Read the lesson reference"}
                <ChevronRight size={14} />
              </button>
              {reference && (
                <div className="lesson-reference">
                  <p>{mission.explanation[locale]}</p>
                </div>
              )}
              <button
                className="button button-dark panel-next"
                disabled={explanation.trim().length < 12}
                onClick={() => changeStep(3)}
              >
                {vi ? "Làm câu vận dụng" : "Continue to the question"}
                <ArrowRight size={16} />
              </button>
            </>
          )}
          {step === 3 && (
            <>
              <span className="transfer-tag">
                <ArrowUpRight size={14} />
                {vi ? "Câu hỏi vận dụng" : "Follow-up question"}
              </span>
              <h2>{vi ? "Vận dụng kiến thức" : "Apply what you learned"}</h2>
              <p className="question-prompt">
                {mission.transfer.question[locale]}
              </p>
              {choices(mission.transfer.options, transfer, setTransfer)}
              {confidenceInput(
                transferConfidence,
                setTransferConfidence,
                "transfer-confidence",
              )}
              <div className="gentle-note">
                <BookOpen size={16} />
                <span>
                  {vi
                    ? "Sổ tay sẽ lưu cả dự đoán ban đầu, giải thích và câu trả lời này."
                    : "Your notebook will keep your original prediction, explanation, and this check together."}
                </span>
              </div>
              <button
                className="button button-dark panel-next"
                disabled={transfer === null || saving || !ready}
                onClick={complete}
              >
                {saving ? (
                  <Loader2 size={15} className="spin" />
                ) : (
                  <Check size={16} />
                )}{" "}
                {saving
                  ? vi
                    ? "Đang lưu…"
                    : "Saving…"
                  : vi
                    ? "Lưu bài học"
                    : "Save lesson"}
              </button>
            </>
          )}
          {error && (
            <p className="inline-error" role="alert">
              {error}
            </p>
          )}
          {step > 0 && (
            <button
              className="mission-back icon-text-button"
              onClick={() => changeStep(step - 1)}
            >
              <ArrowLeft size={14} />
              {vi ? "Quay lại" : "Go back"}
            </button>
          )}
        </section>
        <aside className="mission-side-panel">
          <div className="mission-side-card">
            <span className="eyebrow">
              {vi ? "Nội dung bài học" : "Lesson outline"}
            </span>
            <h3>{mission.title[locale]}</h3>
            <p>{mission.subtitle[locale]}</p>
            <div className="side-checklist">
              {[
                vi ? "Đưa ra dự đoán" : "Make a prediction",
                vi ? "Thu thập bằng chứng" : "Collect evidence",
                vi ? "Kết nối ý tưởng" : "Connect the ideas",
                vi ? "Vận dụng vào bối cảnh mới" : "Apply it somewhere new",
              ].map((item, i) => (
                <div key={i} className={step > i ? "done" : ""}>
                  {step > i ? (
                    <CheckCircle2 size={15} />
                  ) : (
                    <span className="checklist-circle" />
                  )}
                  {item}
                </div>
              ))}
            </div>
          </div>
          <div className="scientist-note">
            <Lightbulb size={20} />
            <h4>{vi ? "Trước khi tiếp tục" : "Before moving on"}</h4>
            <p>
              {vi
                ? "Nêu một quan sát cụ thể trong phần giải thích. Nếu khác dự đoán ban đầu, hãy viết điều bạn muốn sửa lại."
                : "Use a specific observation in your explanation. If it differs from your prediction, describe what you would change."}
            </p>
          </div>
          <span className="virtual-only">
            <ShieldCheck size={14} />
            {vi
              ? "Chỉ thí nghiệm ảo. Không thực hiện ở nhà."
              : "Virtual experiments only. Do not reproduce at home."}
          </span>
        </aside>
      </div>
    </>
  );
}
function BeakerIcon() {
  return (
    <svg
      width="19"
      height="23"
      viewBox="0 0 20 24"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M4 2v17q0 3 3 3h7q3 0 3-3V2M2 2h17M5 13h11"
        stroke="currentColor"
        strokeWidth="1.5"
      />
    </svg>
  );
}
