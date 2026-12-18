"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Atom,
  BookOpen,
  Box,
  ChevronDown,
  Dna,
  Flame,
  FlaskConical,
  GraduationCap,
  HelpCircle,
  LogOut,
  UserRound,
} from "lucide-react";
import { getCurrentUser, logout, onDataChange, type User } from "@/lib/storage";
import { LogoMark } from "../Footer";
import { ProfileModal } from "../Avatar";
import { useOpenGuide } from "./GuideProvider";

export type NavSubject =
  | "chemistry"
  | "physics"
  | "biology"
  | "3d"
  | "minigame"
  | "daily-question"
  | "dashboard"
  | "home";
interface UnifiedNavbarProps {
  currentSubject?: NavSubject;
  centerContent?: React.ReactNode;
  rightContent?: React.ReactNode;
  onTourOpen?: () => void;
  hideSubjectTabs?: boolean;
}
const links = [
  { id: "home", label: "Tổng quan", href: "/", icon: BookOpen },
  { id: "chemistry", label: "Hóa học", href: "/lab", icon: FlaskConical },
  { id: "physics", label: "Vật lý", href: "/physics", icon: Atom },
  { id: "biology", label: "Sinh học", href: "/biology", icon: Dna },
  { id: "3d", label: "Phòng lab 3D", href: "/lab/3d", icon: Box },
  {
    id: "minigame",
    label: "Luyện tập",
    href: "/minigame",
    icon: GraduationCap,
  },
  { id: "daily-question", label: "Daily Question", href: "/daily-question", icon: Flame },
];
export default function WorkspaceNavbar({
  currentSubject,
  centerContent,
  rightContent,
  onTourOpen,
  hideSubjectTabs,
}: UnifiedNavbarProps) {
  const pathname = usePathname();
  const openGuide = useOpenGuide();
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const active =
    currentSubject ||
    (pathname?.startsWith("/lab/3d")
      ? "3d"
      : pathname?.startsWith("/lab")
        ? "chemistry"
        : pathname?.startsWith("/physics")
          ? "physics"
          : pathname?.startsWith("/biology")
            ? "biology"
            : pathname?.startsWith("/dashboard")
              ? "dashboard"
              : pathname?.startsWith("/minigame")
                ? "minigame"
                : pathname?.startsWith("/daily-question")
                  ? "daily-question"
                  : "home");
  useEffect(() => {
    setUser(getCurrentUser());
    const unsubscribe = onDataChange(() => setUser(getCurrentUser()));
    const close = (event: MouseEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) setMenuOpen(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", escape);
    return () => {
      unsubscribe();
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", escape);
    };
  }, []);
  return (
    <header className="app-header">
      <div className="app-header-main">
        <Link href="/" className="app-brand" aria-label="SimLab — Trang chủ">
          <LogoMark className="h-8 w-8" />
          <span>
            simlab<span className="brand-divider">/</span>
            <span className="brand-caption">Education</span>
          </span>
        </Link>
        <div className="header-account">
          {
            <button
              className="ui-button ui-button-quiet header-help"
              aria-label="Hướng dẫn"
              onClick={onTourOpen || openGuide}
            >
              <HelpCircle size={16} />
              <span>Hướng dẫn</span>
            </button>
          }
          <Link
            className="ui-button header-class-link"
            href={user ? `/dashboard/${user.role}` : "/login?role=teacher"}
          >
            <GraduationCap size={17} />
            <span>Lớp học</span>
          </Link>
          {user ? (
            <div className="account-menu" ref={menuRef}>
              <button
                className="account-trigger"
                aria-label="Tài khoản"
                aria-expanded={menuOpen}
                onClick={() => setMenuOpen(!menuOpen)}
              >
                <span
                  className="account-avatar"
                  style={
                    user.avatarColor
                      ? { backgroundColor: user.avatarColor, color: "white" }
                      : undefined
                  }
                >
                  {user.avatarIcon || user.name.charAt(0).toUpperCase()}
                </span>
                <span className="account-name">{user.name}</span>
                <ChevronDown size={14} />
              </button>
              {menuOpen && (
                <div className="account-dropdown">
                  <strong>{user.name}</strong>
                  <small>
                    {user.role === "teacher" ? "Giáo viên" : "Học sinh"}
                  </small>
                  <Link
                    href={`/dashboard/${user.role}`}
                    onClick={() => setMenuOpen(false)}
                  >
                    <UserRound size={16} /> Không gian của tôi
                  </Link>
                  <button
                    onClick={() => {
                      setMenuOpen(false);
                      setProfileOpen(true);
                    }}
                  >
                    <UserRound size={16} /> Chỉnh sửa hồ sơ
                  </button>
                  <button
                    onClick={() => {
                      logout();
                      setUser(null);
                      setMenuOpen(false);
                      router.push("/");
                    }}
                  >
                    <LogOut size={16} /> Đăng xuất
                  </button>
                </div>
              )}
            </div>
          ) : (
            <Link className="ui-button ui-button-primary" href="/login">
              Đăng nhập
            </Link>
          )}
        </div>
      </div>
      {!hideSubjectTabs && (
        <nav className="app-subnav" aria-label="Danh mục phòng thực hành">
          {links.map(({ id, label, href, icon: Icon }) => (
            <Link
              key={id}
              href={href}
              aria-current={active === id ? "page" : undefined}
              className={active === id ? "is-active" : ""}
            >
              <Icon size={16} />
              <span>{label}</span>
            </Link>
          ))}
        </nav>
      )}
      {(centerContent || rightContent) && (
        <div className="app-contextbar">
          {centerContent && <div className="context-main">{centerContent}</div>}
          {rightContent && (
            <div className="context-actions">{rightContent}</div>
          )}
        </div>
      )}
      {user && (
        <ProfileModal
          open={profileOpen}
          user={user}
          onClose={() => setProfileOpen(false)}
          onSaved={(updated) => {
            setUser(updated);
            setProfileOpen(false);
          }}
        />
      )}
    </header>
  );
}
