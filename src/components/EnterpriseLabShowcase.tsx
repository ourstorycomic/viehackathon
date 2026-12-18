"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  MoveUpRight,
  Pause,
  Play,
  RotateCcw,
  VolumeX,
} from "lucide-react";
import type { LabTab, Organelle } from "./home/LabStage";
import { lensImage } from "@/lib/physics";
import { showcaseChemistry } from "@/lib/homeExperiment";

const LabStage = dynamic(() => import("./home/LabStage"), {
  ssr: false,
  loading: () => (
    <div className="stage-loading">
      <span />
      <p>Chuẩn bị bàn thực hành…</p>
    </div>
  ),
});
const TABS: {
  id: LabTab;
  label: string;
  number: string;
  title: string;
  description: string;
  href: string;
}[] = [
  {
    id: "chemistry",
    label: "Hóa học",
    number: "01",
    title: "Một giọt. Một thay đổi.",
    description:
      "Rót đồng(II) sunfat vào dung dịch kiềm và quan sát kết tủa xanh xuất hiện.",
    href: "/lab",
  },
  {
    id: "physics",
    label: "Vật lý",
    number: "02",
    title: "Nhìn thấy đường đi của ánh sáng.",
    description:
      "Dịch chuyển vật qua tiêu điểm. Quan sát ảnh thật, ảnh ảo và độ phóng đại.",
    href: "/physics",
  },
  {
    id: "biology",
    label: "Sinh học",
    number: "03",
    title: "Một thế giới trong từng tế bào.",
    description:
      "Xoay mô hình, chọn bào quan và tìm hiểu vai trò của từng cấu trúc.",
    href: "/biology",
  },
  {
    id: "3d",
    label: "Điện thoại",
    number: "04",
    title: "Nghiêng điện thoại. Rót hóa chất.",
    description:
      "Thử góc nghiêng trong mô hình, rồi kết nối điện thoại tại phòng lab để thao tác thật.",
    href: "/lab/3d",
  },
];
const ORGANELLES: Record<
  Organelle,
  { name: string; caption: string; color: string }
> = {
  nucleus: {
    name: "Nhân tế bào",
    caption: "Chứa vật chất di truyền và điều phối hoạt động của tế bào.",
    color: "#a5727d",
  },
  chloroplast: {
    name: "Lục lạp",
    caption:
      "Chuyển năng lượng ánh sáng thành năng lượng hóa học qua quang hợp.",
    color: "#63804e",
  },
  mitochondria: {
    name: "Ti thể",
    caption:
      "Thực hiện hô hấp tế bào, tạo ATP cung cấp năng lượng cho hoạt động sống.",
    color: "#c78152",
  },
  vacuole: {
    name: "Không bào",
    caption:
      "Dự trữ nước và các chất hòa tan, góp phần duy trì sức trương tế bào.",
    color: "#8eafa9",
  },
};

