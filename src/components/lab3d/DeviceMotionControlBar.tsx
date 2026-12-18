"use client";

import React, { useEffect, useState } from "react";
import { Smartphone, CheckCircle2 } from "lucide-react";
import RemotePairingModal from "./RemotePairingModal";
import "./DeviceMotionControlBar.css";

interface Props {
  subject: "chemistry" | "physics" | "biology";
  onShake?: () => void;
  onPourTrigger?: () => void;
  className?: string;
}
export default function DeviceMotionControlBar({
  subject,
  className = "",
}: Props) {
  const [pairing, setPairing] = useState(false),
    [device, setDevice] = useState("");
  useEffect(() => {
    const open = () => {
      window.dispatchEvent(new CustomEvent("lab-input-mode", { detail: { mode: "phone" } }));
      setPairing(true);
    };
    window.addEventListener("open-remote-pairing", open);
    return () => window.removeEventListener("open-remote-pairing", open);
  }, []);
  return (
    <div className={`device-control-bar ${className}`}>
      <button className="device-pair-button" onClick={() => {
        window.dispatchEvent(new CustomEvent("lab-input-mode", { detail: { mode: "phone" } }));
        setPairing(true);
      }}>
        <Smartphone size={17} />{" "}
        {device ? "Xem kết nối điện thoại" : "Ghép điện thoại"}
      </button>
      <button
        className="device-pair-button"
        style={{ marginTop: 8 }}
        onClick={() =>
          window.dispatchEvent(new CustomEvent("open-phone-tracking-camera"))
        }
      >
        Bật webcam theo dõi điện thoại
      </button>
      {device && (
        <p className="device-connected">
          <CheckCircle2 size={14} /> Đã ghép: {device}
        </p>
      )}
      <ol className="device-steps">
        <li>Quét QR hoặc nhập mã 6 số trên điện thoại.</li>
        <li>
          Trên điện thoại, chọn cảm biến góc + bảng vị trí (HTTPS), hoặc bảng chạm nếu đang dùng HTTP.
        </li>
        <li>
          {subject === "chemistry"
            ? "Bấm Đưa lọ tới vị trí rót, nghiêng điện thoại về cốc rồi giữ Cho phép rót. Muốn nâng bình theo vị trí điện thoại, chọn chế độ webcam và hướng màn hình có dấu về camera."
            : "Chuyển động nghiêng được gửi đến bàn đang mở. Bật quyền điều khiển trong bảng thiết lập của bài nếu có."}
        </li>
      </ol>
      <p className="device-note">
        Đã ghép nối chưa có nghĩa cảm biến đã bật. Kiểm tra góc hiển thị trên điện thoại trước khi rót. Tắt camera nhận diện tay vẫn dùng được chuột, bàn phím và cảm biến góc điện thoại.
      </p>
      <RemotePairingModal
        isOpen={pairing}
        onClose={() => setPairing(false)}
        onPhoneConnected={setDevice}
      />
    </div>
  );
}
