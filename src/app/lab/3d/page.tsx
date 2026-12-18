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
import dynamic from "next/dynamic";
import Link from "next/link";
import { LogoMark } from "@/components/Footer";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowUpRight,
  Atom,
  BookOpen,
  ChevronRight,
  Dna,
  FlaskConical,
  Hand,
  Search,
  Smartphone,
  X,
  GraduationCap,
  Grid2X2,
} from "lucide-react";
import { PHYSICS_LESSONS, type PhysicsId } from "@/lib/physicsStudio";
import { createHandState, type HandState } from "@/lib/handTracking";
import { HandDwell } from "@/lib/handDwell";
import { labChemicals } from "@/lib/chemicals";
import type { IndexTipInfo } from "@/components/lab3d/Lab3DFullHandModel";
import "@/app/home-fonts.css";
import "./studio.css";

export type LabSubject = "chemistry" | "physics" | "biology";
type Entry = {
  id: string;
  title: string;
  category: string;
  summary: string;
  subject: LabSubject;
};
const entries: Entry[] = [
  {
    id: "chemistry-free",
    title: "Bàn thực hành Hóa học",
    category: "Thực hành tự do",
    summary: "Chọn hóa chất, thao tác rót và kiểm chứng phản ứng.",
    subject: "chemistry",
  },
  ...PHYSICS_LESSONS.map((l) => ({ ...l, subject: "physics" as const })),
  {
    id: "cell",
    title: "Cấu trúc tế bào",
    category: "Sinh học tế bào",
    summary: "Khám phá tám mô hình tế bào và vai trò của các bào quan.",
    subject: "biology",
  },
  {
    id: "human",
    title: "Giải phẫu cơ thể người",
    category: "Giải phẫu",
    summary: "Quan sát theo từng hệ cơ quan và chọn cấu trúc để nghiên cứu.",
    subject: "biology",
  },
  {
    id: "organs",
    title: "Nghiên cứu cơ quan",
    category: "Giải phẫu",
    summary:
      "Xoay, phóng to và đọc cấu trúc của tim, não, phổi cùng các cơ quan.",
    subject: "biology",
  },
];
const subjects = {
  chemistry: { name: "Hóa học", icon: FlaskConical, route: "/lab" },
  physics: { name: "Vật lý", icon: Atom, route: "/physics" },
  biology: { name: "Sinh học", icon: Dna, route: "/biology" },
};
const Loading = () => (
  <div className="studio-loading">
    <span />
    <strong>Đang chuẩn bị bàn thực hành…</strong>
    <p>Mô hình và dụng cụ sẽ xuất hiện tại đây.</p>
  </div>
);
const Chemistry = dynamic(() => import("@/components/lab3d/Lab3DScene"), {
  ssr: false,
  loading: Loading,
});
const Physics = dynamic(() => import("@/components/lab3d/PhysicsWorkbench"), {
  ssr: false,
  loading: Loading,
});
const Biology = dynamic(() => import("@/components/BiologyBench"), {
  ssr: false,
  loading: Loading,
});
const HandTracker = dynamic(
  () => import("@/components/lab3d/Lab3DHandTracker"),
  { ssr: false },
);
const HandOverlay = dynamic(
  () => import("@/components/lab3d/Global3DHandOverlay"),
  { ssr: false },
);
const DeviceControls = dynamic(
  () => import("@/components/lab3d/DeviceMotionControlBar"),
  { ssr: false },
);

