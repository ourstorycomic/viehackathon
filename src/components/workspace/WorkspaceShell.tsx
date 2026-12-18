"use client";

import React from "react";
import Link from "next/link";
import {
  Atom,
  BookOpen,
  Box,
  Dna,
  FlaskConical,
  Flame,
  Hand,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react";
import WorkspaceNavbar from "./WorkspaceNavbar";

export interface WorkspaceNav {
  id: string;
  label: string;
  icon: React.ReactNode;
  count?: number;
}
export default function WorkspaceShell({
  children,
  title,
  description,
  eyebrow,
  navigation = [],
  active,
  onNavigate,
  actions,
  sidebarFooter,
}: {
  children: React.ReactNode;
  title: string;
  description?: string;
  eyebrow?: string;
  navigation?: WorkspaceNav[];
  active?: string;
  onNavigate?: (id: string) => void;
  actions?: React.ReactNode;
  sidebarFooter?: React.ReactNode;
}) {
  const [collapsed, setCollapsed] = React.useState(false);
  React.useEffect(() => {
    document.documentElement.classList.remove("dark");
  }, []);
  return (
    <div className={`workspace ${collapsed ? "sidebar-collapsed" : ""}`}>
      <WorkspaceNavbar hideSubjectTabs />
      <div className="workspace-layout">
        <aside
          className="workspace-sidebar"
          aria-label="Điều hướng không gian làm việc"
        >
          <div className="sidebar-heading">
            <span>KHÔNG GIAN LÀM VIỆC</span>
            <button
              className="icon-button sidebar-collapse"
              aria-label={collapsed ? "Mở thanh bên" : "Thu gọn thanh bên"}
              onClick={() => setCollapsed(!collapsed)}
            >
              {collapsed ? (
                <PanelLeftOpen size={16} />
              ) : (
                <PanelLeftClose size={16} />
              )}
            </button>
          </div>
          <nav className="sidebar-nav">
            {navigation.map((item) => (
              <button
                title={item.label}
                key={item.id}
                className={active === item.id ? "is-active" : ""}
                onClick={() => onNavigate?.(item.id)}
                aria-current={active === item.id ? "page" : undefined}
              >
                {item.icon}
                <span>{item.label}</span>
                {item.count !== undefined && <small>{item.count}</small>}
              </button>
            ))}
          </nav>
          <div className="sidebar-heading sidebar-section-label">
            <span>PHÒNG THỰC HÀNH</span>
          </div>
          <nav className="sidebar-nav">
            <Link href="/lab" title="Hóa học">
              <FlaskConical size={18} />
              <span>Hóa học</span>
              <i className="subject-dot chemistry" />
            </Link>
            <Link href="/physics" title="Vật lý">
              <Atom size={18} />
              <span>Vật lý</span>
              <i className="subject-dot physics" />
            </Link>
            <Link href="/biology" title="Sinh học">
              <Dna size={18} />
              <span>Sinh học</span>
              <i className="subject-dot biology" />
            </Link>
            <Link href="/lab/3d" title="Phòng lab 3D">
              <Box size={18} />
              <span>Phòng lab 3D</span>
            </Link>
            <Link href="/minigame" title="Luyện tập">
              <BookOpen size={18} />
              <span>Luyện tập phương trình</span>
            </Link>
            <Link href="/daily-question" title="Daily Question">
              <Flame size={18} />
              <span>5 câu Hóa mỗi ngày</span>
            </Link>
          </nav>
          <div className="sidebar-footer">
            {sidebarFooter || (
              <>
                <Hand size={21} />
                <strong>Học qua thực hành</strong>
                <p>Thao tác bằng chuột, cảm ứng hoặc cử chỉ tay.</p>
                <Link href="/lab/3d">
                  Khám phá phòng lab <span aria-hidden>↗</span>
                </Link>
              </>
            )}
          </div>
          <div className="sidebar-bottom">
            <span className="status-dot" /> SimLab Education <span>1.0</span>
          </div>
        </aside>
        <main className="workspace-main" id="main-content">
          <div className="workspace-breadcrumb">
            SimLab <span>/</span> {eyebrow || "Không gian học tập"}
          </div>
          <div className="workspace-pageheading">
            <div>
              <h1>{title}</h1>
              {description && <p>{description}</p>}
            </div>
            {actions && <div className="page-actions">{actions}</div>}
          </div>
          {children}
          <footer className="workspace-footer">
            <span>© {new Date().getFullYear()} SimLab Education</span>
            <span>Không gian thực hành khoa học</span>
          </footer>
        </main>
      </div>
    </div>
  );
}
export function StatCard({
  label,
  value,
  detail,
  icon,
}: {
  label: string;
  value: React.ReactNode;
  detail?: string;
  icon: React.ReactNode;
}) {
  return (
    <div className="stat-card">
      <div className="stat-label">
        {label}
        <span>{icon}</span>
      </div>
      <strong className="stat-value">{value}</strong>
      {detail && <span className="stat-detail">{detail}</span>}
    </div>
  );
}
export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="empty-state">
      <div className="empty-state-icon">{icon}</div>
      <h3>{title}</h3>
      <p>{description}</p>
      {action}
    </div>
  );
}
export function Panel({
  title,
  description,
  action,
  children,
  className = "",
}: {
  title?: string;
  description?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={`workspace-panel ${className}`}>
      {title && (
        <div className="panel-heading">
          <div>
            <h2>{title}</h2>
            {description && <p>{description}</p>}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}
