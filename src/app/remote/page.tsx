"use client";
import {
  WorkspaceGuide,
  GuideButton,
} from "@/components/workspace/GuideProvider";
import { guides } from "@/lib/guideCatalog";

import React, {
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { useDeviceSensors } from "@/hooks/useDeviceSensors";
import { deviceSensors } from "@/lib/deviceSensors";
import {
  localRemoteTransport,
  remoteSyncService,
  type RemoteActionPayload,
} from "@/lib/remoteSyncService";
import { PHONE_SIGNAL_TIMEOUT } from "@/lib/phoneControl";
import { phoneControllerPacket, phoneHttpDue, phoneNetworkReady, PHONE_SEND_INTERVAL, PHONE_UI_INTERVAL } from "@/lib/phoneController";
import {
  Smartphone,
  RotateCcw,
  ArrowRight,
  Hand,
  X,
  CheckCircle2,
} from "lucide-react";
import "../home-fonts.css";
import "./remote.css";

const CHEMICALS = [
  { id: "cuso4", name: "Đồng(II) sunfat", formula: "CuSO4", color: "#1686b5" },
  { id: "hcl", name: "Axit clohiđric", formula: "HCl", color: "#e0f2fe" },
  { id: "naoh", name: "Natri hiđroxit", formula: "NaOH", color: "#e0f2fe" },
  {
    id: "phenolphthalein",
    name: "Phenolphthalein",
    formula: "C20H14O4",
    color: "#e0f2fe",
  },
  { id: "feso4", name: "Sắt(II) sunfat", formula: "FeSO4", color: "#86b99a" },
  { id: "h2o", name: "Nước cất", formula: "H2O", color: "#e0f2fe" },
];
const sessionId = () =>
  globalThis.crypto?.randomUUID?.() ?? `phone-${Date.now()}-${Math.random()}`;

function RemoteController() {
  const params = useSearchParams(),
    initialRoom = params.get("room") || "";
  const httpOnly = params.get("transport") === "http";
  const [pin, setPin] = useState(initialRoom),
    [room, setRoom] = useState("");
  const [connecting, setConnecting] = useState(false),
    [error, setError] = useState("");
  const [mode, setMode] = useState<"setup" | "sensor" | "touch">("setup");
  const [trackingMode, setTrackingMode] = useState<
    "touch" | "camera" | "inertial"
  >("touch");
  const [trackingEpoch, setTrackingEpoch] = useState(() => sessionId());
  const [armed, setArmed] = useState(false),
    [touch, setTouch] = useState({ x: 0, y: 0 });
  const [manualRoll, setManualRoll] = useState(0),
    [, setClock] = useState(Date.now());
  const network = useRef({ latency: null as number | null, at: 0 });
  const lastHttp = useRef(-Infinity);
  const httpBusy = useRef(false);
  const [feedback, setFeedback] = useState({
    cameraTracked: false,
    bottleFill: 0,
    beakerFill: 0,
    chemicalName: "Đang chờ bàn thực hành",
    chemicalFormula: "",
    liquidColor: "#1686b5",
    controlHint: "",
    inputMode: "phone",
    pourStage: "calibrate",
    at: 0,
  });
  const sensors = useDeviceSensors(PHONE_UI_INTERVAL);
  const sender = useRef<ReturnType<
    typeof remoteSyncService.connectFromPhone
  > | null>(null);
  const stream = useRef<EventSource | null>(null),
    session = useRef(""),
    sequence = useRef(0);
  const joining = useRef(false),
    attempted = useRef(false),
    lastAction = useRef(0);
  // `clock` schedules stale-signal checks. Its previous tick must not be used as
  // "now": a new sensor sample can be newer than that tick and falsely disarm the phone.
  const now = Date.now();
  const networkLatency = network.current.latency;
  const networkReady = phoneNetworkReady(networkLatency, network.current.at, now);
  const feedbackFresh = now - feedback.at < 1500;
  const controls = useRef({ mode, trackingMode, trackingEpoch, touch, manualRoll, armed });
  controls.current = { mode, trackingMode, trackingEpoch, touch, manualRoll, armed };
  const preview = phoneControllerPacket({ ...controls.current, sensor: sensors, networkReady, now });
  const ready = preview.calibrated;
  const { roll, pitch } = preview;

  const receive = useCallback((action: RemoteActionPayload) => {
    if (action.origin !== "laptop" || action.timestamp <= lastAction.current)
      return;
    lastAction.current = action.timestamp;
    if (action.type === "state") {
      setFeedback({
        cameraTracked: action.cameraTracked === true,
        bottleFill: action.bottleFill ?? 0,
        beakerFill: action.beakerFill ?? 0,
        chemicalName: action.chemicalName || "Lọ rỗng",
        chemicalFormula: action.chemicalFormula || "",
        liquidColor: action.liquidColor || "#1686b5",
        controlHint: action.controlHint || "",
        inputMode: action.inputMode || "phone",
        pourStage: action.pourStage || "calibrate",
        at: Date.now(),
      });
    } else if (action.type === "clean" || action.type === "select_chemical")
      setArmed(false);
  }, []);

  const connect = useCallback(
    async (value: string) => {
      if (joining.current) return;
      if (!/^\d{6}$/.test(value)) {
        setError("Nhập đủ 6 chữ số trên máy tính.");
        return;
      }
      joining.current = true;
      setConnecting(true);
      setError("");
      const nextSession = sessionId();
      try {
        const response = await fetch("/api/remote/room", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "join",
            roomId: value,
            sessionId: nextSession,
            deviceName: /iPhone|iPad/i.test(navigator.userAgent)
              ? "iPhone / iPad"
              : /Android/i.test(navigator.userAgent)
                ? "Android"
                : "Bộ điều khiển trình duyệt",
          }),
        });
        if (!response.ok)
          throw new Error(
            "Mã phòng không tồn tại hoặc đã hết hạn. Mở lại mã trên máy tính.",
          );
        session.current = nextSession;
        sequence.current = 0;
        network.current = { latency: null, at: 0 };
        lastHttp.current = -Infinity;
        // Laptop and phone clocks can differ; deduplicate within the laptop's timeline.
        lastAction.current = 0;
        sender.current?.disconnect();
        stream.current?.close();
        if (!httpOnly && !localRemoteTransport())
          sender.current = remoteSyncService.connectFromPhone(
            value,
            /iPhone/i.test(navigator.userAgent) ? "iPhone" : "Điện thoại",
            { onLaptopAction: receive },
          );
        if (!httpOnly) {
          const sse = new EventSource(`/api/remote/stream?roomId=${value}`);
          sse.onmessage = (event) => {
            try {
              const state = JSON.parse(event.data);
              for (const action of state.actions || []) receive(action);
            } catch {
              /* malformed packet */
            }
          };
          stream.current = sse;
        }
        setRoom(value);
        setArmed(false);
      } catch (e) {
        setError(
          e instanceof Error ? e.message : "Chưa kết nối được với máy tính.",
        );
      } finally {
        joining.current = false;
        setConnecting(false);
      }
    },
    [receive, httpOnly],
  );

  useEffect(() => {
    if (initialRoom && !attempted.current) {
      attempted.current = true;
      void connect(initialRoom);
    }
  }, [initialRoom, connect]);
  useEffect(() => {
    const timer = setInterval(() => setClock(Date.now()), 100);
    return () => clearInterval(timer);
  }, []);

  const sendSnapshot = useCallback(
    (stop = false, forceHttp = false) => {
      if (!room) return;
      const now = Date.now();
      const live = phoneControllerPacket({ ...controls.current, sensor: deviceSensors.getData(),
        networkReady: phoneNetworkReady(network.current.latency, network.current.at, now), now });
      const packet = {
        ...live,
        pourArmed: !stop && !document.hidden && live.pourArmed,
        calibrated: !document.hidden && live.calibrated,
        sessionId: session.current,
        sequence: ++sequence.current,
        sentAt: Date.now(),
      };
      sender.current?.sendMotion(packet);
      if ((forceHttp || stop || phoneHttpDue(now, lastHttp.current, Boolean(sender.current))) && (!httpBusy.current || stop)) {
        lastHttp.current = now;
        if (!stop) httpBusy.current = true;
        const started = performance.now();
        const controller = new AbortController();
        const budget = !stop
          ? setTimeout(() => controller.abort(), PHONE_SIGNAL_TIMEOUT)
          : null;
        void fetch("/api/remote/sync", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ roomId: room, sensorData: packet }),
          keepalive: stop,
          signal: controller.signal,
        })
          .then(async (response) => {
            const data = await response.json();
            const elapsed = performance.now() - started;
            if (!response.ok || elapsed > PHONE_SIGNAL_TIMEOUT) {
              network.current = { latency: Infinity, at: Date.now() };
              return;
            }
            network.current = { latency: elapsed, at: Date.now() };
            for (const action of data.actions || []) receive(action);
          })
          .catch(() => {
            network.current = { latency: Infinity, at: Date.now() };
          })
          .finally(() => {
            if (budget) clearTimeout(budget);
            if (!stop) httpBusy.current = false;
          });
      }
    },
    [room, receive],
  );
  useEffect(() => {
    if (!room) return;
    const timer = setInterval(() => sendSnapshot(), PHONE_SEND_INTERVAL);
    const stop = () => {
      setArmed(false);
      sendSnapshot(true);
    };
    const hidden = () => {
      if (document.hidden) stop();
    };
    window.addEventListener("blur", stop);
    window.addEventListener("pagehide", stop);
    window.addEventListener("orientationchange", stop);
    document.addEventListener("visibilitychange", hidden);
    return () => {
      clearInterval(timer);
      sendSnapshot(true);
      window.removeEventListener("blur", stop);
      window.removeEventListener("pagehide", stop);
      window.removeEventListener("orientationchange", stop);
      document.removeEventListener("visibilitychange", hidden);
    };
  }, [room, sendSnapshot]);
  // The release packet must bypass periodic throttling.
  useEffect(() => {
    sendSnapshot(!armed, true);
  }, [armed, sendSnapshot]);
  useEffect(() => {
    if (!ready || !feedbackFresh) setArmed(false);
  }, [ready, feedbackFresh]);
  useEffect(
    () => () => {
      sender.current?.disconnect();
      stream.current?.close();
      deviceSensors.stopListening();
    },
    [],
  );

  const action = (payload: Omit<RemoteActionPayload, "timestamp">) => {
    setArmed(false);
    const next = {
      ...payload,
      origin: "phone" as const,
      id: sessionId(),
      timestamp: Date.now(),
    };
    sender.current?.sendAction(next);
    void fetch("/api/remote/sync", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ roomId: room, action: next }),
    });
  };
  const activate = async (positionMode: "touch" | "inertial" | "camera" = "touch") => {
    setArmed(false);
    setError("");
    if (await sensors.requestPermission()) {
      sensors.calibrateZero();
      setTrackingMode(positionMode);
      setTrackingEpoch(sessionId());
      setMode("sensor");
    } else setError(deviceSensors.getData().permissionError);
  };
  const pad = useRef<HTMLDivElement>(null);
  const movePad = (event: React.PointerEvent) => {
    if (
      !pad.current ||
      (!event.currentTarget.hasPointerCapture(event.pointerId) &&
        event.type !== "pointerdown")
    )
      return;
    const rect = pad.current.getBoundingClientRect();
    setTouch({
      x: Math.max(
        -1,
        Math.min(1, ((event.clientX - rect.left) / rect.width) * 2 - 1),
      ),
      y: Math.max(0, Math.min(1, 1 - (event.clientY - rect.top) / rect.height)),
    });
  };

  return (
    <main className="remote-page" data-controller-active={Boolean(room && mode !== "setup")}>
      <WorkspaceGuide
        guide={
          !room
            ? guides.remoteConnect
            : mode === "setup"
              ? guides.remoteSetup
              : guides.remoteControl
        }
      />
      <header className="remote-header">
        <a href="/">
          simlab<span>.</span>
        </a>
        <span>
          <Smartphone size={15} /> Điều khiển điện thoại
        </span>
        <GuideButton />
        {room && (
          <button
            onClick={() => {
              sendSnapshot(true);
              setRoom("");
              setMode("setup");
              sender.current?.disconnect();
              stream.current?.close();
            }}
            aria-label="Ngắt kết nối"
          >
            <X size={18} />
          </button>
        )}
      </header>
      {!room ? (
        <section className="remote-connect">
          <p className="remote-eyebrow">KẾT NỐI VỚI BÀN THỰC HÀNH</p>
          <h1>
            Điện thoại của bạn.
            <br />
            Một tay cầm cho phòng lab.
          </h1>
          <p>
            Trên máy tính, chọn <b>Điện thoại → Ghép điện thoại</b>. Nhập mã 6
            số hoặc quét QR để bắt đầu.
          </p>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              void connect(pin);
            }}
          >
            <label htmlFor="room-pin">Mã ghép nối</label>
            <input
              id="room-pin"
              inputMode="numeric"
              autoComplete="off"
              maxLength={6}
              value={pin}
              placeholder="000000"
              onChange={(event) =>
                setPin(event.target.value.replace(/\D/g, ""))
              }
            />
            <button
              className="remote-primary"
              disabled={connecting || pin.length !== 6}
            >
              {connecting ? (
                "Đang kết nối…"
              ) : (
                <>
                  Ghép điện thoại <ArrowRight size={16} />
                </>
              )}
            </button>
          </form>
          <ol>
            <li>Giữ điện thoại ở tư thế thoải mái.</li>
            <li>Cân bằng 0° để xác định tư thế ban đầu.</li>
            <li>Thử nghiêng trái/phải trước khi cho phép rót.</li>
          </ol>
        </section>
      ) : (
        <div className="remote-workspace" data-tracking-mode={trackingMode}>
          <div className="remote-connection">
            <span className={feedbackFresh ? "is-connected" : ""} /> Phòng{" "}
            <b>{room}</b>
            <small>
              {!networkReady
                ? networkLatency === null
                  ? "Đang kiểm tra độ trễ kết nối…"
                  : "Đường truyền chậm · đã khóa rót. Dùng kết nối Wi‑Fi hoặc HTTPS ổn định."
                : feedbackFresh
                  ? feedback.inputMode === "desktop" ? "Máy tính đang dùng chuột & bàn phím" : "Đã nối với bàn thực hành"
                  : "Đang chờ phản hồi từ máy tính…"}
            </small>
          </div>
          {mode === "setup" ? (
            <section className="remote-setup">
              <p className="remote-eyebrow">01 / CHỌN CÁCH ĐIỀU KHIỂN</p>
              <h1>Chọn cách điều khiển lọ.</h1>
              <p>
                Giữ điện thoại theo chiều dọc, hơi ngả về phía bạn. Bấm bật cảm
                biến rồi giữ yên để lấy mốc 0°.
              </p>
              <button
                className="remote-primary"
                onClick={() => {
                  void activate();
                }}
              >
                <Smartphone size={17} /> Nghiêng điện thoại + chọn vị trí trên màn hình
              </button>
              <small>Góc lọ theo góc điện thoại. Bảng chạm đặt vị trí lọ, không cần webcam.</small>
              <button
                className="remote-primary"
                onClick={() => {
                  setArmed(false);
                  setError("");
                  setTrackingMode("camera");
                  setTrackingEpoch(sessionId());
                  setMode("touch");
                }}
              >
                Nâng & di chuyển điện thoại bằng webcam
              </button>
              <button
                onClick={() => {
                  setMode("touch");
                  setTrackingMode("touch");
                  setManualRoll(0);
                  setArmed(false);
                }}
              >
                Dùng bảng chạm, không cần cảm biến
              </button>
              <p className="remote-note">
                Android Chrome và iPhone Safari cần HTTPS để đọc cảm biến. Nếu
                mở bằng địa chỉ HTTP trong Wi-Fi, hãy dùng bảng chạm hoặc bản
                web HTTPS.
              </p>
              <button onClick={() => void activate("inertial")}>
                Thử nâng bằng cảm biến gia tốc (có thể trôi vị trí)
              </button>
            </section>
          ) : (
            <>
              <div className="remote-mode-bar">
                <span>{trackingMode === "camera" ? "Webcam theo dõi vị trí" : trackingMode === "inertial" ? "Gia tốc + góc điện thoại" : mode === "sensor" ? "Góc điện thoại + bảng vị trí" : "Bảng chạm"}</span>
                <button onClick={() => { setArmed(false); setMode("setup"); }}>Đổi cách điều khiển</button>
              </div>
              {feedbackFresh && feedback.inputMode === "desktop" && (
                <div className="remote-warning" role="status">
                  Chuột đang giữ quyền điều khiển trên máy tính.
                  <button onClick={() => action({ type: "take_control" })}>Điều khiển bằng điện thoại</button>
                </div>
              )}
              {trackingMode === "camera" && (
                <section className="remote-marker-panel">
                  <h1>Nâng điện thoại · bình nâng theo</h1>
                  <p>
                    Hướng màn hình này về webcam máy tính. Giữ trọn dấu đen
                    trắng trong khung; nâng và di chuyển điện thoại. Không dùng
                    hình bàn tay để cầm bình.
                  </p>
                  <Image
                    unoptimized
                    src="/markers/phone-37.svg"
                    alt="Dấu nhận diện điện thoại số 37"
                    width="300"
                    height="300"
                    draggable={false}
                  />
                  <button
                    onClick={() => {
                      setArmed(false);
                      setTrackingEpoch(sessionId());
                    }}
                  >
                    Đặt lại vị trí chuẩn
                  </button>
                  <button onClick={() => void activate("camera")}>
                    Bật thêm cảm biến góc (HTTPS)
                  </button>
                  <small>
                    Mất dấu hoặc mất kết nối sẽ khóa rót. Camera đo chuyển động
                    tương đối; không phải tọa độ mét tuyệt đối.
                  </small>
                </section>
              )}
              {trackingMode === "inertial" && (
                <p className="remote-control-hint">
                  Vị trí từ cảm biến là ước lượng ngắn hạn, có thể trôi. Nhấn
                  Cân bằng trước mỗi lượt; dùng camera khi cần bình đi theo vị
                  trí rõ ràng.{" "}
                  {!sensors.linearMotionAvailable &&
                    "Chưa nhận gia tốc tuyến tính · chưa cho phép rót."}
                </p>
              )}
              <section className="remote-pose">
                <div className="remote-section-title">
                  <h1>
                    {mode === "sensor"
                      ? "Lọ theo góc điện thoại"
                      : "Điều khiển bằng bảng chạm"}
                  </h1>
                  <button
                    onClick={() => {
                      setArmed(false);
                      sensors.calibrateZero();
                      setTrackingEpoch(sessionId());
                      setManualRoll(0);
                    }}
                  >
                    <RotateCcw size={14} /> Cân bằng 0°
                  </button>
                </div>
                <div className="remote-pose-content">
                  <svg
                    viewBox="0 0 180 150"
                    role="img"
                    aria-label={`Lọ nghiêng ${Math.round(roll)} độ; góc âm sang trái, góc dương sang phải`}
                  >
                    <path d="M15 135H165" stroke="#ccd8ce" />
                    <g transform={`translate(90 82) rotate(${roll})`}>
                      <path
                        d="M-10-55H10V-36L27-21V44Q27 49 22 49H-22Q-27 49-27 44V-21L-10-36Z"
                        fill="#f2f8f7"
                        stroke="#78988e"
                        strokeWidth="2"
                      />
                      <path
                        d="M-25 4H25V43Q25 47 21 47H-21Q-25 47-25 43Z"
                        fill={feedback.liquidColor}
                        opacity=".7"
                      />
                      <rect
                        x="-20"
                        y="12"
                        width="40"
                        height="23"
                        rx="2"
                        fill="white"
                      />
                      <text
                        y="27"
                        textAnchor="middle"
                        fontSize="9"
                        fill="#244439"
                      >
                        {feedback.chemicalFormula || "Lọ"}
                      </text>
                    </g>
                  </svg>
                  <div>
                    <b>{Math.round(roll)}°</b>
                    <span>
                      {roll < -3
                        ? "Nghiêng trái"
                        : roll > 3
                          ? "Nghiêng phải"
                          : "Thẳng"}
                    </span>
                    <small>Trước/sau: {Math.round(pitch)}°</small>
                    <small>
                      {mode === "touch"
                        ? "Góc từ thanh trượt"
                        : ready
                          ? "Có dữ liệu cảm biến"
                          : "Chưa có tín hiệu cảm biến"}
                    </small>
                  </div>
                </div>
                {mode === "touch" && (
                  <label className="remote-angle">
                    Nghiêng trái / phải
                    <input
                      type="range"
                      min="-70"
                      max="70"
                      step="1"
                      value={manualRoll}
                      onChange={(event) =>
                        setManualRoll(Number(event.target.value))
                      }
                    />
                  </label>
                )}
                {mode === "sensor" && !ready && (
                  <p role="status" className="remote-warning">
                    Đang chờ cảm biến. Nếu không có tín hiệu,{" "}
                    <button
                      onClick={() => {
                        setMode("touch");
                        setTrackingMode("touch");
                        setArmed(false);
                      }}
                    >
                      chuyển sang bảng chạm
                    </button>
                    .
                  </p>
                )}
              </section>
              {trackingMode !== "camera" && <section className="remote-position">
                <div className="remote-section-title">
                  <h2>02 / Đưa lọ đến cốc</h2>
                  <button
                    onClick={() => {
                      setArmed(false);
                      setTouch({ x: 0, y: 0 });
                    }}
                  >
                    Đặt về đầu
                  </button>
                </div>
                <p>
                  {trackingMode === "inertial" ? "Bảng chạm đặt mốc vị trí; chuyển động nâng điện thoại cộng thêm vào mốc này." : "Kéo chấm để nâng và dịch lọ. Hoặc đặt lọ vào vị trí rót bằng nút bên dưới."}
                </p>
                <div
                  className="remote-touchpad"
                  ref={pad}
                  onPointerDown={(event) => {
                    event.currentTarget.setPointerCapture(event.pointerId);
                    movePad(event);
                  }}
                  onPointerMove={movePad}
                  onPointerUp={(event) => { if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId); }}
                  onPointerCancel={() => setArmed(false)}
                >
                  <span className="remote-pad-label">Nâng lên ↑</span>
                  <span
                    className="remote-pad-target"
                    style={{ left: "85.5%", top: "45%" }}
                  >
                    Cốc
                  </span>
                  <i
                    style={{
                      left: `${(touch.x + 1) * 50}%`,
                      top: `${(1 - touch.y) * 100}%`,
                    }}
                  />
                </div>
                <div className="remote-position-actions">
                  <button
                    onClick={() => {
                      setArmed(false);
                      setTouch({ x: 0.71, y: 0.55 });
                    }}
                  >
                    Đưa lọ tới vị trí rót
                  </button>
                  <small>Hoặc dùng phím mũi tên trên hai thanh dưới</small>
                </div>
                <label className="remote-angle">
                  Trái / phải
                  <input
                    aria-label="Di chuyển lọ trái phải"
                    type="range"
                    min="-1"
                    max="1"
                    step=".01"
                    value={touch.x}
                    onChange={(e) =>
                      setTouch((t) => ({ ...t, x: Number(e.target.value) }))
                    }
                  />
                </label>
                <label className="remote-angle">
                  Độ cao
                  <input
                    aria-label="Nâng hạ lọ"
                    type="range"
                    min="0"
                    max="1"
                    step=".01"
                    value={touch.y}
                    onChange={(e) =>
                      setTouch((t) => ({ ...t, y: Number(e.target.value) }))
                    }
                  />
                </label>
              </section>}
              <section className="remote-pour">
                <h2>03 / Giữ nút, nghiêng về phía cốc</h2>
                <p>
                  Thử nghiêng trái/phải: lọ phải đi đúng chiều. Khi miệng lọ ở
                  trên cốc, giữ nút bên dưới rồi nghiêng sang phải khoảng
                  30–65°. Thả nút để dừng ngay.
                </p>
                <div className="remote-pour-dock">
                <button
                  className={`remote-hold ${armed ? "is-armed" : ""}`}
                  disabled={
                    !ready ||
                    !feedbackFresh ||
                    feedback.inputMode === "desktop" ||
                    (trackingMode === "camera" && !feedback.cameraTracked)
                  }
                  onPointerDown={(event) => {
                    event.currentTarget.setPointerCapture(event.pointerId);
                    setArmed(true);
                  }}
                  onPointerUp={() => setArmed(false)}
                  onPointerCancel={() => setArmed(false)}
                  onLostPointerCapture={() => setArmed(false)}
                  onKeyDown={(event) => {
                    if (
                      (event.key === " " || event.key === "Enter") &&
                      !event.repeat
                    ) {
                      event.preventDefault();
                      setArmed(true);
                    }
                  }}
                  onKeyUp={(event) => {
                    if (event.key === " " || event.key === "Enter") {
                      event.preventDefault();
                      setArmed(false);
                    }
                  }}
                  onBlur={() => setArmed(false)}
                >
                  <Hand size={19} />{" "}
                  {armed
                    ? "Đang cho phép rót · thả để dừng"
                    : "Giữ để cho phép rót"}
                </button>
                <p className="remote-control-hint" role="status">
                  {!networkReady
                    ? "Chưa có kết nối đủ nhanh. Rót được khóa để tránh phản ứng trễ; không cần giữ thử nút."
                    : feedbackFresh
                      ? feedback.controlHint
                      : "Chưa có phản hồi mới · rót đã khóa"}
                </p>
                </div>
                <div className="remote-readings">
                  <div>
                    <span>Lọ trên máy tính</span>
                    <b>{Math.round(feedback.bottleFill * 100)}%</b>
                  </div>
                  <div>
                    <span>Cốc trên máy tính</span>
                    <b>{Math.round(feedback.beakerFill * 100)}%</b>
                  </div>
                </div>
                <small>Mức chứa mô hình, không phải thể tích mL.</small>
              </section>
              <details className="remote-chemicals">
                <summary>Đổi hóa chất & đặt lại bàn</summary>
                <p>{feedback.chemicalName}</p>
                <div>
                  {CHEMICALS.map((chemical) => (
                    <button
                      key={chemical.id}
                      onClick={() =>
                        action({
                          type: "select_chemical",
                          chemicalId: chemical.id,
                          chemicalName: chemical.name,
                          chemicalFormula: chemical.formula,
                          liquidColor: chemical.color,
                        })
                      }
                    >
                      {chemical.formula}
                      <small>{chemical.name}</small>
                    </button>
                  ))}
                </div>
                <button onClick={() => action({ type: "clean" })}>
                  <RotateCcw size={14} /> Làm sạch bàn và nạp lại lọ
                </button>
              </details>
            </>
          )}
        </div>
      )}
      {error && (
        <p className="remote-error" role="alert">
          {error}
        </p>
      )}
      <footer className="remote-footer">
        <CheckCircle2 size={14} /> Thả nút, đổi tab hoặc mất tín hiệu đều khóa
        rót.
      </footer>
    </main>
  );
}
export default function RemotePage() {
  return (
    <Suspense
      fallback={<main className="remote-page">Đang mở bộ điều khiển…</main>}
    >
      <RemoteController />
    </Suspense>
  );
}