export default function EnterpriseLabShowcase() {
  const [subject, setSubject] = useState<LabTab>("chemistry");
  const [progress, setProgress] = useState(0);
  const [running, setRunning] = useState(false);
  const [motion, setMotion] = useState(true);
  const [visible, setVisible] = useState(false);
  const [ready, setReady] = useState(false);
  const stageReady = useCallback(() => setReady(true), []);
  const [concentration, setConcentration] = useState(1);
  const [distance, setDistance] = useState(24);
  const [selected, setSelected] = useState<Organelle>("nucleus");
  const [phoneTilt, setPhoneTilt] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const current = useRef(0);
  const info = TABS.find((tab) => tab.id === subject)!;
  const chemistry = showcaseChemistry(progress, concentration);
  const optics = lensImage(12, distance, 5);
  useEffect(() => {
    const preference = matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => {
      setMotion(!preference.matches);
    };
    update();
    preference.addEventListener("change", update);
    const observer = new IntersectionObserver(
      ([entry]) => setVisible(entry.isIntersecting),
      { threshold: 0.4 },
    );
    if (root.current) observer.observe(root.current);
    return () => {
      observer.disconnect();
      preference.removeEventListener("change", update);
    };
  }, []);
  useEffect(() => {
    if (!running || !visible || !motion) return;
    let frame = 0,
      last = performance.now();
    const tick = (now: number) => {
      current.current = Math.min(
        1,
        current.current + Math.min((now - last) / 1000, 0.06) / 6,
      );
      last = now;
      setProgress(current.current);
      if (current.current < 1) frame = requestAnimationFrame(tick);
      else setRunning(false);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [running, visible, motion]);
  const reset = () => {
    current.current = 0;
    setProgress(0);
    setRunning(false);
  };
  const run = () => {
    if (running) {
      setRunning(false);
      return;
    }
    if (current.current >= 1) {
      current.current = 0;
      setProgress(0);
    }
    setMotion(true);
    setRunning(true);
  };
  const changeSubject = (value: LabTab) => {
    setSubject(value);
    reset();
  };
  const status =
    progress >= 1
      ? "Phản ứng kết thúc"
      : !running && progress > 0
        ? "Đã tạm dừng"
        : chemistry.pouring
          ? "Đang rót dung dịch"
          : running
            ? "Di chuyển bình"
            : "Sẵn sàng thực hành";
  return (
    <div className="home-experiment" id="trai-nghiem" ref={root}>
      <div className="experiment-topline">
        <span>
          <i /> Thử ngay tại đây
        </span>
        <span>Không cần đăng nhập</span>
      </div>
      <div
        className="experiment-tabs"
        role="tablist"
        aria-label="Chọn trải nghiệm khoa học"
      >
        {TABS.map((tab) => (
          <button
            key={tab.id}
            id={`experience-${tab.id}`}
            role="tab"
            aria-selected={subject === tab.id}
            aria-controls="experience-panel"
            tabIndex={subject === tab.id ? 0 : -1}
            onKeyDown={(event) => {
              const index = TABS.findIndex((tab) => tab.id === subject);
              if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
                event.preventDefault();
                const next =
                  TABS[
                    (index +
                      (event.key === "ArrowRight" ? 1 : -1) +
                      TABS.length) %
                      TABS.length
                  ];
                changeSubject(next.id);
                document.getElementById(`experience-${next.id}`)?.focus();
              }
            }}
            onClick={() => changeSubject(tab.id)}
          >
            <span>{tab.number}</span>
            {tab.label}
          </button>
        ))}
      </div>
      <ol className="experiment-guide" aria-label="Cách dùng mô phỏng">
        <li>
          <b>1</b>Chọn môn học
        </li>
        <li>
          <b>2</b>Thử điều khiển
        </li>
        <li>
          <b>3</b>Xem kết quả
        </li>
      </ol>
      <div
        id="experience-panel"
        role="tabpanel"
        aria-labelledby={`experience-${subject}`}
      >
        <div
          className="experiment-stage"
          aria-label={`Mô hình tương tác ${info.label}`}
        >
          <div className="stage-coordinate" aria-hidden="true">
            Y<br />│<br />
            └── X
          </div>
          <LabStage
            subject={subject}
            progress={progress}
            concentration={concentration}
            distance={distance}
            selected={selected}
            onSelect={setSelected}
            phoneTilt={phoneTilt}
            motion={motion && visible}
            onReady={stageReady}
          />
          <div className="stage-interaction">
            <MoveUpRight size={12} /> Kéo để xoay mô hình
          </div>
          <button
            className="stage-motion"
            onClick={() => {
              setMotion(!motion);
              if (motion) setRunning(false);
            }}
            aria-label={motion ? "Tắt chuyển động" : "Bật chuyển động"}
            title={motion ? "Tắt chuyển động" : "Bật chuyển động"}
          >
            {motion ? <Pause size={13} /> : <Play size={13} />}
          </button>
          <span className="stage-specimen">
            {subject === "chemistry"
              ? "CuSO₄ / NaOH"
              : subject === "physics"
                ? "THẤU KÍNH HỘI TỤ"
                : subject === "biology"
                  ? "TẾ BÀO THỰC VẬT · MÔ HÌNH"
                  : "CẢM BIẾN GÓC NGHIÊNG"}
          </span>
        </div>
        <div className="experiment-workpad" key={subject}>
          <div className="workpad-heading">
            <span className="experiment-index">{info.number}</span>
            <div>
              <h2>{info.title}</h2>
              <p>{info.description}</p>
            </div>
          </div>
          {(subject === "chemistry" || subject === "3d") && (
            <>
              <div className="experiment-readouts">
                <div>
                  <span>Dung dịch trong cốc</span>
                  <strong>
                    {chemistry.volume.toFixed(0)}
                    <small>mL</small>
                  </strong>
                </div>
                <div>
                  <span>Kết tủa Cu(OH)₂</span>
                  <strong>
                    {chemistry.precipitateGrams.toFixed(2)}
                    <small>g</small>
                  </strong>
                </div>
                <div
                  className="reaction-indicator"
                  role="status"
                  aria-live="polite"
                >
                  <i className={progress >= 1 ? "complete" : ""} />
                  <span>
                    {subject === "3d" && phoneTilt <= 20
                      ? "Nghiêng trên 20° để rót"
                      : status}
                  </span>
                </div>
              </div>
              <div className="experiment-controls">
                <button
                  className="experiment-run"
                  onClick={run}
                  disabled={!ready || (subject === "3d" && phoneTilt <= 20)}
                >
                  {running ? (
                    <Pause size={14} />
                  ) : progress >= 1 ? (
                    <RotateCcw size={14} />
                  ) : (
                    <Play size={14} />
                  )}
                  {!ready
                    ? "Đang chuẩn bị…"
                    : running
                      ? "Tạm dừng"
                      : progress >= 1
                        ? "Thực hiện lại"
                        : progress > 0
                          ? "Tiếp tục"
                          : "Chạy thử"}
                </button>
                <label className="experiment-range">
                  <span>
                    {subject === "3d" ? "Góc nghiêng" : "Nồng độ CuSO₄"}
                    <b>
                      {subject === "3d"
                        ? `${phoneTilt}°`
                        : `${concentration.toFixed(1)} M`}
                    </b>
                  </span>
                  <input
                    aria-label={
                      subject === "3d"
                        ? "Góc nghiêng điện thoại minh họa"
                        : "Nồng độ đồng sunfat"
                    }
                    type="range"
                    min={subject === "3d" ? 0 : 0.2}
                    max={subject === "3d" ? 60 : 1}
                    step={subject === "3d" ? 1 : 0.2}
                    value={subject === "3d" ? phoneTilt : concentration}
                    onChange={(event) => {
                      if (subject === "3d") {
                        const value = Number(event.target.value);
                        setPhoneTilt(value);
                        if (value <= 20) setRunning(false);
                      } else {
                        setConcentration(Number(event.target.value));
                        reset();
                      }
                    }}
                  />
                </label>
                <button
                  className="experiment-reset"
                  onClick={reset}
                  aria-label="Đặt lại thí nghiệm"
                  title="Đặt lại"
                >
                  <RotateCcw size={15} />
                </button>
              </div>
              {subject === "chemistry" && (
                <p className="experiment-equation">
                  CuSO₄ + 2NaOH <span>→</span> Cu(OH)₂↓ + Na₂SO₄
                </p>
              )}
              {subject === "3d" && (
                <p className="experiment-footnote">
                  Mô hình thử góc nghiêng.{" "}
                  <Link href="/remote">
                    Kết nối điện thoại thật <ArrowRight size={12} />
                  </Link>
                </p>
              )}
            </>
          )}
          {subject === "physics" && (
            <>
              <div className="experiment-readouts">
                <div>
                  <span>Tiêu cự f</span>
                  <strong>
                    12<small>cm</small>
                  </strong>
                </div>
                <div>
                  <span>Khoảng cách ảnh d′</span>
                  <strong>
                    {optics.atFocus ? "∞" : optics.distance.toFixed(1)}
                    <small>{optics.atFocus ? "" : "cm"}</small>
                  </strong>
                </div>
                <div className="reaction-indicator">
                  <i />
                  <span>
                    {optics.atFocus
                      ? "Ảnh ở vô cực"
                      : optics.virtual
                        ? "Ảnh ảo · cùng chiều"
                        : "Ảnh thật · ngược chiều"}
                  </span>
                </div>
              </div>
              <label className="experiment-range optics-range">
                <span>
                  Khoảng cách từ vật đến thấu kính<b>{distance} cm</b>
                </span>
                <input
                  aria-label="Khoảng cách vật trong mô hình thấu kính"
                  type="range"
                  min="6"
                  max="48"
                  step="1"
                  value={distance}
                  onChange={(event) => setDistance(Number(event.target.value))}
                />
              </label>
              <p className="experiment-equation">
                1/f = 1/d + 1/d′ <span>·</span> k = −d′/d
              </p>
            </>
          )}
          {subject === "biology" && (
            <>
              <div className="organelle-selector">
                {(Object.keys(ORGANELLES) as Organelle[]).map((key) => (
                  <button
                    key={key}
                    aria-pressed={selected === key}
                    onClick={() => setSelected(key)}
                  >
                    <i style={{ background: ORGANELLES[key].color }} />
                    {ORGANELLES[key].name}
                    {selected === key && <Check size={12} />}
                  </button>
                ))}
              </div>
              <p className="organelle-caption">
                <strong>{ORGANELLES[selected].name}.</strong>{" "}
                {ORGANELLES[selected].caption}
              </p>
            </>
          )}
          <div className="experiment-bottomline">
            <span>
              <VolumeX size={12} /> Không cần camera để dùng thử
            </span>
            <Link href={info.href}>
              Mở phòng thực hành <ArrowRight size={13} />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
