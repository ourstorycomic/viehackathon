"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowUpRight,
  BookOpen,
  FlaskConical,
  Globe2,
  Cloud,
  HardDrive,
  ArrowLeft,
  Info,
  List,
  CalendarDays,
} from "lucide-react";
import Brand from "./Brand";
import { useLearning } from "./LearningProvider";

export default function StudioShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const { locale, setLocale, storage, ready, attempts } = useLearning();
  const path = usePathname();
  const vi = locale === "vi";
  const completed = new Set(attempts.map((a) => a.missionId)).size;
  return (
    <div className="studio">
      <a href="#studio-main" className="skip-link">
        {vi ? "Đến nội dung chính" : "Skip to content"}
      </a>
      <aside className="studio-sidebar">
        <Brand />
        <span className="sidebar-label">
          {vi ? "Hóa học phổ thông" : "Secondary chemistry"}
        </span>
        <nav aria-label={vi ? "Điều hướng studio" : "Studio navigation"}>
          <Link
            href="/learn"
            className={path !== "/learn/notebook" ? "active" : ""}
          >
            <List size={18} />
            {vi ? "Bài học" : "Lessons"}
            <span>06</span>
          </Link>
          <Link
            href="/learn/notebook"
            className={path === "/learn/notebook" ? "active" : ""}
          >
            <BookOpen size={18} />
            {vi ? "Sổ tay" : "Notebook"}
          </Link>
          <Link href="/lab">
            <FlaskConical size={18} />
            {vi ? "Phòng lab" : "Open laboratory"}
            <ArrowUpRight size={13} />
          </Link>
          <Link href="/daily-question">
            <CalendarDays size={18} />
            {vi ? "Bài hằng ngày" : "Daily exam"}
          </Link>
        </nav>
        <div className="sidebar-course">
          <span>{vi ? "Tiến độ khóa học" : "Course progress"}</span>
          <b>
            {completed}
            <small> / 6</small>
          </b>
          <p>{vi ? "bài đã hoàn thành" : "lessons completed"}</p>
          <div
            className="sidebar-progress"
            role="meter"
            aria-label={vi ? "Bài đã hoàn thành" : "Lessons completed"}
            aria-valuemin={0}
            aria-valuemax={6}
            aria-valuenow={completed}
          >
            <span style={{ width: `${(completed / 6) * 100}%` }} />
          </div>
          <Link href="/learn/notebook">
            {vi ? "Xem kết quả" : "Review your work"}
            <ArrowUpRight size={13} />
          </Link>
        </div>
        <div className="sidebar-bottom">
          <Link href="/about">
            <Info size={15} />
            {vi ? "Thông tin & quyền riêng tư" : "About & privacy"}
          </Link>
          <Link href="/">
            <ArrowLeft size={15} />
            {vi ? "Trang chủ" : "Home"}
          </Link>
        </div>
      </aside>
      <div className="studio-body">
        <header className="studio-topbar">
          <span>
            {vi ? "Bàn học" : "Study desk"}
            <span className="topbar-divider">/</span>
            {path === "/learn/notebook"
              ? vi
                ? "Sổ tay"
                : "Notebook"
              : vi
                ? "Hóa học"
                : "Chemistry"}
          </span>
          <div>
            <span
              className={`storage-chip ${storage === "cloud" ? "is-cloud" : ""}`}
            >
              {storage === "cloud" ? (
                <Cloud size={13} />
              ) : (
                <HardDrive size={13} />
              )}
              <span>
                {!ready
                  ? vi
                    ? "Đang kết nối…"
                    : "Connecting…"
                  : storage === "cloud"
                    ? vi
                      ? "Đã kết nối cloud"
                      : "Cloud connected"
                    : storage === "memory"
                      ? vi
                        ? "Chỉ phiên này"
                        : "This session only"
                      : storage === "offline"
                        ? vi
                          ? "Ngoại tuyến · thiết bị"
                          : "Offline · device copy"
                        : vi
                          ? "Lưu trên thiết bị"
                          : "Saved on this device"}
              </span>
            </span>
            <button
              className="language-toggle"
              onClick={() => setLocale(vi ? "en" : "vi")}
              aria-label={vi ? "Switch to English" : "Chuyển sang tiếng Việt"}
            >
              <Globe2 size={15} />
              {vi ? "VI" : "EN"}
            </button>
          </div>
        </header>
        <main id="studio-main" className="studio-main">
          {children}
        </main>
        <footer className="studio-footer">
          <span>VieHackathon / {vi ? "Hóa học" : "Chemistry"}</span>
          <span>
            {vi
              ? "Chỉ mô phỏng. Không thực hiện ở nhà."
              : "Virtual experiments. Do not reproduce at home."}
          </span>
        </footer>
      </div>
    </div>
  );
}
