"use client";

/**
 * ─── Lab3DAITutorVoice ───
 * Trợ lý Sư phạm Cô Giáo Mai AI Đa Nền Tảng:
 * 1. Giọng nói Thuần Việt Nữ 100% (Google TTS vi-VN qua API /api/ai/tts):
 *    - Phát âm chuẩn tiếng Việt, truyền cảm, tự nhiên như người thật.
 *    - Sử dụng Web Audio API và AudioContext unlock để phát mượt mà không bao giờ bị cắt ngang hay nghẽn Autoplay.
 *    - Chặn tuyệt đối fallback sang giọng nam Tây (Microsoft David) khi trên Windows không có voice tiếng Việt.
 * 2. Tương Tác Giọng Nói Tự Do:
 *    - Học sinh tự do hỏi bất kỳ thắc mắc nào về bài học/thí nghiệm.
 *    - Push-to-Talk bằng Cử chỉ bàn tay: Giơ 2 ngón tay ✌️ trước webcam để nói, hạ tay tự động gửi.
 *    - Hoặc giữ nút "Giữ Nói" trên màn hình, hoặc gõ phím trực tiếp vào ô hỏi đáp.
 * 3. Ngữ cảnh Thí Nghiệm Sâu Sắc:
 *    - Phân tích trực tiếp các chất trên bàn, chất trong cốc trộn, hiện tượng hóa học/vật lý/sinh học.
 */

import React, { useState, useEffect, useRef, useCallback } from "react";
import useFloatingPanel from "@/hooks/useFloatingPanel";
import "./LabTutor.css";
import { Volume2, VolumeX, Send, GraduationCap, X, Play } from "lucide-react";

function GripIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="8" cy="9" r="1.5" fill="currentColor" />
      <circle cx="8" cy="15" r="1.5" fill="currentColor" />
      <circle cx="12" cy="9" r="1.5" fill="currentColor" />
      <circle cx="12" cy="15" r="1.5" fill="currentColor" />
      <circle cx="16" cy="9" r="1.5" fill="currentColor" />
      <circle cx="16" cy="15" r="1.5" fill="currentColor" />
    </svg>
  );
}
import { Chemical } from "@/lib/chemicals";
import { ReactionResult } from "@/lib/reactions";
import { HandState } from "@/lib/handTracking";

function MicIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
      <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
      <line x1="12" x2="12" y1="19" y2="22" />
    </svg>
  );
}

const Mic = MicIcon;

// ─── Singleton AudioContext để phát mượt mà và vượt qua rào cản Autoplay ───
let globalAudioCtx: AudioContext | null = null;

function getSharedAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!globalAudioCtx) {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (AudioCtx) {
      globalAudioCtx = new AudioCtx();
    }
  }
  return globalAudioCtx;
}

interface Lab3DAITutorVoiceProps {
  subject: "chemistry" | "physics" | "biology";
  getLabContext?: () => Record<string, string>;
  activeChemical?: Chemical | null;
  reactionBeakerChemical?: Chemical | null;
  reactionBeakerSolid?: Chemical | null;
  activeReaction?: ReactionResult | null;
  handStateRef?: React.MutableRefObject<HandState>;
  onTeacherModeChange?: (
    mode: "idle" | "speaking" | "warning" | "success" | "listening",
  ) => void;
  onTeacherMessageChange?: (msg: string) => void;
  show3DTeacher: boolean;
  onToggle3DTeacher?: () => void;
}

