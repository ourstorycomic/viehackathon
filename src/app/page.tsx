"use client";
import { WorkspaceGuide } from "@/components/workspace/GuideProvider";
import { guides } from "@/lib/guideCatalog";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  Atom,
  BookOpen,
  Box,
  ChevronDown,
  Dna,
  FlaskConical,
  GraduationCap,
  Hand,
  LogOut,
  Menu,
  MousePointer2,
  Smartphone,
  UserRound,
  X,
} from "lucide-react";
import EnterpriseLabShowcase from "@/components/EnterpriseLabShowcase";
import HeroStart from "@/components/home/HeroStart";
import UnifiedNavbar from "@/components/UnifiedNavbar";
import { LogoMark } from "@/components/Footer";
import { ProfileModal } from "@/components/Avatar";
import { getCurrentUser, logout, onDataChange, type User } from "@/lib/storage";
import { labChemicals } from "@/lib/chemicals";
import { experiments } from "@/lib/experiments";
import "./home.css";
import "./home-ux.css";

const SUBJECTS = [
  {
    id: "chemistry",
    number: "01",
    name: "Hóa học",
    english: "CHEMISTRY",
    text: "Từ một thay đổi màu sắc đến bản chất của phản ứng.",
    detail: `${labChemicals.length} hóa chất · Phương trình · Video đối chiếu`,
    href: "/lab",
    three: "/lab/3d?subject=chemistry",
    icon: FlaskConical,
  },
  {
    id: "physics",
    number: "02",
    name: "Vật lý",
    english: "PHYSICS",
    text: "Chạm vào những quy luật vốn chỉ thấy trên trang giấy.",
    detail: "Cơ học · Điện–Quang · Nhiệt học · Chất lưu",
    href: "/physics",
    three: "/lab/3d?subject=physics",
    icon: Atom,
  },
  {
    id: "biology",
    number: "03",
    name: "Sinh học",
    english: "BIOLOGY",
    text: "Đi vào bên trong tế bào, khám phá từng hệ cơ quan.",
    detail: "Tế bào · Giải phẫu · Mô hình cơ quan",
    href: "/biology",
    three: "/lab/3d?subject=biology",
    icon: Dna,
  },
];
const METHODS = [
  {
    title: "Chuột & bàn phím",
    icon: MousePointer2,
    text: "Kéo để xoay. Chọn để khám phá. Dùng thanh điều khiển để thay đổi thông số.",
    href: "/lab",
    cta: "Bắt đầu trên máy tính",
  },
  {
    title: "Đôi tay của bạn",
    icon: Hand,
    text: "Dùng ký hiệu tay qua webcam để mở kho, chọn nội dung và điều khiển thí nghiệm.",
    href: "/lab/3d",
    cta: "Khám phá điều khiển tay",
  },
  {
    title: "Chiếc điện thoại",
    icon: Smartphone,
    text: "Ghép nối bằng mã phòng. Dùng webcam theo dõi điện thoại để di chuyển bình; giữ nút cho phép khi rót.",
    href: "/remote",
    cta: "Kết nối điện thoại",
  },
];
function SpecimenDrawing({ kind }: { kind: string }) {
  return (
    <svg
      viewBox="0 0 360 210"
      fill="none"
      aria-hidden="true"
      className={`subject-drawing drawing-${kind}`}
    >
      {kind === "chemistry" ? (
        <>
          <ellipse
            cx="190"
            cy="185"
            rx="108"
            ry="9"
            fill="#3a5348"
            opacity=".06"
          />
          <path
            d="M113 37h40m-33 0v54l-39 68c-6 12 0 20 12 20h89c11 0 16-9 10-20l-39-68V37"
            stroke="currentColor"
            strokeWidth="1.5"
          />
          <path
            d="M107 123l-23 40c-3 6 0 11 8 11h88c7 0 10-5 6-11l-23-40c-19 10-35-10-56 0Z"
            fill="#6d9c9a"
            opacity=".52"
          />
          <path
            d="M219 68h67v95c0 11-7 16-16 16h-35c-10 0-16-5-16-16V68Z"
            stroke="currentColor"
            strokeWidth="1.5"
          />
          <path
            d="M223 120c18-7 34 6 59-2v45c0 9-5 12-13 12h-31c-10 0-15-3-15-12v-43Z"
            fill="#b8b8a2"
            opacity=".45"
          />
          {[90, 110, 130, 150].map((y) => (
            <path
              key={y}
              d={`M225 ${y}h10`}
              stroke="currentColor"
              opacity=".45"
            />
          ))}
          <circle
            className="specimen-bubble bubble-one"
            cx="127"
            cy="149"
            r="4"
            fill="#f7f6ef"
          />
          <circle
            className="specimen-bubble bubble-two"
            cx="148"
            cy="155"
            r="2.5"
            fill="#f7f6ef"
          />
        </>
      ) : kind === "physics" ? (
        <>
          <path
            d="M43 119h279"
            stroke="currentColor"
            strokeDasharray="4 5"
            opacity=".35"
          />
          <path
            d="M180 29c-29 47-29 112 0 159 29-47 29-112 0-159Z"
            fill="#b8d1cb"
            fillOpacity=".4"
            stroke="currentColor"
            strokeWidth="1.5"
          />
          <path
            className="specimen-ray"
            d="M63 65h117l124 106M63 65l241 115"
            stroke="#b77a43"
            strokeWidth="1.4"
          />
          <path
            d="M63 119V65m-6 9 6-9 6 9"
            stroke="currentColor"
            strokeWidth="2"
          />
          <path
            d="M290 119v54m-6-9 6 9 6-9"
            stroke="currentColor"
            strokeWidth="2"
          />
          <circle cx="111" cy="119" r="3" fill="#b77a43" />
          <circle cx="249" cy="119" r="3" fill="#b77a43" />
          <text x="106" y="139" fill="currentColor" fontSize="10">
            F
          </text>
          <text x="244" y="139" fill="currentColor" fontSize="10">
            F′
          </text>
        </>
      ) : (
        <g className="specimen-cell">
          <ellipse
            cx="180"
            cy="110"
            rx="120"
            ry="75"
            transform="rotate(-12 180 110)"
            fill="#c4cead"
            fillOpacity=".3"
            stroke="currentColor"
            strokeWidth="1.4"
          />
          <ellipse
            cx="180"
            cy="110"
            rx="110"
            ry="66"
            transform="rotate(-12 180 110)"
            stroke="currentColor"
            strokeOpacity=".25"
          />
          <ellipse
            cx="145"
            cy="113"
            rx="54"
            ry="37"
            fill="#b8d0c5"
            fillOpacity=".7"
            transform="rotate(-12 145 113)"
          />
          <circle cx="228" cy="102" r="29" fill="#ad8785" fillOpacity=".5" />
          <circle cx="232" cy="102" r="11" fill="#9b7377" />
          {[
            [112, 74],
            [151, 61],
            [208, 57],
            [250, 143],
            [190, 160],
            [102, 150],
            [275, 85],
          ].map(([x, y], i) => (
            <ellipse
              key={i}
              cx={x}
              cy={y}
              rx="14"
              ry="6"
              fill="#8c9e69"
              transform={`rotate(${i * 23} ${x} ${y})`}
            />
          ))}
          <path
            d="m157 146 12-6 8 5m65-19 11-5 10 5"
            stroke="#ba875c"
            strokeWidth="6"
            strokeLinecap="round"
          />
        </g>
      )}
    </svg>
  );
}
export default function Home() {
  const root = useRef<HTMLDivElement>(null);
  const [method, setMethod] = useState(0);
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) =>
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-revealed");
            observer.unobserve(entry.target);
          }
        }),
      { threshold: 0.08 },
    );
    root.current
      ?.querySelectorAll("[data-reveal]")
      .forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, []);
  return (
    <div className="home-page" ref={root}>
      <a className="home-skip" href="#main-content">
        Đến nội dung chính
      </a>
      <WorkspaceGuide guide={guides.home} />
      <UnifiedNavbar currentSubject="home" />
      <main id="main-content">
        <section className="home-hero home-container">
          <HeroStart />
          <EnterpriseLabShowcase />
        </section>
        <div className="home-index-strip">
          <div className="home-container">
            <span>THỰC HÀNH, KHÔNG CHỈ GHI NHỚ.</span>
            <div>
              <span>
                <b>{labChemicals.length}</b> hóa chất
              </span>
              <i />
              <span>
                <b>{experiments.length}</b> thí nghiệm hướng dẫn
              </span>
              <i />
              <span>
                <b>03</b> lĩnh vực khoa học
              </span>
            </div>
          </div>
        </div>
        <section className="home-subjects home-container" id="phong-thuc-hanh">
          <div className="home-section-heading" data-reveal>
            <p className="home-eyebrow">01 / PHÒNG THỰC HÀNH</p>
            <div>
              <h2>Bạn muốn khám phá môn nào?</h2>
              <p>Mỗi phòng đều có hướng dẫn. Chọn môn và bắt đầu ngay.</p>
            </div>
          </div>
          <div className="home-subject-grid">
            {SUBJECTS.map((subject) => (
              <article
                className={`home-subject subject-${subject.id}`}
                key={subject.id}
                data-reveal
              >
                <div className="subject-topline">
                  <span>
                    {subject.number} / {subject.english}
                  </span>
                  <subject.icon size={17} />
                </div>
                <Link
                  href={subject.three}
                  className="subject-visual"
                  aria-label={`Khám phá ${subject.name} trong không gian 3D`}
                >
                  <SpecimenDrawing kind={subject.id} />
                  <span>
                    <ArrowUpRight size={18} />
                  </span>
                </Link>
                <div className="subject-info">
                  <h3>{subject.name}</h3>
                  <p>{subject.text}</p>
                  <small>{subject.detail}</small>
                  <div className="subject-links">
                    <Link href={subject.href}>
                      Bắt đầu học {subject.name} <ArrowRight size={14} />
                    </Link>
                    <Link href={subject.three}>
                      Khám phá 3D <ArrowUpRight size={13} />
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
        <section className="home-interaction" id="cach-dieu-khien">
          <div className="home-container interaction-layout">
            <div data-reveal>
              <p className="home-eyebrow">02 / TƯƠNG TÁC TỰ NHIÊN</p>
              <h2>
                Chọn cách
                <br />
                <span className="heading-accent">điều khiển.</span>
              </h2>
              <p className="interaction-description">
                Đừng dừng ở việc quan sát. Tự tay thay đổi điều kiện, thử lại và
                tìm ra câu trả lời của riêng bạn.
              </p>
              <div
                className="method-tabs"
                role="tablist"
                aria-label="Cách điều khiển phòng lab"
              >
                {METHODS.map((item, index) => (
                  <button
                    key={item.title}
                    role="tab"
                    id={`method-${index}`}
                    aria-selected={method === index}
                    aria-controls="method-panel"
                    tabIndex={method === index ? 0 : -1}
                    onKeyDown={(event) => {
                      if (
                        !["ArrowUp", "ArrowDown", "Home", "End"].includes(
                          event.key,
                        )
                      )
                        return;
                      event.preventDefault();
                      const next =
                        event.key === "Home"
                          ? 0
                          : event.key === "End"
                            ? METHODS.length - 1
                            : (index +
                                (event.key === "ArrowDown" ? 1 : -1) +
                                METHODS.length) %
                              METHODS.length;
                      setMethod(next);
                      document.getElementById(`method-${next}`)?.focus();
                    }}
                    onClick={() => setMethod(index)}
                  >
                    <item.icon size={17} />
                    <span>{item.title}</span>
                    <span>0{index + 1}</span>
                  </button>
                ))}
              </div>
            </div>
            <div
              className="method-visual"
              id="method-panel"
              role="tabpanel"
              aria-labelledby={`method-${method}`}
              data-reveal
            >
              <div
                className="method-illustration"
                key={method}
                aria-hidden="true"
              >
                <span className="method-cross cross-one">+</span>
                <span className="method-cross cross-two">+</span>
                <div className="method-orbit" />
                <div className={`method-object method-object-${method}`}>
                  {method === 0 ? (
                    <MousePointer2 strokeWidth={0.75} />
                  ) : method === 1 ? (
                    <Hand strokeWidth={0.75} />
                  ) : (
                    <Smartphone strokeWidth={0.75} />
                  )}
                </div>
                <span className="method-point" />
                <div className="method-vector" />
                <div className="method-caption">
                  {method === 0
                    ? "CLICK / DRAG / EXPLORE"
                    : method === 1
                      ? "POINT / GRAB / POUR"
                      : "TILT / SHAKE / INTERACT"}
                </div>
              </div>
              <div className="method-details">
                <p>{METHODS[method].text}</p>
                <Link href={METHODS[method].href}>
                  {METHODS[method].cta} <ArrowUpRight size={16} />
                </Link>
                {method === 1 && (
                  <small>
                    Camera chỉ bật khi bạn cho phép trong phòng lab.
                  </small>
                )}
              </div>
            </div>
          </div>
        </section>
        <section className="home-classroom home-container" id="lop-hoc">
          <div className="classroom-preview" data-reveal>
            <div className="preview-windowbar">
              <span />
              <span />
              <span />
              <p>SIMLAB / KHÔNG GIAN LỚP HỌC</p>
            </div>
            <div className="preview-content">
              <div className="preview-title">
                <span>Lớp học của bạn</span>
                <GraduationCap size={20} />
              </div>
              <p>Giao bài. Theo dõi. Cùng tiến bộ.</p>
              <div className="preview-assignment">
                <span>HÓA HỌC · THỰC HÀNH</span>
                <strong>Khảo sát phản ứng kết tủa</strong>
                <div>
                  <span>Quan sát hiện tượng</span>
                  <b>01</b>
                </div>
                <div>
                  <span>Giải thích phương trình</span>
                  <b>02</b>
                </div>
                <div>
                  <span>Hoàn thành đánh giá</span>
                  <b>03</b>
                </div>
              </div>
              <div className="preview-footnote">
                <span className="home-signal" /> Minh họa quy trình giao bài
              </div>
            </div>
          </div>
          <div className="classroom-copy" data-reveal>
            <p className="home-eyebrow">03 / KẾT NỐI LỚP HỌC</p>
            <h2>
              Từ một thí nghiệm,
              <br />
              <span className="heading-accent">đến cả lớp học.</span>
            </h2>
            <p>
              Tạo lớp, giao nhiệm vụ thực hành và xem kết quả từng học sinh. Mỗi
              bài học đi cùng câu hỏi đánh giá và nhật ký thao tác.
            </p>
            <ul>
              <li>
                <span>01</span>Giao bài theo môn học và khối lớp
              </li>
              <li>
                <span>02</span>Theo dõi bài đã nộp và tiến độ học sinh
              </li>
              <li>
                <span>03</span>Xem kết quả, nhận xét và xuất bảng điểm
              </li>
            </ul>
            <div className="classroom-actions">
              <Link className="home-primary" href="/dashboard/teacher">
                Không gian giáo viên <ArrowUpRight size={16} />
              </Link>
              <Link className="home-text-link" href="/dashboard/student">
                Tôi là học sinh <ArrowRight size={15} />
              </Link>
            </div>
          </div>
        </section>
        <section className="home-final">
          <div className="home-container" data-reveal>
            <p className="home-eyebrow">BẮT ĐẦU BẰNG MỘT CÂU HỎI.</p>
            <h2>
              Điều gì sẽ xảy ra
              <br />
              nếu <span className="heading-accent">bạn thử?</span>
            </h2>
            <Link href="/lab/3d" className="home-primary">
              Mở phòng thí nghiệm 3D <ArrowUpRight size={18} />
            </Link>
          </div>
          <span aria-hidden="true" className="final-orbit orbit-a" />
          <span aria-hidden="true" className="final-orbit orbit-b" />
        </section>
      </main>
      <footer className="home-footer home-container">
        <div>
          <Link
            className="home-wordmark"
            href="/"
            aria-label="SimLab — Trang chủ"
          >
            <LogoMark className="home-logo-mark" />
            <span>
              simlab<span className="wordmark-dot">.</span>
            </span>
          </Link>
          <p>Một không gian cho sự tò mò.</p>
        </div>
        <div className="footer-linkgroup">
          <span>KHÁM PHÁ</span>
          <Link href="/lab">Hóa học</Link>
          <Link href="/physics">Vật lý</Link>
          <Link href="/biology">Sinh học</Link>
        </div>
        <div className="footer-linkgroup">
          <span>TRẢI NGHIỆM</span>
          <Link href="/lab/3d">Phòng lab 3D</Link>
          <Link href="/minigame">Luyện tập phương trình</Link>
          <Link href="/remote">Điều khiển bằng điện thoại</Link>
        </div>
        <div className="footer-linkgroup">
          <span>LỚP HỌC</span>
          <Link href="/dashboard/teacher">Dành cho giáo viên</Link>
          <Link href="/dashboard/student">Dành cho học sinh</Link>
          <Link href="/login?mode=register">Tạo tài khoản</Link>
        </div>
        <div className="footer-bottom">
          <span>© {new Date().getFullYear()} SimLab Education</span>
          <span>Hóa học / Vật lý / Sinh học</span>
          <a href="#main-content">Về đầu trang ↑</a>
        </div>
      </footer>
    </div>
  );
}
