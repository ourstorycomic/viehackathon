"use client";
import { useEffect, useState, type MutableRefObject } from "react";
import type { HandState } from "@/lib/handTracking";
import { labCommandSign, type LabSign } from "@/lib/labGestures";
import "./HandGestureGuide.css";

type GuideSign = LabSign | "phone" | "fist" | "shaka";
export function SymbolDrawing({ sign }: { sign: GuideSign }) {
  if (sign === "phone")
    return (
      <svg viewBox="0 0 76 76" aria-hidden="true">
        <rect
          x="23"
          y="8"
          width="32"
          height="58"
          rx="5"
          fill="#f5f7f2"
          stroke="#426852"
          strokeWidth="2"
        />
        <path
          d="M31 16h16M35 59h8M11 45V28m-4 6 4-7 4 7"
          stroke="#426852"
          fill="none"
          strokeWidth="2"
        />
      </svg>
    );
  const fingers =
    sign === "fist"
      ? [false, false, false, false]
      : sign === "pinky" || sign === "shaka"
        ? [false, false, false, true]
        : sign === "point"
          ? [true, false, false, false]
          : sign === "victory"
            ? [true, true, false, false]
            : [true, true, true, true];
  return (
    <svg viewBox="0 0 76 76" aria-hidden="true">
      <g
        fill="#e1b997"
        stroke="#755c47"
        strokeWidth="1.5"
        strokeLinejoin="round"
      >
        <path
          d={
            sign === "fist"
              ? "M23 64V42Q23 35 29 35H55Q59 35 59 41V48Q58 56 49 60V65Z"
              : "M23 64V47L14 36Q11 31 15 29Q18 27 22 33L26 38V35H58V48Q58 56 49 60V65Z"
          }
        />
        {fingers.map((open, i) => (
          <rect
            key={i}
            x={26 + i * 8}
            y={open ? [17, 9, 14, 23][i] : 33}
            width="8"
            height={open ? 43 - [17, 9, 14, 23][i] : 13}
            rx="4"
          />
        ))}
        <path d="M29 48q12-5 23 1" fill="none" />
      </g>
    </svg>
  );
}
export default function HandGestureGuide({
  hand,
  active,
  subject = "chemistry",
}: {
  hand: MutableRefObject<HandState>;
  active: boolean;
  subject?: "chemistry" | "physics" | "biology";
}) {
  const [sign, setSign] = useState<GuideSign>("neutral");
  const [detected, setDetected] = useState(false);
  useEffect(() => {
    const timer = setInterval(() => {
      setDetected(hand.current.detected);
      if (subject === "biology") {
        const h = hand.current.rightHand?.detected
          ? hand.current.rightHand
          : hand.current.leftHand?.detected
            ? hand.current.leftHand
            : hand.current;
        setSign(
          !h?.detected
            ? "neutral"
            : h.isIndexExtended &&
                h.isMiddleExtended &&
                !h.isRingExtended &&
                !h.isPinkyExtended
              ? "victory"
              : h.isPinkyExtended &&
                  h.isThumbExtended &&
                  !h.isIndexExtended &&
                  !h.isMiddleExtended
                ? "shaka"
                : h.isIndexExtended &&
                    !h.isMiddleExtended &&
                    !h.isRingExtended &&
                    !h.isPinkyExtended
                  ? "point"
                  : !h.isIndexExtended &&
                      !h.isMiddleExtended &&
                      !h.isRingExtended &&
                      !h.isPinkyExtended &&
                      (h.gesture === "GRAB" ||
                        h.gripStrength > 0.48 ||
                        h.extendedFingersCount <= 1)
                    ? "fist"
                    : "neutral",
        );
      } else setSign(labCommandSign(hand.current));
    }, 150);
    return () => clearInterval(timer);
  }, [hand, subject]);
  const physics = subject === "physics";
  const rows: { sign: GuideSign; title: string; detail: string }[] =
    subject === "biology"
      ? [
          {
            sign: "fist",
            title: "Nắm tay · xoay mô hình",
            detail:
              "Gập bốn ngón. Di chuyển bàn tay sang trái, phải, lên hoặc xuống để xoay góc quan sát. Xòe tay để dừng.",
          },
          {
            sign: "victory",
            title: "Hai ngón V · phóng to",
            detail:
              "Duỗi ngón trỏ và ngón giữa, gập hai ngón còn lại. Giữ ký hiệu để tiến gần; hạ tay khi đạt kích thước mong muốn.",
          },
          {
            sign: "shaka",
            title: "Ngón cái + ngón út · thu nhỏ",
            detail:
              "Duỗi ngón cái và ngón út, gập ba ngón giữa. Giữ ký hiệu để lùi xa; hạ tay để dừng.",
          },
          {
            sign: "point",
            title: "Ngón trỏ · xem cấu trúc",
            detail:
              "Chỉ duỗi ngón trỏ. Đưa con trỏ tới bào quan hoặc bộ phận cơ thể và giữ yên khoảng 0,7 giây để mở chú giải.",
          },
        ]
      : [
          {
            sign: "pinky",
            title: physics
              ? "Ngón út · đổi thí nghiệm"
              : "Ngón út · mở / đóng tủ",
            detail:
              "Chỉ giơ ngón út, gập ba ngón còn lại. Giữ 0,7 giây; hạ tay trước lần ra lệnh tiếp theo.",
          },
          {
            sign: "point",
            title: "Ngón trỏ · trỏ và chọn",
            detail:
              "Chỉ giơ ngón trỏ. Đưa con trỏ lên mục cần chọn và giữ yên 1 giây; vòng tiến trình cho biết lúc xác nhận.",
          },
          {
            sign: "victory",
            title: physics
              ? "Hai ngón V · chạy / tạm dừng"
              : "Hai ngón · cuộn danh mục",
            detail: physics
              ? "Giơ ngón trỏ và ngón giữa, giữ 0,7 giây. Với bài đo tĩnh, ký hiệu này ghi một số đo."
              : "Giơ ngón trỏ và ngón giữa; đưa lên vùng trên hoặc dưới danh mục để cuộn. Đưa về giữa để dừng.",
          },
          physics
            ? {
                sign: "palm",
                title: "Xòe tay · tạm dừng",
                detail:
                  "Xòe đủ bốn ngón, giữ 0,7 giây để dừng mô phỏng. Ký hiệu tay không kéo thiết bị.",
              }
            : {
                sign: "phone",
                title: "Điện thoại · cầm và di chuyển bình",
                detail:
                  "Ghép điện thoại để nâng, di chuyển và nghiêng bình. Camera tay chỉ ra lệnh cho giao diện; không cầm, kéo hoặc tự rót.",
              },
        ];
  const label = rows.find((row) => row.sign === sign)?.title;
  return (
    <section className="gesture-guide" aria-label="Bảng ký hiệu tay">
      <h3>Ký hiệu tay · lệnh điều khiển</h3>
      <p className="gesture-live-status" role="status">
        {!active
          ? "Camera đang tắt · xem ký hiệu trước khi bật"
          : !detected
            ? "Đưa cả bàn tay vào khung camera"
            : label
              ? `Đang nhận: ${label}`
              : "Đã thấy tay · hãy tạo một ký hiệu rõ ràng"}
      </p>
      <ol>
        {rows.map((row, i) => (
          <li key={row.sign} className={sign === row.sign ? "is-current" : ""}>
            <SymbolDrawing sign={row.sign} />
            <div>
              <strong>
                <span>0{i + 1}</span> {row.title}
              </strong>
              <p>{row.detail}</p>
            </div>
          </li>
        ))}
      </ol>
      <p className="gesture-note">
        {subject === "biology"
          ? "Xoay và thu phóng hoạt động trong lúc giữ ký hiệu. Xòe tay hoặc hạ tay để dừng. "
          : "Mỗi lần giữ ký hiệu chỉ ra một lệnh. Hạ tay rồi giơ lại để lặp. "}
        Đủ ánh sáng và giữ trọn các đầu ngón trong camera.
      </p>
    </section>
  );
}