export default function Lab3DAITutorVoice({
  subject,
  getLabContext,
  activeChemical,
  reactionBeakerChemical,
  reactionBeakerSolid,
  activeReaction,
  handStateRef,
  onTeacherModeChange,
  onTeacherMessageChange,
  show3DTeacher,
  onToggle3DTeacher,
}: Lab3DAITutorVoiceProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [isThinking, setIsThinking] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [teacherResponse, setTeacherResponse] = useState<string>(
    "Em muốn giải thích hiện tượng hay kiểm tra một dự đoán? Hãy mô tả điều em vừa quan sát, cô sẽ cùng em tìm hiểu.",
  );
  const [inputQuery, setInputQuery] = useState("");

  const { cardRef, position, moving, handle } = useFloatingPanel(isOpen);
  useEffect(() => {
    const open = () => setIsOpen(true);
    window.addEventListener("open-lab-tutor", open);
    return () => window.removeEventListener("open-lab-tutor", open);
  }, []);

  const recognitionRef = useRef<any>(null);
  const audioPlayerRef = useRef<HTMLAudioElement | null>(null);
  const currentAudioSourceRef = useRef<AudioBufferSourceNode | null>(null);
  const currentUtteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const isGestureListeningRef = useRef(false);
  const gestureHoldTimerRef = useRef<number>(0);
  const lastGestureCheckRef = useRef<number>(0);
  const transcriptRef = useRef<string>("");
  const isSubmittingVoiceRef = useRef<boolean>(false);
  const pendingSubmitTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Mở khóa AudioContext khi người dùng có bất kỳ tương tác click/chạm nào trên trang
  useEffect(() => {
    const unlockAudio = () => {
      const ctx = getSharedAudioContext();
      if (ctx && ctx.state === "suspended") {
        ctx.resume().catch(() => {});
      }
      if (!audioPlayerRef.current && typeof Audio !== "undefined") {
        audioPlayerRef.current = new Audio();
      }
    };

    window.addEventListener("pointerdown", unlockAudio, { passive: true });
    window.addEventListener("click", unlockAudio, { passive: true });
    window.addEventListener("touchstart", unlockAudio, { passive: true });
    window.addEventListener("keydown", unlockAudio, { passive: true });

    return () => {
      window.removeEventListener("pointerdown", unlockAudio);
      window.removeEventListener("click", unlockAudio);
      window.removeEventListener("touchstart", unlockAudio);
      window.removeEventListener("keydown", unlockAudio);
    };
  }, []);

  // Nạp trước danh sách giọng nói tiếng Việt
  useEffect(() => {
    if (typeof window !== "undefined" && window.speechSynthesis) {
      window.speechSynthesis.onvoiceschanged = () => {
        window.speechSynthesis.getVoices();
      };
      window.speechSynthesis.getVoices();
    }
  }, []);

  // ─── 0. Dừng toàn bộ âm thanh đang phát ───
  const stopAllSpeech = useCallback(() => {
    // 1. Dừng Web Audio buffer source
    if (currentAudioSourceRef.current) {
      try {
        currentAudioSourceRef.current.stop();
      } catch (e) {}
      currentAudioSourceRef.current = null;
    }
    // 2. Dừng HTML5 Audio player
    if (audioPlayerRef.current) {
      try {
        audioPlayerRef.current.pause();
        audioPlayerRef.current.currentTime = 0;
      } catch (e) {}
    }
    // 3. Dừng Web Speech API
    if (typeof window !== "undefined" && window.speechSynthesis) {
      try {
        window.speechSynthesis.cancel();
      } catch (e) {}
      currentUtteranceRef.current = null;
    }
    setIsPlayingAudio(false);
    if (onTeacherModeChange) onTeacherModeChange("idle");
  }, [onTeacherModeChange]);

  useEffect(() => {
    return () => {
      stopAllSpeech();
    };
  }, [stopAllSpeech]);

  // Dự phòng Web Speech API: BẢO VỆ NGHIÊM NGẶT - CHỈ DÙNG NẾU CÓ GIỌNG TIẾNG VIỆT THẬT SỰ
  // Tuyệt đối KHÔNG fallback sang Microsoft David (tiếng Anh nam) để tránh phát âm méo mó
  const speakWithWebSpeech = useCallback(
    (cleanText: string) => {
      if (typeof window === "undefined" || !window.speechSynthesis) return;

      try {
        const voices = window.speechSynthesis.getVoices();
        // Bắt buộc phải là giọng tiếng Việt chuẩn (vi-VN)
        const viVoice =
          voices.find(
            (v) =>
              v.lang.toLowerCase().startsWith("vi") &&
              (v.name.includes("HoaiMy") ||
                v.name.includes("Natural") ||
                v.name.includes("Google") ||
                v.name.includes("Female") ||
                v.name.includes("An") ||
                v.name.includes("Linh") ||
                v.name.includes("Mai")),
          ) || voices.find((v) => v.lang.toLowerCase().startsWith("vi"));

        if (!viVoice) {
          console.warn(
            "Không có giọng đọc tiếng Việt tích hợp trong trình duyệt. Không dùng WebSpeech để tránh phát âm tiếng Anh.",
          );
          return;
        }

        window.speechSynthesis.cancel();
        window.speechSynthesis.resume();

        const utterance = new SpeechSynthesisUtterance(cleanText);
        utterance.lang = viVoice.lang;
        utterance.voice = viVoice;
        utterance.rate = 0.98;
        utterance.pitch = 1.05;

        utterance.onstart = () => {
          setIsPlayingAudio(true);
          onTeacherModeChange?.("speaking");
        };

        utterance.onend = () => {
          setIsPlayingAudio(false);
          onTeacherModeChange?.("idle");
          currentUtteranceRef.current = null;
        };

        utterance.onerror = (e) => {
          console.warn("Web Speech error:", e);
          setIsPlayingAudio(false);
          onTeacherModeChange?.("idle");
          currentUtteranceRef.current = null;
        };

        currentUtteranceRef.current = utterance;
        window.speechSynthesis.speak(utterance);
      } catch (err) {
        console.error("Lỗi Web Speech:", err);
        setIsPlayingAudio(false);
        onTeacherModeChange?.("idle");
      }
    },
    [onTeacherModeChange],
  );

  // ─── 1. Phát âm thanh Giọng Nữ Thuần Việt qua Web Audio API & Blob Audio ───
  const speakText = useCallback(
    async (text: string) => {
      if (typeof window === "undefined" || !voiceEnabled) return;

      stopAllSpeech();

      // Làm sạch text để đọc mượt mà (bỏ ký tự markdown)
      const cleanText = text
        .replace(/[*#_`~>\[\]\(\)]/g, " ")
        .replace(/\s+/g, " ")
        .trim();

      if (!cleanText) return;

      try {
        const audioCtx = getSharedAudioContext();
        if (audioCtx && audioCtx.state === "suspended") {
          try {
            await audioCtx.resume();
          } catch (e) {}
        }

        const audioUrl = `/api/ai/tts?text=${encodeURIComponent(cleanText)}`;
        const res = await fetch(audioUrl);
        if (!res.ok) {
          throw new Error(`TTS server error: ${res.status}`);
        }

        const arrayBuffer = await res.arrayBuffer();

        // ── ƯU TIÊN 1: Web Audio API (Chất lượng phòng thu, không bao giờ ngắt ngang, bypass Autoplay) ──
        if (audioCtx && audioCtx.state === "running") {
          try {
            // decodeAudioData giải nén toàn bộ luồng MP3 thành PCM nguyên vẹn
            const audioBuffer = await new Promise<AudioBuffer>(
              (resolve, reject) => {
                audioCtx.decodeAudioData(arrayBuffer.slice(0), resolve, reject);
              },
            );

            const source = audioCtx.createBufferSource();
            source.buffer = audioBuffer;
            source.connect(audioCtx.destination);
            currentAudioSourceRef.current = source;

            source.onended = () => {
              setIsPlayingAudio(false);
              if (onTeacherModeChange) onTeacherModeChange("idle");
              currentAudioSourceRef.current = null;
            };

            source.start(0);
            setIsPlayingAudio(true);
            if (onTeacherModeChange) onTeacherModeChange("speaking");
            return;
          } catch (decodeErr) {
            console.warn(
              "Web Audio decodeAudioData không thành công, chuyển sang HTML5 Audio:",
              decodeErr,
            );
          }
        }

        // ── DỰ PHÒNG 2: HTML5 Audio Element ──
        if (!audioPlayerRef.current) {
          audioPlayerRef.current = new Audio();
        }
        const player = audioPlayerRef.current;
        const blob = new Blob([arrayBuffer], { type: "audio/mpeg" });
        const blobUrl = URL.createObjectURL(blob);
        player.src = blobUrl;

        player.onplay = () => {
          setIsPlayingAudio(true);
          if (onTeacherModeChange) onTeacherModeChange("speaking");
        };

        player.onended = () => {
          setIsPlayingAudio(false);
          if (onTeacherModeChange) onTeacherModeChange("idle");
          URL.revokeObjectURL(blobUrl);
        };

        player.onerror = () => {
          URL.revokeObjectURL(blobUrl);
          speakWithWebSpeech(cleanText);
        };

        const playPromise = player.play();
        if (playPromise !== undefined) {
          playPromise.catch((err) => {
            console.warn(
              "Autoplay HTML5 Audio bị chặn, thử Web Speech tiếng Việt:",
              err,
            );
            speakWithWebSpeech(cleanText);
          });
        }
      } catch (err) {
        console.warn(
          "TTS Fetch error, fallback Web Speech tiếng Việt nếu có:",
          err,
        );
        speakWithWebSpeech(cleanText);
      }
    },
    [voiceEnabled, onTeacherModeChange, stopAllSpeech, speakWithWebSpeech],
  );

  // ─── 2. Gửi câu hỏi đến AI Tutor kèm Toàn Bộ Ngữ Cảnh Thí Nghiệm ───
  const handleAskAITutor = useCallback(
    async (queryText: string) => {
      const q = queryText.trim();
      if (!q) return;

      setIsThinking(true);
      if (onTeacherModeChange) onTeacherModeChange("listening");

      // Xây dựng ngữ cảnh phòng thí nghiệm chi tiết
      const labContext: any = {
        subject,
        ...getLabContext?.(),
      };

      if (subject === "chemistry") {
        labContext.chemical1 = activeChemical
          ? {
              name: activeChemical.name,
              formula: activeChemical.formula,
              state: activeChemical.state,
            }
          : null;
        labContext.chemical2 = reactionBeakerChemical
          ? {
              name: reactionBeakerChemical.name,
              formula: reactionBeakerChemical.formula,
              state: reactionBeakerChemical.state,
            }
          : reactionBeakerSolid
            ? {
                name: reactionBeakerSolid.name,
                formula: reactionBeakerSolid.formula,
                state: "solid",
              }
            : null;

        if (activeReaction) {
          labContext.reactionResult = {
            equation: activeReaction.equation,
            description: activeReaction.description,
            type: activeReaction.type,
          };
        }
      }

      try {
        const res = await fetch("/api/ai/tutor", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            query: q,
            labContext,
            isVoice: true,
          }),
        });

        const data = await res.json();
        const answerText = data.reply || data.answer;
        if (answerText) {
          setTeacherResponse(answerText);
          if (onTeacherMessageChange) onTeacherMessageChange(answerText);
          speakText(answerText);
        } else {
          const fallbackAns =
            "Cô đã nhận được câu hỏi. Em hãy thử rót hoặc trộn chất để quan sát hiện tượng nhé!";
          setTeacherResponse(fallbackAns);
          speakText(fallbackAns);
        }
      } catch (e) {
        console.error("Lỗi hỏi Cô giáo AI:", e);
        const errAns = "Đường truyền mạng hơi bận một chút, em hỏi lại cô nhé!";
        setTeacherResponse(errAns);
        speakText(errAns);
      } finally {
        setIsThinking(false);
        setInputQuery("");
        setTranscript("");
        transcriptRef.current = "";
      }
    },
    [
      subject,
      getLabContext,
      activeChemical,
      reactionBeakerChemical,
      reactionBeakerSolid,
      activeReaction,
      onTeacherModeChange,
      onTeacherMessageChange,
      speakText,
    ],
  );

  // ─── 3. Bắt đầu thu âm giọng nói ───
  const startVoiceRecognition = useCallback(() => {
    // Kích hoạt AudioContext ngay khi bắt đầu nói để luôn sẵn sàng phát câu trả lời
    const ctx = getSharedAudioContext();
    if (ctx && ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }

    if (recognitionRef.current && !isListening) {
      try {
        transcriptRef.current = "";
        setTranscript("");
        setInputQuery("");
        recognitionRef.current.start();
      } catch (e) {
        // Có thể recognition đang chạy
      }
    }
  }, [isListening]);

  // ─── Hàm xử lý gửi câu hỏi một lần duy nhất chống xung đột race condition ───
  const submitVoiceQuestion = useCallback(() => {
    if (pendingSubmitTimeoutRef.current) {
      clearTimeout(pendingSubmitTimeoutRef.current);
      pendingSubmitTimeoutRef.current = null;
    }

    const textToSend = (transcriptRef.current || inputQuery).trim();
    if (textToSend.length >= 2 && !isSubmittingVoiceRef.current) {
      isSubmittingVoiceRef.current = true;
      handleAskAITutor(textToSend).finally(() => {
        isSubmittingVoiceRef.current = false;
      });
    }
  }, [handleAskAITutor, inputQuery]);

  // ─── 4. Dừng thu âm & TỰ ĐỘNG GỬI CÂU HỎI NGAY LẬP TỨC (Không cần bấm nút gửi) ───
  const stopVoiceRecognitionAndSend = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch (e) {}
    }
    if (pendingSubmitTimeoutRef.current) {
      clearTimeout(pendingSubmitTimeoutRef.current);
    }
    // Chờ 250ms cho Web Speech API hoàn tất từ cuối cùng rồi gửi một lần duy nhất
    pendingSubmitTimeoutRef.current = setTimeout(() => {
      submitVoiceQuestion();
    }, 250);
  }, [submitVoiceQuestion]);

  // ─── 5. Khởi tạo Web Speech Recognition (Giọng nói Tiếng Việt vi-VN) ───
  useEffect(() => {
    if (typeof window === "undefined") return;

    const SpeechRecognition =
      (window as any).SpeechRecognition ||
      (window as any).webkitSpeechRecognition;

    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.lang = "vi-VN";

      recognition.onstart = () => {
        setIsListening(true);
        if (onTeacherModeChange) onTeacherModeChange("listening");
      };

      recognition.onresult = (event: any) => {
        let currentTranscript = "";
        for (let i = 0; i < event.results.length; i++) {
          currentTranscript += event.results[i][0].transcript;
        }
        transcriptRef.current = currentTranscript;
        setTranscript(currentTranscript);
        setInputQuery(currentTranscript);
      };

      recognition.onerror = (event: any) => {
        console.warn("Lỗi nhận diện giọng nói:", event.error);
        setIsListening(false);
        if (onTeacherModeChange) onTeacherModeChange("idle");
      };

      recognition.onend = () => {
        setIsListening(false);
        // TỰ ĐỘNG GỬI khi người dùng nói xong nếu chưa có timer submit
        if (!pendingSubmitTimeoutRef.current && !isSubmittingVoiceRef.current) {
          pendingSubmitTimeoutRef.current = setTimeout(() => {
            submitVoiceQuestion();
          }, 200);
        }
      };

      recognitionRef.current = recognition;
    }
  }, [onTeacherModeChange, submitVoiceQuestion]);

  // ─── 6. Cử chỉ Giơ 3 Ngón Tay Push-To-Talk (🤟 / 3 Fingers: Trỏ + Giữa + Áp út hoặc Cái + Trỏ + Giữa) ───
  useEffect(() => {
    let animId: number;

    const checkHandGesture = () => {
      const now = performance.now();
      if (now - lastGestureCheckRef.current > 80) {
        lastGestureCheckRef.current = now;

        if (handStateRef?.current) {
          const hs = handStateRef.current;
          // Kiểm tra cả 2 tay (Trái & Phải độc lập) để dù tay kia đang cầm điện thoại thì tay còn lại vẫn giơ 3 ngón nói được
          const hands = [hs.rightHand, hs.leftHand, hs].filter(
            (h): h is NonNullable<typeof h> =>
              Boolean(
                h && h.detected && h.landmarks && h.landmarks.length >= 21,
              ),
          );

          let isThreeFingersGesture = false;

          for (const hand of hands) {
            // CỬ CHỈ GIƠ 3 NGÓN TAY ĐỂ MỞ MIC:
            // 1. Đếm đúng 3 ngón tay đang duỗi
            const isCountThree = hand.extendedFingersCount === 3;

            // 2. Kiểu 1: Ngón trỏ + ngón giữa + ngón áp út duỗi (Scout 3-finger salute, ngón út & cái gập)
            const isIndexMiddleRing = Boolean(
              hand.isIndexExtended &&
              hand.isMiddleExtended &&
              hand.isRingExtended &&
              !hand.isPinkyExtended,
            );

            // 3. Kiểu 2: Ngón cái + ngón trỏ + ngón giữa duỗi (Kiểu đếm 1-2-3 quen thuộc của người Việt)
            const isThumbIndexMiddle = Boolean(
              hand.isThumbExtended &&
              hand.isIndexExtended &&
              hand.isMiddleExtended &&
              !hand.isPinkyExtended,
            );

            // 4. Kiểu 3: 3 ngón bất kỳ nhưng có ngón trỏ hoặc ngón giữa
            const isFlexibleThree =
              hand.extendedFingersCount === 3 &&
              (hand.isIndexExtended || hand.isMiddleExtended);

            if (
              isCountThree ||
              isIndexMiddleRing ||
              isThumbIndexMiddle ||
              isFlexibleThree
            ) {
              isThreeFingersGesture = true;
              break;
            }
          }

          if (isThreeFingersGesture) {
            if (!isGestureListeningRef.current) {
              // Giữ cử chỉ 3 ngón tay khoảng 120ms để bắt đầu thu âm
              if (now - gestureHoldTimerRef.current > 120) {
                isGestureListeningRef.current = true;
                setIsOpen(true);
                startVoiceRecognition();
              }
            }
          } else {
            gestureHoldTimerRef.current = now;
            if (isGestureListeningRef.current) {
              // Người dùng hạ 3 ngón tay xuống: TỰ ĐỘNG GỬI CÂU HỎI NGAY LẬP TỨC!
              isGestureListeningRef.current = false;
              stopVoiceRecognitionAndSend();
            }
          }
        }
      }

      animId = requestAnimationFrame(checkHandGesture);
    };

    animId = requestAnimationFrame(checkHandGesture);
    return () => cancelAnimationFrame(animId);
  }, [handStateRef, startVoiceRecognition, stopVoiceRecognitionAndSend]);

  return (
    <div
      ref={cardRef}
      className="lab-tutor"
      data-moving={moving}
      style={
        position
          ? { left: position.x, top: position.y, right: "auto", bottom: "auto" }
          : undefined
      }
    >
      {isOpen ? (
        <section
          className="lab-tutor-card"
          aria-label="Cô giáo Mai — trợ giảng AI"
        >
          <button
            className="lab-tutor-grip"
            {...handle}
            aria-label="Di chuyển cửa sổ cô giáo Mai. Kéo hoặc dùng phím mũi tên; Home để đặt lại."
            title="Kéo để di chuyển · Phím mũi tên để điều chỉnh"
          >
            <GripIcon className="w-4 h-3" /> Kéo để di chuyển
          </button>
          <header className="lab-tutor-header">
            <GraduationCap size={23} />
            <div>
              <h3>Cô giáo Mai</h3>
              <small>
                Trợ giảng AI ·{" "}
                {subject === "physics"
                  ? "Vật lý"
                  : subject === "chemistry"
                    ? "Hóa học"
                    : "Sinh học"}
              </small>
            </div>
            <button
              onClick={() => {
                if (voiceEnabled) stopAllSpeech();
                setVoiceEnabled(!voiceEnabled);
              }}
              aria-label={voiceEnabled ? "Tắt giọng đọc" : "Bật giọng đọc"}
            >
              {voiceEnabled ? <Volume2 size={15} /> : <VolumeX size={15} />}
            </button>
            <button
              onClick={() => setIsOpen(false)}
              aria-label="Thu gọn cô giáo Mai"
            >
              <X size={16} />
            </button>
          </header>
          <div className="lab-tutor-response" role="log" aria-live="polite">
            <p>
              {isThinking ? "Cô đang xem câu hỏi của em…" : teacherResponse}
            </p>
            {!isThinking && teacherResponse && (
              <button
                onClick={() =>
                  isPlayingAudio ? stopAllSpeech() : speakText(teacherResponse)
                }
              >
                <Play size={12} />
                {isPlayingAudio ? "Dừng giọng đọc" : "Nghe giải thích"}
              </button>
            )}
          </div>
          {isListening && (
            <p className="lab-tutor-listening" role="status">
              {transcript || "Đang lắng nghe… Thả nút để gửi."}
            </p>
          )}
          <div className="lab-tutor-compose">
            <button
              className="lab-tutor-mic"
              aria-pressed={isListening}
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                startVoiceRecognition();
              }}
              onPointerUp={stopVoiceRecognitionAndSend}
              onPointerCancel={stopVoiceRecognitionAndSend}
              onKeyDown={(e) => {
                if ((e.key === " " || e.key === "Enter") && !e.repeat) {
                  e.preventDefault();
                  startVoiceRecognition();
                }
              }}
              onKeyUp={(e) => {
                if (e.key === " " || e.key === "Enter") {
                  e.preventDefault();
                  stopVoiceRecognitionAndSend();
                }
              }}
              title="Giữ để nói, thả để gửi"
            >
              <MicIcon className="w-4 h-4" />
              {isListening ? "Đang nghe" : "Giữ nói"}
            </button>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleAskAITutor(inputQuery);
              }}
            >
              <input
                aria-label="Câu hỏi cho cô giáo Mai"
                placeholder="Hỏi về thí nghiệm…"
                value={inputQuery}
                onChange={(e) => setInputQuery(e.target.value)}
                disabled={isThinking}
              />
              <button
                type="submit"
                aria-label="Gửi câu hỏi"
                disabled={!inputQuery.trim() || isThinking}
              >
                <Send size={15} />
              </button>
            </form>
          </div>
          <footer className="lab-tutor-footer">
            <span>Có thể dùng 3 ngón tay để hỏi khi bật camera.</span>
            {onToggle3DTeacher && onTeacherMessageChange && (
              <button onClick={onToggle3DTeacher}>
                {show3DTeacher ? "Ẩn nhân vật" : "Hiện nhân vật"}
              </button>
            )}
          </footer>
        </section>
      ) : (
        <button className="lab-tutor-launcher" onClick={() => setIsOpen(true)}>
          <GraduationCap size={18} /> Hỏi cô Mai
        </button>
      )}
    </div>
  );
}
