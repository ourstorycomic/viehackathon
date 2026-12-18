"use client";

import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
  type MutableRefObject,
} from "react";
import {
  AlertCircle,
  Camera,
  ChevronDown,
  ChevronUp,
  Hand,
  X,
} from "lucide-react";
import type {
  HandLandmarker,
  HandLandmarkerResult,
} from "@mediapipe/tasks-vision";
import {
  createHandState,
  updateMultiHandState,
  type HandState,
} from "@/lib/handTracking";
import HandGestureGuide from "./HandGestureGuide";
import {
  PHONE_MARKER_ID,
  markerSample,
  phoneMarkerTracker,
} from "@/lib/phoneTracking";

interface Lab3DHandTrackerProps {
  handStateRef: MutableRefObject<HandState>;
  showPreview?: boolean;
  autoStart?: boolean;
  onActiveChange?: (active: boolean) => void;
  subject?: "chemistry" | "physics" | "biology";
  showGestureGuide?: boolean;
}
const CONNECTIONS = [
  [0, 1],
  [1, 2],
  [2, 3],
  [3, 4],
  [0, 5],
  [5, 6],
  [6, 7],
  [7, 8],
  [0, 9],
  [9, 10],
  [10, 11],
  [11, 12],
  [0, 13],
  [13, 14],
  [14, 15],
  [15, 16],
  [0, 17],
  [17, 18],
  [18, 19],
  [19, 20],
  [5, 9],
  [9, 13],
  [13, 17],
];
function cameraError(error: unknown): string {
  const name = (error as { name?: string })?.name;
  if (name === "NotAllowedError" || name === "PermissionDeniedError")
    return "Camera chưa được cho phép. Cấp quyền camera cho trang này rồi thử lại.";
  if (name === "NotFoundError" || name === "DevicesNotFoundError")
    return "Không tìm thấy webcam. Kết nối camera rồi thử lại.";
  if (name === "NotReadableError")
    return "Camera đang được ứng dụng khác sử dụng. Đóng ứng dụng đó rồi thử lại.";
  if (name === "OverconstrainedError")
    return "Camera không hỗ trợ cấu hình này. Hãy thử một webcam khác.";
  return "Chưa tải được bộ nhận diện. Kiểm tra kết nối mạng rồi thử lại.";
}
export default function Lab3DHandTracker({
  handStateRef,
  showPreview = true,
  autoStart = false,
  onActiveChange,
  subject = "chemistry",
  showGestureGuide = false,
}: Lab3DHandTrackerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const markerDetector = useRef<InstanceType<
    (typeof import("js-aruco2"))["AR"]["Detector"]
  > | null>(null);
  const markerCanvas = useRef<HTMLCanvasElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const modelRef = useRef<HandLandmarker | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const frameRef = useRef(0);
  const generationRef = useRef(0);
  const mountedRef = useRef(false);
  const startingRef = useRef(false);
  const cameraSubject = useRef(subject);
  const [status, setStatus] = useState<"off" | "loading" | "active" | "error">(
    "off",
  );
  const [error, setError] = useState("");
  const [label, setLabel] = useState("Camera đang tắt");
  const [minimized, setMinimized] = useState(true);
  const [fps, setFps] = useState(0);
  useEffect(() => {
    onActiveChange?.(status === "active");
  }, [status, onActiveChange]);
  useEffect(() => () => onActiveChange?.(false), [onActiveChange]);

  const release = useCallback(() => {
    generationRef.current++;
    startingRef.current = false;
    phoneMarkerTracker.clear();
    cancelAnimationFrame(frameRef.current);
    streamRef.current?.getTracks().forEach((track) => {
      track.onended = null;
      track.stop();
    });
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    modelRef.current?.close();
    modelRef.current = null;
    Object.assign(handStateRef.current, createHandState());
    const context = canvasRef.current?.getContext("2d");
    if (context && canvasRef.current)
      context.clearRect(
        0,
        0,
        canvasRef.current.width,
        canvasRef.current.height,
      );
  }, [handStateRef]);
  const stop = useCallback(() => {
    release();
    if (mountedRef.current) {
      setStatus("off");
      setError("");
      setLabel("Camera đang tắt");
      setFps(0);
    }
  }, [release]);
  const draw = useCallback((results: HandLandmarkerResult) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (let h = 0; h < results.landmarks.length; h++) {
      const landmarks = results.landmarks[h];
      const color = h === 0 ? "#6ee7b7" : "#93c5fd";
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      for (const [a, b] of CONNECTIONS) {
        ctx.beginPath();
        ctx.moveTo(
          landmarks[a].x * canvas.width,
          landmarks[a].y * canvas.height,
        );
        ctx.lineTo(
          landmarks[b].x * canvas.width,
          landmarks[b].y * canvas.height,
        );
        ctx.stroke();
      }
      for (let i = 0; i < landmarks.length; i++) {
        const lm = landmarks[i];
        ctx.beginPath();
        ctx.arc(
          lm.x * canvas.width,
          lm.y * canvas.height,
          [4, 8, 12, 16, 20].includes(i) ? 4 : 2,
          0,
          Math.PI * 2,
        );
        ctx.fillStyle = color;
        ctx.fill();
      }
    }
  }, []);
  const start = useCallback(async () => {
    if (startingRef.current || streamRef.current) return;
    if (!navigator.mediaDevices?.getUserMedia) {
      setError(
        "Camera cần HTTPS hoặc localhost. Hãy mở trang qua kết nối bảo mật.",
      );
      setStatus("error");
      return;
    }
    startingRef.current = true;
    const generation = ++generationRef.current;
    const valid = () =>
      mountedRef.current && generation === generationRef.current;
    setMinimized(false);
    setStatus("loading");
    setError("");
    setLabel("Đang chuẩn bị camera...");
    try {
      // Ask for the camera before downloading the model so denied access is handled promptly.
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: {
          width: { ideal: 640 },
          height: { ideal: 480 },
          facingMode: "user",
          frameRate: { ideal: 30, max: 30 },
        },
      });
      if (!valid()) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      streamRef.current = stream;
      stream.getVideoTracks().forEach((track) => {
        track.onended = () => {
          if (!valid()) return;
          release();
          if (mountedRef.current) {
            setError("Kết nối camera đã ngắt. Kiểm tra webcam rồi thử lại.");
            setStatus("error");
          }
        };
      });
      const video = videoRef.current;
      if (!video) throw new Error("Video preview is not mounted");
      video.srcObject = stream;
      const { AR } = await import("js-aruco2");
      markerDetector.current = new AR.Detector({ dictionaryName: "ARUCO" });
      markerCanvas.current = document.createElement("canvas");
      markerCanvas.current.width = 320;
      markerCanvas.current.height = 240;
      await video.play();
      if (!valid()) return;
      if (canvasRef.current && video.videoWidth && video.videoHeight) {
        canvasRef.current.width = video.videoWidth;
        canvasRef.current.height = video.videoHeight;
      }
      // Optical phone tracking runs immediately from the local marker decoder.
      // Loading the separate hand-sign model must not block camera motion.
      const modelDelay = setTimeout(() => {
        if (valid() && !modelRef.current)
          setError(
            "Ký hiệu tay đang tải chậm. Camera vẫn có thể theo dõi dấu trên điện thoại.",
          );
      }, 12000);
      void (async () => {
        const { HandLandmarker, FilesetResolver } = await import(
          "@mediapipe/tasks-vision"
        );
        const files = await FilesetResolver.forVisionTasks(
          "/hand-tracking/wasm",
        );
        if (!valid()) return;
        const model = await HandLandmarker.createFromOptions(files, {
          baseOptions: {
            modelAssetPath: "/hand-tracking/hand_landmarker.task",
            delegate: "CPU",
          },
          runningMode: "VIDEO",
          numHands: 2,
          minHandDetectionConfidence: 0.65,
          minHandPresenceConfidence: 0.65,
          minTrackingConfidence: 0.65,
        });
        if (!valid()) {
          model.close();
          return;
        }
        modelRef.current = model;
        if (valid()) setError("");
      })()
        .catch(() => {
          if (valid())
            setError(
              "Chưa tải được bộ nhận ký hiệu. Camera theo dõi điện thoại vẫn hoạt động; kiểm tra mạng rồi bật lại camera để thử ký hiệu.",
            );
        })
        .finally(() => clearTimeout(modelDelay));
      startingRef.current = false;
      setStatus("active");
      setLabel("Đưa bàn tay vào khung hình");
      let lastVideoTime = -1,
        lastFrameTime = performance.now(),
        lastLabelTime = 0,
        frameCount = 0,
        fpsTime = performance.now(),
        failures = 0;
      const detect = () => {
        if (!valid()) return;
        const now = performance.now();
        if (document.hidden) {
          Object.assign(handStateRef.current, createHandState());
          frameRef.current = requestAnimationFrame(detect);
          return;
        }
        if (video.readyState >= 2 && video.currentTime !== lastVideoTime) {
          lastVideoTime = video.currentTime;
          lastFrameTime = now;
          try {
            const surface = markerCanvas.current;
            const markerContext = surface?.getContext("2d", {
              willReadFrequently: true,
            });
            if (surface && markerContext && markerDetector.current) {
              const height = Math.round(
                (320 * video.videoHeight) / video.videoWidth,
              );
              if (surface.height !== height) surface.height = height;
              markerContext.drawImage(video, 0, 0, 320, height);
              const markers = markerDetector.current.detect(
                markerContext.getImageData(0, 0, 320, surface.height),
              );
              const marker = markers.find(
                (item) =>
                  item.id === PHONE_MARKER_ID && item.hammingDistance === 0,
              );
              if (marker) {
                const sample = markerSample(
                  marker.corners,
                  320,
                  surface.height,
                  now,
                );
                if (sample) phoneMarkerTracker.observe(sample);
              }
            }
            const result = modelRef.current?.detectForVideo(video, now) || null;
            failures = 0;
            updateMultiHandState(handStateRef.current, result, now);
            if (result) draw(result);
            frameCount++;
            if (now - lastLabelTime > 250) {
              const hs = handStateRef.current;
              setLabel(
                hs.activeHandsCount
                  ? `${hs.activeHandsCount} tay · ${hs.isPinkyExtended && !hs.isIndexExtended && !hs.isMiddleExtended && !hs.isRingExtended ? "Ngón út · mở tủ" : hs.isIndexExtended && !hs.isMiddleExtended ? "Ngón trỏ · chọn mục" : hs.isIndexExtended && hs.isMiddleExtended && !hs.isRingExtended && !hs.isPinkyExtended ? "Hai ngón · lệnh / cuộn" : "Sẵn sàng nhận ký hiệu"}`
                  : phoneMarkerTracker.fresh(now)
                    ? "Đã thấy điện thoại · đang theo dõi vị trí"
                    : modelRef.current
                      ? "Đưa ký hiệu tay hoặc điện thoại vào khung"
                      : "Camera sẵn sàng theo dõi điện thoại · ký hiệu đang tải",
              );
              lastLabelTime = now;
            }
            if (now - fpsTime >= 1000) {
              setFps(Math.round((frameCount * 1000) / (now - fpsTime)));
              frameCount = 0;
              fpsTime = now;
            }
          } catch (inferenceError) {
            updateMultiHandState(handStateRef.current, null, now);
            if (++failures >= 5) {
              release();
              if (mountedRef.current) {
                setError(
                  "Bộ nhận diện bị gián đoạn. Bấm thử lại để kết nối camera.",
                );
                setStatus("error");
              }
              return;
            }
          }
        }
        if (now - lastFrameTime > 250) {
          updateMultiHandState(handStateRef.current, null, now);
          if (now - lastLabelTime > 250) {
            setLabel("Đang chờ khung hình camera...");
            setFps(0);
            lastLabelTime = now;
          }
        }
        if (now - lastFrameTime > 5000) {
          release();
          if (mountedRef.current) {
            setError(
              "Camera không còn gửi khung hình. Bấm thử lại để kết nối.",
            );
            setStatus("error");
          }
          return;
        }
        frameRef.current = requestAnimationFrame(detect);
      };
      frameRef.current = requestAnimationFrame(detect);
    } catch (caught) {
      if (!valid()) return;
      release();
      if (mountedRef.current) {
        setError(cameraError(caught));
        setStatus("error");
      }
    } finally {
      if (generation === generationRef.current) startingRef.current = false;
    }
  }, [draw, handStateRef, release]);
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      release();
    };
  }, [release]);
  useEffect(() => {
    const open = () => {
      void start();
    };
    window.addEventListener("open-phone-tracking-camera", open);
    return () => window.removeEventListener("open-phone-tracking-camera", open);
  }, [start]);
  useEffect(() => {
    if (autoStart) void start();
  }, [autoStart, start]);
  useEffect(() => {
    const hidden = () => { if (document.hidden) stop(); };
    window.addEventListener("pagehide",stop);
    window.addEventListener("lab-stop-camera",stop);
    document.addEventListener("visibilitychange",hidden);
    return () => { window.removeEventListener("pagehide",stop); window.removeEventListener("lab-stop-camera",stop); document.removeEventListener("visibilitychange",hidden); };
  },[stop]);
  useEffect(() => { if(cameraSubject.current!==subject){cameraSubject.current=subject;stop();} },[subject,stop]);
  return (
    <section
      className={`hand-controller ${minimized ? "hand-controller-minimized" : ""}`}
      aria-label="Điều khiển bằng cử chỉ tay"
    >
      <header>
        <span>
          <Hand size={16} />
          <strong>Điều khiển bằng tay</strong>
        </span>
        <div>
          {status === "active" && <span className="hand-fps">{fps} fps</span>}
          <button
            className="icon-button"
            aria-label={minimized ? "Mở camera" : "Thu gọn camera"}
            onClick={() => setMinimized(!minimized)}
          >
            {minimized ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </button>
        </div>
      </header>
      {/* Keep the video mounted while minimized. Unmounting loses srcObject and stops inference. */}
      <div className="hand-preview" hidden={minimized || !showPreview}>
        <video ref={videoRef} autoPlay muted playsInline />
        <canvas ref={canvasRef} width={640} height={480} />
        {status !== "active" && (
          <div className="hand-preview-placeholder">
            <Camera size={27} />
            <p>{status === "loading" ? label : "Tương tác bằng webcam"}</p>
            <small>
              {status === "loading"
                ? "Vui lòng chờ trong giây lát"
                : "Camera chỉ bật khi bạn yêu cầu"}
            </small>
          </div>
        )}
        {status === "active" && (
          <div className="hand-preview-label">
            <span className="status-dot" />
            {label}
          </div>
        )}
      </div>
      {!minimized && (
        <>
          {error && (
            <div className="hand-error" role="alert">
              <AlertCircle size={15} />
              <p>{error}</p>
            </div>
          )}
        </>
      )}
      <div className="hand-controller-actions">
        <button
          type="button"
          className={`ui-button ${status === "active" ? "" : "ui-button-primary"}`}
          onClick={status === "active" ? stop : () => void start()}
          disabled={status === "loading"}
        >
          {status === "loading" ? (
            <>
              <span className="hand-loading" /> Đang kết nối...
            </>
          ) : status === "active" ? (
            <>
              <X size={14} /> Tắt camera
            </>
          ) : (
            <>
              <Camera size={15} />
              {status === "error" ? "Thử lại camera" : "Bật camera"}
            </>
          )}
        </button>
        {status === "loading" && (
          <button className="ui-button ui-button-quiet" onClick={stop}>
            Hủy
          </button>
        )}
      </div>
      {showGestureGuide && (
        <HandGestureGuide
          hand={handStateRef}
          active={status === "active"}
          subject={subject}
        />
      )}
      {!minimized && (
        <p className="hand-privacy">
          Nhận diện trên thiết bị. Hình ảnh camera không được gửi đi.
        </p>
      )}
    </section>
  );
}