function Preview({ id }: { id: string }) {
  return (
    <svg
      className={`studio-preview preview-${id}`}
      viewBox="0 0 320 160"
      aria-hidden="true"
    >
      <ellipse cx="160" cy="137" rx="100" ry="7" fill="#284c3c" opacity=".06" />
      {id === "pendulum" ? (
        <g stroke="#63806a" strokeWidth="3" fill="none">
          <path d="M102 134V28H188M85 135h60" />
          <path d="M180 28l32 73" stroke="#8e998d" strokeWidth="1.5" />
          <circle cx="212" cy="104" r="15" fill="#baa778" stroke="#a59262" />
        </g>
      ) : id === "spring" ? (
        <g>
          <path d="M61 125h200M74 73v52" stroke="#7c8f7c" strokeWidth="5" />
          <path
            d="M74 96l9-10 10 20 10-20 10 20 10-20 10 20 10-20 10 10h20"
            fill="none"
            stroke="#98a59a"
            strokeWidth="2"
          />
          <rect x="173" y="79" width="49" height="37" rx="4" fill="#6c8c79" />
          <circle cx="185" cy="120" r="5" fill="#58695a" />
          <circle cx="212" cy="120" r="5" fill="#58695a" />
        </g>
      ) : id === "projectile" ? (
        <g>
          <path
            d="M60 130h204M71 121Q154-36 253 125"
            fill="none"
            stroke="#8b9f86"
            strokeWidth="2"
            strokeDasharray="4 5"
          />
          <circle cx="154" cy="50" r="9" fill="#b29c68" />
          <path d="M59 125l22-24" stroke="#587463" strokeWidth="12" />
        </g>
      ) : id === "incline" ? (
        <g>
          <path d="M68 130h196L80 42z" fill="#dbd5bd" stroke="#b8ad8e" />
          <rect
            x="119"
            y="64"
            width="38"
            height="28"
            rx="3"
            transform="rotate(26 119 64)"
            fill="#8b9879"
          />
        </g>
      ) : id === "collision" ? (
        <g>
          <path d="M52 128h218M52 119h218" stroke="#a7b5a9" strokeWidth="3" />
          <rect x="80" y="82" width="53" height="34" rx="4" fill="#648976" />
          <rect x="187" y="82" width="53" height="34" rx="4" fill="#b39e79" />
          {[90, 122, 198, 230].map((x) => (
            <circle key={x} cx={x} cy="117" r="5" fill="#556c5b" />
          ))}
          <path
            d="M141 98h29m-7-6 7 6-7 6"
            stroke="#738b77"
            strokeWidth="2"
            fill="none"
          />
        </g>
      ) : id === "circuit" ? (
        <g>
          <path
            d="M87 106V49h145v64H87"
            stroke="#769280"
            strokeWidth="3"
            fill="none"
          />
          <rect x="65" y="72" width="43" height="53" rx="5" fill="#657f6c" />
          <rect x="141" y="41" width="43" height="17" rx="5" fill="#c0ab7e" />
          <rect x="212" y="81" width="42" height="32" rx="3" fill="#a2b29f" />
          <text x="86" y="99" fontSize="11" textAnchor="middle" fill="#fff">
            6 V
          </text>
        </g>
      ) : id === "optics" || id === "refraction" ? (
        <g>
          <path d="M48 122h224" stroke="#acb8a9" strokeWidth="4" />
          <ellipse
            cx="161"
            cy="76"
            rx="12"
            ry="48"
            fill="#b8d1ca"
            stroke="#7b9b8c"
          />
          <path
            d="M63 40L161 40l101 69M63 40l199 75"
            stroke="#b09c6d"
            strokeWidth="1.5"
            fill="none"
          />
          <path
            d="M62 122V42m-5 7 5-7 5 7"
            stroke="#5f826c"
            strokeWidth="3"
            fill="none"
          />
        </g>
      ) : id === "waves" ? (
        <g>
          <path d="M64 128V45m192 83V45" stroke="#829681" strokeWidth="5" />
          <path
            d="M64 84q24-58 48 0t48 0 48 0 48 0"
            stroke="#63896e"
            strokeWidth="2.5"
            fill="none"
          />
          <path d="M48 132h224" stroke="#b9c4b4" strokeWidth="3" />
        </g>
      ) : id === "buoyancy" || id === "chemistry-free" ? (
        <g>
          <path
            d="M109 49v74q0 9 12 9h75q12 0 12-9V49"
            stroke="#8ca69a"
            strokeWidth="2.5"
            fill="#edf5ef"
          />
          <path
            d="M111 89v33q0 8 11 8h73q11 0 11-8V89"
            fill="#a8c8c3"
            opacity=".7"
          />
          <ellipse
            cx="159"
            cy="49"
            rx="50"
            ry="8"
            fill="none"
            stroke="#8ca69a"
            strokeWidth="2"
          />
          {id === "buoyancy" ? (
            <>
              <path d="M163 14v61" stroke="#758d7c" />
              <rect
                x="151"
                y="69"
                width="25"
                height="35"
                rx="2"
                fill="#a3aca0"
              />
            </>
          ) : (
            <>
              <path
                d="M71 40V26h26v15l9 12v75H59V53z"
                stroke="#809989"
                fill="#d9e8db"
              />
              <path d="M61 77h43v48H61z" fill="#769d96" opacity=".6" />
            </>
          )}
        </g>
      ) : (
        <g>
          <ellipse
            cx="160"
            cy="80"
            rx={id === "cell" ? 68 : 37}
            ry={id === "cell" ? 48 : 60}
            fill="#c7d9be"
            stroke="#83a07d"
            strokeWidth="2"
          />
          <ellipse cx="165" cy="77" rx="24" ry="21" fill="#b09d9c" />
          <ellipse cx="155" cy="76" rx="10" ry="9" fill="#8e7e88" />
          {[100, 123, 196, 212].map((x, i) => (
            <ellipse
              key={x}
              cx={x}
              cy={i % 2 ? 108 : 62}
              rx="12"
              ry="7"
              fill="#8cab7e"
              transform={`rotate(${i * 35} ${x} ${i % 2 ? 108 : 62})`}
            />
          ))}
        </g>
      )}
    </svg>
  );
}
function Studio() {
  const params = useSearchParams(),
    router = useRouter();
  const urlSubject = params.get("subject");
  const [subject, setSubject] = useState<LabSubject>(
    urlSubject === "physics" || urlSubject === "biology"
      ? urlSubject
      : "chemistry",
  );
  const valid = entries.find((e) => e.id === params.get("experiment"));
  const [selected, setSelected] = useState<Entry | null>(valid || null),
    [query, setQuery] = useState(""),
    [category, setCategory] = useState("Tất cả");
  const [tools, setTools] = useState<"hand" | "phone" | null>(null),
    [handActive, setHandActive] = useState(false),
    [swipe, setSwipe] = useState(false);
  const hand = useRef<HandState>(createHandState()),
    dwell = useRef(new HandDwell<HTMLElement>()),
    swipeState = useRef({ x: 0, t: 0, ready: false, cooldown: 0 });
  const [pointingFeedback,setPointingFeedback] = useState<{label:string;progress:number}|null>(null);
  const lastPointingUpdate = useRef(0);
  useEffect(() => {
    setTools(null);setHandActive(false);setPointingFeedback(null);dwell.current.reset();
    Object.assign(hand.current,createHandState());
  },[subject,selected?.id]);
  useEffect(() => {
    const value = entries.find((e) => e.id === params.get("experiment"));
    if (value) {
      setSubject(value.subject);
      setSelected(value);
    } else {
      setSelected(null);
      if (
        urlSubject === "physics" ||
        urlSubject === "biology" ||
        urlSubject === "chemistry"
      )
        setSubject(urlSubject);
    }
  }, [params, urlSubject]);
  const navigate = useCallback(
    (next: LabSubject, entry: Entry | null = null) => {
      setSubject(next);
      setSelected(entry);
      setQuery("");
      setCategory("Tất cả");
      const url = new URL(window.location.href);
      url.searchParams.set("subject", next);
      if (entry) url.searchParams.set("experiment", entry.id);
      else url.searchParams.delete("experiment");
      router.replace(`${url.pathname}${url.search}`, { scroll: false });
    },
    [router],
  );
  useEffect(() => {
    const openPhone = () => setTools("phone");
    const openCamera = () => setTools("hand");
    window.addEventListener("open-phone-tracking-camera", openCamera);
    window.addEventListener("open-remote-pairing", openPhone);
    return () => {
      window.removeEventListener("open-remote-pairing", openPhone);
      window.removeEventListener("open-phone-tracking-camera", openCamera);
    };
  }, []);
  useEffect(() => {
    const open = () => setSelected(null);
    window.addEventListener("open-experiment-picker", open);
    return () => window.removeEventListener("open-experiment-picker", open);
  }, []);
  const indexTip = useCallback(
    (tip: IndexTipInfo | null) => {
      if (!tip) {
        dwell.current.reset();
        setPointingFeedback(previous=>previous ? null : previous);
        return;
      }
      const detail = {
        screenX: tip.screenX,
        screenY: tip.screenY,
        normalizedX: tip.ndcX,
        normalizedY: tip.ndcY,
        isPointing: tip.isPointing,
      };
      window.dispatchEvent(new CustomEvent("hand-index-tip", { detail }));
      if (subject === "biology")
        window.dispatchEvent(new CustomEvent("bio-hand-point", { detail }));
      const now = performance.now(),
        el = tip.isPointing
          ? document
              .elementFromPoint(tip.screenX, tip.screenY)
              ?.closest<HTMLElement>("[data-hand-action]")
          : null;
      const selection=dwell.current.update(el||null,now);
      if(now-lastPointingUpdate.current>50){
        lastPointingUpdate.current=now;
        setPointingFeedback(el?{label:el.getAttribute("aria-label")||el.innerText.trim(),progress:selection.progress}:null);
      }
      if(selection.confirmed)el?.click();
    },
    [subject],
  );
  useEffect(() => {
    if (!swipe || selected || !handActive) return;
    let frame = 0;
    const tick = () => {
      const h = hand.current,
        now = performance.now(),
        ref = swipeState.current,
        x = h.landmarks[9]?.x ?? 0.5;
      if (h.detected && h.gesture === "OPEN") {
        if (
          ref.ready &&
          now - ref.t < 100 &&
          now > ref.cooldown &&
          Math.abs(x - ref.x) / (Math.max(1, now - ref.t) / 1000) > 2.2
        ) {
          const list: LabSubject[] = ["chemistry", "physics", "biology"];
          navigate(list[(list.indexOf(subject) + (x < ref.x ? 1 : 2)) % 3]);
          ref.cooldown = now + 2500;
        }
        ref.ready = true;
        ref.x = x;
        ref.t = now;
      } else ref.ready = false;
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [swipe, selected, handActive, subject, navigate]);
  const list = entries.filter((e) => e.subject === subject),
    categories = [
      "Tất cả",
      ...Array.from(new Set(list.map((e) => e.category))),
    ],
    filtered = list.filter(
      (e) =>
        (category === "Tất cả" || e.category === category) &&
        `${e.title} ${e.summary}`
          .replace(/đ/g, "d")
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "")
          .toLowerCase()
          .includes(
            query
              .replace(/đ/g, "d")
              .normalize("NFD")
              .replace(/[\u0300-\u036f]/g, "")
              .toLowerCase(),
          ),
    );
  const closeTools = () => {
    if (tools === "hand") setHandActive(false);
    setTools(null);
  };
  return (
    <main
      className={`lab-studio subject-${subject} ${selected ? "is-practicing" : "is-catalog"}`}
    >
      <WorkspaceGuide
        guide={
          selected
            ? subject === "biology"
              ? guides[`biology-${selected.id as "cell" | "human" | "organs"}`]
              : guides[`studio-${subject}`]
            : guides.studio
        }
      />
      <header className="studio-header" id="top-unified-nav">
        <Link href="/" className="studio-brand" aria-label="SimLab — Trang chủ">
          <LogoMark className="studio-logo-mark" />
          <span className="studio-wordmark">
            simlab<b>.</b>
          </span>
          <small>PHÒNG THỰC HÀNH</small>
        </Link>
        <div className="studio-header-divider" />
        {selected ? (
          <button
            className="studio-back-catalog"
            aria-label="Đổi thí nghiệm"
            data-hand-action
            onClick={() => navigate(subject)}
          >
            <Grid2X2 size={16} />
            <span>Đổi thí nghiệm</span>
          </button>
        ) : (
          <Link className="studio-back-home" href="/">
            <ArrowLeft size={15} />
            <span>Trang chủ</span>
          </Link>
        )}
        <div className="studio-header-actions">
          <GuideButton />
          <Link href={subjects[subject].route} className="studio-flat-link">
            Lab 2D <ArrowUpRight size={14} />
          </Link>
          {selected && (
            <>
              <button
                className={tools === "hand" ? "is-active" : ""}
                onClick={() =>
                  tools === "hand" ? closeTools() : setTools("hand")
                }
                aria-pressed={tools === "hand"}
                aria-label="Điều khiển bằng tay"
                title="Điều khiển bằng tay"
              >
                <Hand size={17} />
                <span>Điều khiển tay</span>
                {handActive && <i />}
              </button>
              <button
                className={tools === "phone" ? "is-active" : ""}
                onClick={() =>
                  tools === "phone" ? closeTools() : setTools("phone")
                }
                aria-label="Kết nối điện thoại"
                title="Kết nối điện thoại"
              >
                <Smartphone size={17} />
                <span>Điện thoại</span>
              </button>
              <button
                onClick={() =>
                  window.dispatchEvent(new CustomEvent("open-lab-tutor"))
                }
                aria-label="Mở cô giáo Mai"
                title="Mở cô giáo Mai"
              >
                <GraduationCap size={18} />
                <span>Trợ giảng</span>
              </button>
            </>
          )}
        </div>
      </header>
      {selected ? (
        <>
          <div className="studio-lesson-heading">
            <div>
              <span>
                {subjects[subject].name} <ChevronRight size={12} />{" "}
                {selected.category}
              </span>
              <h1>{selected.title}</h1>
            </div>
            <p>
              01 Thiết lập <ChevronRight size={12} /> 02 Thực hành{" "}
              <ChevronRight size={12} /> 03 Ghi nhận
            </p>
          </div>
          <div
            className={`studio-active-workspace ${subject === "biology" ? "biology-studio" : ""}`}
          >
            {subject === "physics" ? (
              <Physics
                key={selected.id}
                experiment={selected.id as PhysicsId}
                handStateRef={hand}
              />
            ) : subject === "chemistry" ? (
              <Chemistry handStateRef={hand} chemicals={labChemicals} />
            ) : (
              <Biology
                key={selected.id}
                externalHandStateRef={hand}
                hideHandTracker
                externalHandActive={handActive}
                studioMode
                initialMode={selected.id as "cell" | "human" | "organs"}
              />
            )}
          </div>
        </>
      ) : (
        <div className="studio-catalog-container">
          <div className="studio-catalog-heading">
            <div>
              <p className="studio-kicker">KHÔNG GIAN THỰC HÀNH 3D</p>
              <h1>
                Hôm nay, bạn muốn
                <br />
                kiểm chứng điều gì?
              </h1>
              <p>
                Chọn một thí nghiệm. Tự tay thay đổi điều kiện,
                <br className="studio-desktop-break" /> quan sát và ghi lại điều
                bạn tìm thấy.
              </p>
            </div>
            <div className="studio-catalog-note">
              <BookOpen size={22} />
              <strong>Học bằng cách thực hành</strong>
              <span>
                Thiết lập có hướng dẫn
                <br />
                Thông số và đơn vị rõ ràng
                <br />
                Bắt đầu bằng chuột, dùng tay khi sẵn sàng
              </span>
            </div>
          </div>
          <div className="studio-catalog-toolbar">
            <div
              className="studio-subject-switch"
              role="group"
              aria-label="Chọn môn học"
            >
              {(Object.keys(subjects) as LabSubject[]).map((key) => {
                const S = subjects[key];
                return (
                  <button
                    key={key}
                    aria-pressed={subject === key}
                    data-hand-action
                    onClick={() => navigate(key)}
                  >
                    <S.icon size={18} />
                    {S.name}
                    <span>
                      {entries.filter((e) => e.subject === key).length}
                    </span>
                  </button>
                );
              })}
            </div>
            <label className="studio-search">
              <Search size={16} />
              <input
                aria-label="Tìm thí nghiệm"
                placeholder="Tìm thí nghiệm…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </label>
          </div>
          <div className="studio-catalog-meta">
            <div
              className="studio-category-filter"
              role="group"
              aria-label="Lọc chủ đề"
            >
              {categories.map((c) => (
                <button
                  key={c}
                  aria-pressed={category === c}
                  onClick={() => setCategory(c)}
                >
                  {c}
                </button>
              ))}
            </div>
            <span>{filtered.length} hoạt động</span>
          </div>
          <div className="studio-catalog-grid">
            {filtered.map((entry, i) => (
              <button
                key={entry.id}
                className="studio-experiment-card"
                data-hand-action
                onClick={() => navigate(subject, entry)}
              >
                <div className="studio-card-visual">
                  <span>{String(i + 1).padStart(2, "0")}</span>
                  <Preview id={entry.id} />
                </div>
                <div className="studio-card-copy">
                  <small>{entry.category}</small>
                  <h2>{entry.title}</h2>
                  <p>{entry.summary}</p>
                  <span>
                    Bắt đầu thực hành <ArrowUpRight size={16} />
                  </span>
                </div>
              </button>
            ))}
          </div>
          {!filtered.length && (
            <div className="studio-empty">
              <Search size={28} />
              <h2>Chưa tìm thấy thí nghiệm</h2>
              <p>Thử tên ngắn hơn hoặc chọn lại chủ đề.</p>
              <button
                onClick={() => {
                  setQuery("");
                  setCategory("Tất cả");
                }}
              >
                Xem tất cả
              </button>
            </div>
          )}
          <footer className="studio-catalog-footer">
            <span>SimLab · Quan sát. Thử nghiệm. Thấu hiểu.</span>
            <Link href="/dashboard/student">
              Lớp học của tôi <ArrowUpRight size={14} />
            </Link>
          </footer>
        </div>
      )}
      {tools === "hand" && (
        <section
          className="studio-tools-panel"
          aria-label={
            tools === "hand" ? "Thiết lập điều khiển tay" : "Kết nối điện thoại"
          }
        >
          <header>
            <strong>
              {tools === "hand" ? "Điều khiển bằng tay" : "Kết nối điện thoại"}
            </strong>
            <button onClick={closeTools} aria-label="Đóng thiết lập">
              <X size={17} />
            </button>
          </header>
          {tools === "hand" ? (
            <>
              <p>
                Đặt webcam trước mặt, giữ bàn tay trong khung hình. Bật camera
                khi bạn sẵn sàng.
              </p>
              <HandTracker
                handStateRef={hand}
                autoStart={false}
                onActiveChange={setHandActive}
                subject={subject}
                showGestureGuide
              />
              <label className="studio-check">
                <input
                  type="checkbox"
                  checked={swipe}
                  onChange={(e) => setSwipe(e.target.checked)}
                />{" "}
                Phất tay để đổi môn ở trang chọn bài
              </label>
              <small>
                Bạn có thể dùng chuột bất cứ lúc nào. Camera chỉ bật sau khi bạn
                bấm Bật camera.
              </small>
            </>
          ) : (
            <p>
              Ghép điện thoại để dùng cảm biến nghiêng. Camera không cần bật khi
              dùng điện thoại.
            </p>
          )}
        </section>
      )}
      <div
        className={`studio-tools-panel studio-device-wrapper ${tools === "phone" ? "is-visible" : ""}`}
      >
        <header>
          <strong>Kết nối điện thoại</strong>
          <button onClick={closeTools} aria-label="Đóng kết nối điện thoại">
            <X size={17} />
          </button>
        </header>
        <p>Camera không cần bật khi dùng điện thoại.</p>
        <DeviceControls subject={subject} className="studio-device-inline" />
      </div>
      {handActive && (
        <HandOverlay
          handStateRef={hand}
          subject={subject}
          onIndexTipUpdate={indexTip}
        />
      )}
      {handActive && pointingFeedback && <div className="studio-pointing-confirm" role="status"><strong>{pointingFeedback.label}</strong><span>Giữ ngón trỏ để chọn · rời mục để hủy</span><progress aria-label="Tiến trình xác nhận bằng ngón trỏ" max={1} value={pointingFeedback.progress}/></div>}
    </main>
  );
}
export default function UnifiedLab3DPage() {
  return (
    <Suspense
      fallback={
        <div className="lab-studio">
          <Loading />
        </div>
      }
    >
      <Studio />
    </Suspense>
  );
}
