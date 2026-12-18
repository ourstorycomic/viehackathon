"use client";
import { WorkspaceGuide } from "@/components/workspace/GuideProvider";
import { guides } from "@/lib/guideCatalog";

import React, { useState, useEffect, useCallback, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import UnifiedNavbar from "@/components/workspace/WorkspaceNavbar";
import Footer, { LogoMark } from "@/components/Footer";
import { ChemistryIllustration } from "@/components/workspace/ScienceIllustrations";
import { useToast } from "@/components/toast";
import {
  getCurrentUser,
  syncUser,
  setSession,
  seedIfNeeded,
  User,
} from "@/lib/storage";
import {
  School,
  GraduationCap,
  Lock,
  ArrowRight,
  Eye,
  CheckCircle2,
  ShieldCheck,
} from "lucide-react";

function UserIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </svg>
  );
}

function MailIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect width="20" height="16" x="2" y="4" rx="2" />
      <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
    </svg>
  );
}

function EyeOffIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M9.88 9.88a3 3 0 1 0 4.24 4.24" />
      <path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68" />
      <path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61" />
      <line x1="2" x2="22" y1="2" y2="22" />
    </svg>
  );
}

type AuthMode = "login" | "register";
type UserRole = "student" | "teacher";

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { showToast } = useToast();

  const [mode, setMode] = useState<AuthMode>(
    searchParams?.get("mode") === "register" ? "register" : "login",
  );
  const [role, setRole] = useState<UserRole>(
    searchParams?.get("role") === "teacher" ? "teacher" : "student",
  );

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [school, setSchool] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    seedIfNeeded();
    const user = getCurrentUser();
    if (user) {
      router.replace(
        user.role === "teacher" ? "/dashboard/teacher" : "/dashboard/student",
      );
    }
  }, [router]);

  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      setError("");
      setLoading(true);
      seedIfNeeded();

      try {
        const cleanEmail = email.trim();
        let res;
        if (mode === "register") {
          res = await fetch("/api/auth/register", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              name: name.trim(),
              email: cleanEmail,
              password,
              role,
              school: school.trim() || undefined,
            }),
          });
        } else {
          res = await fetch("/api/auth/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email: cleanEmail, password }),
          });
        }

        if (!res.ok) {
          const data = await res.json();
          throw new Error(
            data.error || "Không thể xác thực thông tin đăng nhập.",
          );
        }

        const loggedIn = (await res.json()) as User;
        syncUser(loggedIn);
        setSession(loggedIn.id, rememberMe);
        showToast(`Xin chào ${loggedIn.name}! Đăng nhập thành công.`);
        router.push(
          loggedIn.role === "teacher"
            ? "/dashboard/teacher"
            : "/dashboard/student",
        );
      } catch (err: any) {
        setError(
          err instanceof Error
            ? err.message
            : "Có lỗi xảy ra trong quá trình xác thực.",
        );
      } finally {
        setLoading(false);
      }
    },
    [mode, name, email, password, role, school, rememberMe, router, showToast],
  );

  // Đăng nhập nhanh tài khoản mẫu dành cho Giám khảo & Thầy cô đánh giá
  const handleQuickDemo = useCallback(
    async (demoRole: "teacher" | "student") => {
      setError("");
      setLoading(true);
      const demoEmail =
        demoRole === "teacher"
          ? "teacher@simlab.edu.vn"
          : "student@simlab.edu.vn";
      const demoPass = "123456";

      try {
        const res = await fetch("/api/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: demoEmail, password: demoPass }),
        });

        if (res.ok) {
          const loggedIn = (await res.json()) as User;
          syncUser(loggedIn);
          setSession(loggedIn.id, true);
          showToast(`Đã đăng nhập tài khoản mẫu: ${loggedIn.name}`);
          router.push(
            demoRole === "teacher"
              ? "/dashboard/teacher"
              : "/dashboard/student",
          );
        } else {
          const result = await res.json().catch(() => ({}));
          throw new Error(
            res.status === 404
              ? "Tài khoản mẫu chưa được thiết lập. Bạn có thể tạo tài khoản để sử dụng đầy đủ tính năng."
              : result.error ||
                "Không thể đăng nhập tài khoản mẫu. Vui lòng thử lại.",
          );
        }
      } catch (error) {
        setError(
          error instanceof Error
            ? error.message
            : "Không thể đăng nhập tài khoản mẫu. Vui lòng thử lại.",
        );
      } finally {
        setLoading(false);
      }
    },
    [router, showToast],
  );

  return (
    <div className="auth-page">
      <WorkspaceGuide guide={guides.login} />
      <UnifiedNavbar hideSubjectTabs />
      <main className="auth-layout">
        <section className="auth-intro">
          <div className="eyebrow">SIMLAB EDUCATION</div>
          <h1>
            Khoa học được hiểu
            <br />
            qua từng trải nghiệm.
          </h1>
          <p>
            Không gian thực hành cho học sinh.
            <br />
            Công cụ giảng dạy cho giáo viên.
          </p>
          <ChemistryIllustration hero />
          <div className="auth-intro-bottom">
            HÓA HỌC <span>·</span> VẬT LÝ <span>·</span> SINH HỌC
          </div>
        </section>
        <section className="auth-form-section">
          <div className="auth-form-heading">
            <LogoMark className="w-8 h-8" />
            <h2>
              {mode === "login" ? "Chào mừng trở lại" : "Tạo tài khoản SimLab"}
            </h2>
            <p>
              {mode === "login"
                ? "Đăng nhập để tiếp tục với lớp học của bạn."
                : "Bắt đầu hành trình thực hành khoa học."}
            </p>
          </div>
          <div
            className="detail-tabs"
            role="tablist"
            aria-label="Chế độ tài khoản"
          >
            <button
              role="tab"
              aria-selected={mode === "login"}
              className={mode === "login" ? "is-active" : ""}
              onClick={() => {
                setMode("login");
                setError("");
              }}
            >
              Đăng nhập
            </button>
            <button
              role="tab"
              aria-selected={mode === "register"}
              className={mode === "register" ? "is-active" : ""}
              onClick={() => {
                setMode("register");
                setError("");
              }}
            >
              Tạo tài khoản
            </button>
          </div>
          <form onSubmit={handleSubmit}>
            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}
            {mode === "register" && (
              <>
                <label className="form-field">
                  Họ và tên
                  <input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                    autoComplete="name"
                    placeholder="Nguyễn Văn An"
                  />
                </label>
                <label className="form-field">
                  Bạn là
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value as UserRole)}
                  >
                    <option value="student">Học sinh</option>
                    <option value="teacher">Giáo viên</option>
                  </select>
                </label>
                <label className="form-field">
                  Trường học <small>Không bắt buộc</small>
                  <input
                    value={school}
                    onChange={(e) => setSchool(e.target.value)}
                    placeholder="Tên trường của bạn"
                    autoComplete="organization"
                  />
                </label>
              </>
            )}
            <label className="form-field">
              Email
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="email"
                placeholder="ban@truong.edu.vn"
              />
            </label>
            <label className="form-field">
              Mật khẩu
              <div className="auth-password">
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={mode === "register" ? 6 : undefined}
                  autoComplete={
                    mode === "register" ? "new-password" : "current-password"
                  }
                  placeholder={
                    mode === "register" ? "Ít nhất 6 ký tự" : "Nhập mật khẩu"
                  }
                />
                <button
                  type="button"
                  aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                  onClick={() => setShowPassword(!showPassword)}
                >
                  <Eye size={17} />
                </button>
              </div>
            </label>
            <label className="form-checkbox">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
              />{" "}
              Ghi nhớ đăng nhập
            </label>
            <button
              className="ui-button ui-button-primary w-full"
              type="submit"
              disabled={loading}
            >
              {loading
                ? "Đang xử lý..."
                : mode === "login"
                  ? "Đăng nhập"
                  : "Tạo tài khoản"}
              <ArrowRight size={15} />
            </button>
          </form>
          <div className="auth-demo">
            <span>Trải nghiệm bằng tài khoản mẫu</span>
            <div>
              <button
                className="ui-button"
                disabled={loading}
                onClick={() => handleQuickDemo("teacher")}
              >
                <School size={15} /> Giáo viên
              </button>
              <button
                className="ui-button"
                disabled={loading}
                onClick={() => handleQuickDemo("student")}
              >
                <GraduationCap size={15} /> Học sinh
              </button>
            </div>
          </div>
          <Link className="auth-back" href="/">
            ← Khám phá thí nghiệm trước khi đăng nhập
          </Link>
        </section>
      </main>
      <Footer />
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-slate-50" />}>
      <LoginContent />
    </Suspense>
  );
}
