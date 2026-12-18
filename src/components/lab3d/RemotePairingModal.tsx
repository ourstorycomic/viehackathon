"use client";

import React, { useState, useEffect, useRef } from "react";
import QRCode from "qrcode";
import "./DeviceMotionControlBar.css";
import { deviceSensors } from "@/lib/deviceSensors";
import { playLabSound } from "./ChemistryRealisticModels";
import { remoteSyncService } from "@/lib/remoteSyncService";
import {
  Smartphone,
  CheckCircle2,
  Copy,
  Check,
  Zap,
  Wifi,
  X,
  RefreshCw,
} from "lucide-react";

interface RemotePairingModalProps {
  isOpen: boolean;
  onClose: () => void;
  onPhoneConnected?: (deviceName: string) => void;
}

export default function RemotePairingModal({
  isOpen,
  onClose,
  onPhoneConnected,
}: RemotePairingModalProps) {
  const [roomId, setRoomId] = useState<string | null>(null);
  const [lanUrl, setLanUrl] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [connectedDevice, setConnectedDevice] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [copyHint, setCopyHint] = useState("");
  const linkInput = useRef<HTMLInputElement>(null);

  const eventSourceRef = useRef<EventSource | null>(null);
  const phoneConnectedNotifiedRef = useRef<boolean>(false);
  const autoCloseTimerRef = useRef<NodeJS.Timeout | null>(null);
  const phoneSessionRef = useRef<string | null>(null);
  const actionIds = useRef(new Set<string>());
  const qrCanvas = useRef<HTMLCanvasElement>(null);
  const createRoomRef = useRef<() => Promise<void>>(async () => {});
  const preparedAttempted = useRef(false);
  const creatingRoom = useRef(false);

  useEffect(() => {
    return () => {
      if (autoCloseTimerRef.current) clearTimeout(autoCloseTimerRef.current);
      eventSourceRef.current?.close();
      remoteSyncService.disconnectLaptop();
      deviceSensors.resetRemoteSession();
    };
  }, []);

  // Tạo mã phòng khi modal mở ra (giữ phòng cũ nếu đã tạo)
  useEffect(() => {
    if (isOpen && !roomId) {
      void createRoomRef.current();
    }
  }, [isOpen, roomId]);

  const handlePhoneConnected = (name: string) => {
    setConnectedDevice(name);
    if (!phoneConnectedNotifiedRef.current) {
      deviceSensors.resetRemoteSession();
      phoneConnectedNotifiedRef.current = true;
      window.dispatchEvent(new CustomEvent("lab-input-mode", { detail: { mode: "phone" } }));
      playLabSound("pick");
      if (onPhoneConnected) {
        onPhoneConnected(name);
      }
      // Tự động đóng modal sau 750ms để người dùng thấy xác nhận rồi quay về màn hình lab
      if (autoCloseTimerRef.current) clearTimeout(autoCloseTimerRef.current);
      autoCloseTimerRef.current = setTimeout(() => {
        onClose();
      }, 750);
    }
  };

  async function createRoom() {
    if (creatingRoom.current) return;
    creatingRoom.current = true;
    setLoading(true);
    setConnectedDevice(null);
    phoneConnectedNotifiedRef.current = false;

    try {
      let prepared: { roomId: string; url: string } | null = null;
      if (!preparedAttempted.current) {
        preparedAttempted.current = true;
        try {
          const setup = await (
            await fetch("/api/remote/room", { cache: "no-store" })
          ).json();
          prepared = setup.phoneTest || null;
        } catch {
          /* Ordinary Wi-Fi pairing remains available without a prepared HTTPS session. */
        }
      }
      if (prepared) {
        const res = await fetch(`/api/remote/room?roomId=${prepared.roomId}`, {
          cache: "no-store",
        });
        if (res.ok) {
          phoneSessionRef.current = null;
          actionIds.current.clear();
          deviceSensors.resetRemoteSession();
          setRoomId(prepared.roomId);
          setLanUrl(prepared.url);
          startListeningToPhone(prepared.roomId);
          return;
        }
      }
      const res = await fetch("/api/remote/room", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "create" }),
      });
      const data = await res.json();

      if (data.success && data.room) {
        const id = data.room.roomId;
        phoneSessionRef.current = null;
        actionIds.current.clear();
        deviceSensors.resetRemoteSession();
        setRoomId(id);

        let currentHost = "";
        if (typeof window !== "undefined") {
          const isLocalhost =
            window.location.hostname === "localhost" ||
            window.location.hostname === "127.0.0.1";
          const isValidLan =
            data.lanIp &&
            (data.lanIp.startsWith("192.168.") ||
              data.lanIp.startsWith("10.") ||
              /^172\.(1[6-9]|2[0-9]|3[0-1])\./.test(data.lanIp));

          // Chỉ dùng LAN IP khi đang chạy local và có IP hợp lệ để điện thoại cùng Wi-Fi vào được
          if (isLocalhost && isValidLan) {
            currentHost = `${window.location.protocol}//${data.lanIp}:${window.location.port || "3000"}`;
          } else {
            // Trên Vercel hoặc domain online, luôn dùng chính xác domain của web
            currentHost = window.location.origin;
          }
        } else {
          currentHost = data.baseUrl || "";
        }

        const targetUrl = `${currentHost}/remote?room=${id}`;
        setLanUrl(targetUrl);

        // Mở kết nối thời gian thực: Ưu tiên Supabase Realtime Broadcast + fallback SSE
        startListeningToPhone(id);
      }
    } catch (e) {
      console.error("Lỗi tạo phòng ghép nối:", e);
    } finally {
      creatingRoom.current = false;
      setLoading(false);
    }
  }
  createRoomRef.current = createRoom;

  const handlePhoneAction = (action: any) => {
    if (action?.origin !== "phone") return;
    const key = action.id || `${action.type}:${action.timestamp}`;
    if (actionIds.current.has(key)) return;
    actionIds.current.add(key);
    if (actionIds.current.size > 100)
      actionIds.current.delete(actionIds.current.values().next().value!);
    if (action.type === "shake") deviceSensors.simulateShake();
    else if (action.type === "take_control")
      window.dispatchEvent(new CustomEvent("lab-input-mode", { detail: { mode: "phone" } }));
    else if (action.type === "clean")
      window.dispatchEvent(new CustomEvent("clean-workbench"));
    else if (action.type === "select_chemical")
      window.dispatchEvent(
        new CustomEvent("remote-select-chemical", { detail: action }),
      );
  };

  const startListeningToPhone = (id: string) => {
    // 1. Kênh chính: Supabase Realtime Broadcast (WebSockets < 20ms, chạy ngầm liên tục cả khi đóng popup)
    remoteSyncService.listenOnLaptop(id, {
      onPhoneConnected: (name) => {
        handlePhoneConnected(name);
      },
      onMotion: (motion) => {
        deviceSensors.updateRemoteData(motion);
      },
      onAction: handlePhoneAction,
    });

    // 2. Kênh phụ: SSE fallback
    if (eventSourceRef.current) {
      eventSourceRef.current.close();
    }

    try {
      const sse = new EventSource(`/api/remote/stream?roomId=${id}`);
      eventSourceRef.current = sse;

      sse.onmessage = (event) => {
        try {
          const room = JSON.parse(event.data);
          if (
            room.phoneSessionId &&
            phoneSessionRef.current !== room.phoneSessionId
          ) {
            phoneSessionRef.current = room.phoneSessionId;
            deviceSensors.resetRemoteSession();
          }
          if (room.phoneConnected && !phoneConnectedNotifiedRef.current) {
            const name = room.phoneDeviceName || "Điện thoại";
            handlePhoneConnected(name);
          }

          if (
            room.sensorData?.sequence !== undefined &&
            Date.now() - room.sensorData.lastUpdated < 650
          ) {
            deviceSensors.updateRemoteData(room.sensorData);
          }

          for (const action of room.actions || []) handlePhoneAction(action);
        } catch (e) {
          // ignore
        }
      };
    } catch (e) {
      // ignore
    }
  };

  const handleCopyLink = async () => {
    if (!lanUrl) return;
    try {
      if (!navigator.clipboard?.writeText)
        throw new Error("Clipboard unavailable on HTTP");
      await navigator.clipboard.writeText(lanUrl);
      setCopied(true);
      setCopyHint("");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      linkInput.current?.focus();
      linkInput.current?.select();
      setCopyHint(
        "Liên kết đã được chọn. Nhấn Ctrl+C hoặc giữ vào ô để sao chép.",
      );
    }
  };

  useEffect(() => {
    if (isOpen && lanUrl && qrCanvas.current)
      void QRCode.toCanvas(qrCanvas.current, lanUrl, {
        width: 192,
        margin: 2,
        errorCorrectionLevel: "M",
      }).catch(() => {});
  }, [isOpen, lanUrl]);
  if (!isOpen) return null;

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-[120] bg-slate-900/25 backdrop-blur-sm flex items-center justify-center p-4 select-none animate-in fade-in duration-150"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Kết nối điện thoại"
        className="pairing-card bg-white border border-slate-200 rounded-xl w-full p-5 max-h-[88vh] overflow-y-auto scrollbar-thin scrollbar-thumb-slate-700 shadow-xl text-slate-800 ring-1 ring-white/10 relative"
      >
        {/* Nút đóng */}
        <button
          onClick={onClose}
          aria-label="Đóng kết nối điện thoại"
          className="absolute top-4 right-4 w-8 h-8 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-900 flex items-center justify-center transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Tiêu đề */}
        <div className="flex items-center gap-3 pb-4 border-b border-slate-200">
          <div className="w-10 h-10 rounded-2xl bg-emerald-700 flex items-center justify-center text-white shadow-lg shadow-emerald-500/25">
            <Smartphone className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-slate-800">
              Kết nối điện thoại
            </h2>
            <p className="text-xs text-slate-600">
              Mở bộ điều khiển trên điện thoại của bạn.
            </p>
          </div>
        </div>

        <ol className="pairing-instructions">
          <li>
            <b>1</b>
            <span>
              <strong>
                {lanUrl.startsWith("https:")
                  ? "Giữ phòng lab này mở trên máy tính"
                  : "Máy tính và điện thoại cùng Wi‑Fi"}
              </strong>
              <small>
                {lanUrl.startsWith("https:")
                  ? "Liên kết HTTPS thử nghiệm riêng, có thời hạn 30 phút."
                  : "Giữ phòng lab này mở trên máy tính."}
              </small>
            </span>
          </li>
          <li>
            <b>2</b>
            <span>
              <strong>Quét QR bằng Camera điện thoại</strong>
              <small>
                Mở liên kết bằng Safari trên iPhone hoặc Chrome trên Android.
              </small>
            </span>
          </li>
          <li>
            <b>3</b>
            <span>
              <strong>
                {lanUrl.startsWith("https:")
                  ? "Bật cảm biến và đặt hướng cầm"
                  : "Chọn “Theo dõi điện thoại bằng webcam”"}
              </strong>
              <small>
                {lanUrl.startsWith("https:")
                  ? "Cho phép truy cập chuyển động khi trình duyệt hỏi."
                  : "Bật webcam máy tính rồi hướng màn hình điện thoại về camera. Chế độ này dùng được trong Wi‑Fi qua HTTP."}
              </small>
            </span>
          </li>
        </ol>

        {/* Trạng thái kết nối */}
        <div className="my-4">
          {connectedDevice ? (
            <div className="p-4 rounded-2xl bg-emerald-50 border-2 border-emerald-400 text-emerald-800 flex items-center gap-3.5 shadow-xl shadow-emerald-500/10 animate-in fade-in zoom-in-95 duration-200">
              <div className="w-10 h-10 rounded-xl bg-emerald-500 text-white flex items-center justify-center shrink-0 shadow-lg shadow-emerald-500/30">
                <CheckCircle2 className="w-6 h-6 animate-pulse" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-emerald-800 flex items-center gap-2">
                  <span>Đã kết nối điện thoại</span>
                  <span className="text-xs text-emerald-800 font-mono font-medium truncate max-w-[140px]">
                    ({connectedDevice})
                  </span>
                </p>
                <p className="text-xs text-emerald-800 mt-0.5 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping shrink-0" />
                  <span>Đang tự động đóng mã QR để bạn làm thí nghiệm...</span>
                </p>
              </div>
            </div>
          ) : (
            <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs text-slate-600">
                <Wifi className="w-4 h-4 text-emerald-700 animate-pulse" />
                <span>Đang chờ điện thoại kết nối vào phòng...</span>
              </div>
              <button
                onClick={createRoom}
                disabled={loading}
                className="text-[11px] text-slate-600 hover:text-slate-900 flex items-center gap-1 transition-colors"
                title="Tạo mã PIN mới"
              >
                <RefreshCw
                  className={`w-3 h-3 ${loading ? "animate-spin" : ""}`}
                />
                <span>Đổi mã</span>
              </button>
            </div>
          )}
        </div>

        {/* Nội dung kết nối: Mã PIN 6 Chữ Số & Mã QR */}
        <div className="pairing-grid grid grid-cols-1 sm:grid-cols-2 gap-4 items-center bg-slate-50 p-4 rounded-2xl border border-slate-200 mb-4">
          {/* Cột 1: Mã PIN Lớn */}
          <div className="flex flex-col items-center justify-center text-center p-3 border-b sm:border-b-0 sm:border-r border-slate-200">
            <span className="text-[11px] text-slate-600 font-semibold mb-1 uppercase tracking-wider">
              Mã PIN Ghép Nối
            </span>
            <div className="pairing-pin font-semibold font-mono text-emerald-700 bg-white px-3 py-2 rounded-xl border border-emerald-500/40 shadow-inner my-1">
              {roomId ? `${roomId.slice(0, 3)} ${roomId.slice(3)}` : "------"}
            </div>
            <p className="text-[10px] text-slate-500 mt-1">
              Nhập mã này trên điện thoại tại trang <strong>/remote</strong>
            </p>
          </div>

          {/* Cột 2: Quét Mã QR (Chuẩn trắng đen ISO độ tương phản cao, camera bắt nét tức thì) */}
          <div className="flex flex-col items-center justify-center text-center">
            <span className="text-[11px] text-slate-600 font-bold mb-2 uppercase tracking-wider">
              Hoặc Quét Mã QR
            </span>
            {lanUrl ? (
              <div className="pairing-qr p-2 bg-white rounded-xl border border-slate-200">
                <canvas
                  ref={qrCanvas}
                  role="img"
                  aria-label="Mã QR kết nối điện thoại được tạo trên thiết bị"
                  className="w-36 h-36 sm:w-40 sm:h-40 object-contain rounded-md"
                />
              </div>
            ) : (
              <div className="w-36 h-36 bg-white rounded-2xl flex items-center justify-center text-slate-500 text-xs">
                Đang tạo QR...
              </div>
            )}
            <span className="text-[10px] text-emerald-700 font-semibold mt-2">
              Mở bằng trình duyệt để dùng đủ quyền cảm biến
            </span>
          </div>
        </div>

        {/* Link kết nối trực tiếp & Copy */}
        <div className="flex items-center gap-2 bg-slate-50 p-2 rounded-xl border border-slate-200 mb-5 text-xs">
          <input
            ref={linkInput}
            aria-label="Địa chỉ mở trên điện thoại"
            type="text"
            readOnly
            value={lanUrl}
            className="flex-1 bg-transparent px-2 text-slate-600 font-mono text-[11px] outline-none truncate"
          />
          <button
            onClick={handleCopyLink}
            className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 active:scale-95 text-slate-700 hover:text-slate-900 rounded-lg font-bold text-[11px] transition-all flex items-center gap-1.5 shrink-0"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-700" />
                <span className="text-emerald-700">Đã chép</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Sao chép link</span>
              </>
            )}
          </button>
        </div>
        {copyHint && (
          <p className="pairing-copy-hint" role="status">
            {copyHint}
          </p>
        )}

        <details className="pairing-help">
          <summary>Điện thoại không mở được liên kết?</summary>
          <p>
            Không nhập 127.0.0.1 hoặc localhost trên điện thoại: đó là địa chỉ
            riêng của chính điện thoại. Dùng đúng địa chỉ trong ô phía trên,
            cùng Wi‑Fi với máy tính. Nếu vẫn không vào được, kiểm tra Wi‑Fi
            khách có chặn thiết bị hoặc Windows có chặn cổng 3000 không.
          </p>
        </details>
        <p className="pairing-control-note">
          Webcam theo dõi dấu trên màn hình điện thoại để nâng và di chuyển
          bình. Giữ nút cho phép rồi nghiêng về phía cốc; thả nút để dừng.
        </p>
        {/* Nút đóng / hoàn tất */}
        <button
          onClick={onClose}
          aria-label="Đóng kết nối điện thoại"
          className="w-full py-3 rounded-2xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs shadow-lg shadow-emerald-500/25 active:scale-95 transition-all flex items-center justify-center gap-2"
        >
          <span>
            {connectedDevice
              ? "Bắt đầu làm thí nghiệm"
              : "Đóng cửa sổ (Chạy ngầm)"}
          </span>
        </button>
      </div>
    </div>
  );
}
