"use client";
import { WorkspaceGuide } from "@/components/workspace/GuideProvider";
import { dashboardGuides } from "@/lib/guideCatalog";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  BarChart2,
  BookOpen,
  CheckCircle2,
  ClipboardList,
  Clock,
  GraduationCap,
  History,
  LayoutDashboard,
  LogOut,
  Plus,
  Search,
} from "lucide-react";
import WorkspaceShell, {
  EmptyState,
  Panel,
  StatCard,
} from "@/components/workspace/WorkspaceShell";
import DataTable from "@/components/workspace/DataTable";
import Modal from "@/components/workspace/Modal";
import { useWorkspaceData } from "@/hooks/useWorkspaceData";
import { useToast } from "@/components/toast";
import {
  getActivity,
  getAssignmentsForStudent,
  getClasses,
  getProgress,
  getStudentJoinedCodes,
  getSubmission,
  joinClass,
  leaveClass,
  type Assignment,
  type ClassRoom,
  type Submission,
} from "@/lib/storage";
import { experiments } from "@/lib/experiments";
import {
  experimentHref,
  formatDate,
  SUBJECT_NAMES,
  submissionScore,
} from "@/lib/workspace";

type View = "overview" | "assignments" | "classes" | "results" | "activity";
const meta: Record<View, { title: string; description: string }> = {
  overview: {
    title: "Không gian học tập",
    description: "Theo dõi bài tập và tiếp tục hành trình thực hành của bạn.",
  },
  assignments: {
    title: "Bài tập của tôi",
    description: "Thực hành, nộp bài và theo dõi yêu cầu của giáo viên.",
  },
  classes: {
    title: "Lớp học của tôi",
    description: "Các lớp bạn đã tham gia và mã mời từ giáo viên.",
  },
  results: {
    title: "Kết quả học tập",
    description: "Xem lại điểm số và câu trả lời sau mỗi bài thực hành.",
  },
  activity: {
    title: "Nhật ký học tập",
    description: "Những bước tiến của bạn qua từng lần thực hành.",
  },
};
export default function StudentDashboard() {
  const { user, loading, refresh } = useWorkspaceData("student");
  const { showToast } = useToast();
  const [view, setView] = useState<View>("overview");
  const [search, setSearch] = useState("");
  const [filterClass, setFilterClass] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  const [page, setPage] = useState(1);
  const [joinOpen, setJoinOpen] = useState(false);
  const [joinError, setJoinError] = useState("");
  const [leaveTarget, setLeaveTarget] = useState<ClassRoom | null>(null);
  const [review, setReview] = useState<{
    assignment: Assignment;
    submission: Submission;
  } | null>(null);
  const classes = getClasses().filter((c) =>
    getStudentJoinedCodes(user?.id || "").includes(c.code),
  );
  const assignments = user ? getAssignmentsForStudent(user.id) : [];
  const activity = user ? getActivity(user.id, 50) : [];
  const progress = user ? getProgress(user.id) : null;
  const submitted = assignments.flatMap((a) => {
    const s = getSubmission(a.id, user?.id || "");
    return s ? [s] : [];
  });
  const pending = assignments.filter(
    (a) => !getSubmission(a.id, user?.id || ""),
  );
  const overdue = pending.filter(
    (a) => a.dueDate && new Date(a.dueDate).getTime() < Date.now(),
  );
  const average = submitted.length
    ? (
        submitted.reduce((n, s) => n + submissionScore(s), 0) / submitted.length
      ).toFixed(1)
    : "—";
  const filtered = assignments.filter(
    (a) =>
      (!filterClass || a.classId === filterClass) &&
      `${a.title} ${experiments.find((e) => e.id === a.experimentId)?.name || ""}`
        .toLocaleLowerCase("vi")
        .includes(search.trim().toLocaleLowerCase("vi")) &&
      (filterStatus === "all" ||
        (filterStatus === "done"
          ? !!getSubmission(a.id, user?.id || "")
          : filterStatus === "overdue"
            ? overdue.some((o) => o.id === a.id)
            : !getSubmission(a.id, user?.id || ""))),
  );
  const upcoming = [...pending]
    .sort(
      (a, b) =>
        (a.dueDate ? new Date(a.dueDate).getTime() : Infinity) -
        (b.dueDate ? new Date(b.dueDate).getTime() : Infinity),
    )
    .slice(0, 5);
  const resultAssignments = assignments.filter((a) =>
    getSubmission(a.id, user?.id || ""),
  );
  const navigate = (id: string) => {
    setView(id as View);
    setSearch("");
    setFilterStatus("all");
    setFilterClass("");
    setPage(1);
  };
  const join = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setJoinError("");
    if (!user) return;
    const code = String(
      new FormData(event.currentTarget).get("code") || "",
    ).trim();
    if (!code) {
      setJoinError("Nhập mã lớp do giáo viên cung cấp.");
      return;
    }
    try {
      const cls = joinClass(user.id, code);
      refresh();
      setJoinOpen(false);
      setView("classes");
      showToast(`Đã tham gia lớp ${cls.name}`);
    } catch (error) {
      setJoinError(
        error instanceof Error
          ? error.message
          : "Không thể tham gia lớp. Vui lòng thử lại.",
      );
    }
  };
  const renderAssignments = (rows: Assignment[]) =>
    rows.length && view === "overview" ? (
      <div className="assignment-previews">
        {rows.map((a) => {
          const exp = experiments.find((e) => e.id === a.experimentId);
          return (
            <div className="assignment-preview" key={a.id}>
              <span className="preview-icon">
                <ClipboardList size={17} />
              </span>
              <div className="preview-content">
                <strong>{a.title}</strong>
                <p>
                  {classes.find((c) => c.id === a.classId)?.name} <span>·</span>{" "}
                  {formatDate(a.dueDate)}
                </p>
                <small>
                  {exp
                    ? `${exp.steps.length} bước thực hành · ${exp.quiz.length} câu hỏi`
                    : "Thực hành khoa học"}
                </small>
              </div>
              {exp && (
                <Link
                  className="ui-button ui-button-primary ui-button-small"
                  href={experimentHref(exp, a.id)}
                >
                  Làm bài <ArrowRight size={13} />
                </Link>
              )}
            </div>
          );
        })}
      </div>
    ) : rows.length ? (
      <div className="table-scroll">
        <DataTable>
          <thead>
            <tr>
              <th>BÀI TẬP THỰC HÀNH</th>
              <th>LỚP HỌC</th>
              <th>HẠN NỘP</th>
              <th>TRẠNG THÁI</th>
              <th>
                <span className="sr-only">Thao tác</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((a) => {
              const exp = experiments.find((e) => e.id === a.experimentId);
              const cls = classes.find((c) => c.id === a.classId);
              const sub = getSubmission(a.id, user?.id || "");
              const late =
                !!a.dueDate && new Date(a.dueDate).getTime() < Date.now();
              return (
                <tr key={a.id}>
                  <td className="cell-title">
                    {a.title}
                    <span className="cell-subtitle">
                      {exp
                        ? `${SUBJECT_NAMES[exp.subject]} · ${exp.steps.length} bước thực hành`
                        : "Thí nghiệm"}
                    </span>
                    {a.targetCondition && (
                      <span className="cell-subtitle" style={{ maxWidth: 330 }}>
                        {a.targetCondition}
                      </span>
                    )}
                  </td>
                  <td className="cell-number">{cls?.name}</td>
                  <td className="cell-number">{formatDate(a.dueDate)}</td>
                  <td>
                    <span
                      className={`ui-badge ${sub ? "ui-badge-green" : late ? "ui-badge-red" : "ui-badge-amber"}`}
                    >
                      {sub
                        ? `Đã nộp · ${submissionScore(sub).toFixed(1)}/10`
                        : late
                          ? "Quá hạn"
                          : "Cần hoàn thành"}
                    </span>
                  </td>
                  <td>
                    {sub ? (
                      <button
                        className="ui-button ui-button-small"
                        onClick={() =>
                          setReview({ assignment: a, submission: sub })
                        }
                      >
                        Xem kết quả
                      </button>
                    ) : exp ? (
                      <Link
                        className="ui-button ui-button-primary ui-button-small"
                        href={experimentHref(exp, a.id)}
                      >
                        Làm bài <ArrowRight size={12} />
                      </Link>
                    ) : (
                      <span className="text-xs text-slate-400">
                        Chưa có nội dung
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </DataTable>
      </div>
    ) : (
      <EmptyState
        icon={<ClipboardList size={23} />}
        title={
          search || filterClass || filterStatus !== "all"
            ? "Không có bài tập phù hợp"
            : assignments.length
              ? "Bạn đã hoàn thành các bài tập"
              : "Chưa có bài tập được giao"
        }
        description={
          search || filterClass || filterStatus !== "all"
            ? "Thử thay đổi từ khóa hoặc bộ lọc."
            : assignments.length
              ? "Bạn có thể khám phá thêm trong thư viện thí nghiệm."
              : "Tham gia lớp học bằng mã mời của giáo viên để nhận bài tập."
        }
        action={
          !assignments.length ? (
            <button className="ui-button" onClick={() => setJoinOpen(true)}>
              <Plus size={14} /> Tham gia lớp học
            </button>
          ) : (
            <Link className="ui-button" href="/">
              Khám phá thư viện
            </Link>
          )
        }
      />
    );
  if (loading || !user || user.role !== "student")
    return (
      <div className="min-h-screen grid place-items-center bg-slate-50">
        <p className="text-sm text-slate-500" role="status">
          Đang tải không gian học tập...
        </p>
      </div>
    );
  return (
    <WorkspaceShell
      title={meta[view].title}
      description={meta[view].description}
      eyebrow="Không gian học sinh"
      active={view}
      onNavigate={navigate}
      navigation={[
        { id: "overview", label: "Tổng quan", icon: <LayoutDashboard /> },
        {
          id: "assignments",
          label: "Bài tập của tôi",
          icon: <ClipboardList />,
          count: pending.length,
        },
        {
          id: "classes",
          label: "Lớp học",
          icon: <GraduationCap />,
          count: classes.length,
        },
        { id: "results", label: "Kết quả học tập", icon: <BarChart2 /> },
        { id: "activity", label: "Nhật ký học tập", icon: <History /> },
      ]}
      actions={
        <>
          <Link className="ui-button" href="/">
            <BookOpen size={16} /> Thư viện thí nghiệm
          </Link>
          <button
            className="ui-button ui-button-primary"
            onClick={() => {
              setJoinError("");
              setJoinOpen(true);
            }}
          >
            <Plus size={16} /> Tham gia lớp
          </button>
        </>
      }
    >
      <WorkspaceGuide guide={dashboardGuides["student-" + view]} />
      {view === "overview" && (
        <div className="stats-grid">
          <StatCard
            label="Bài cần hoàn thành"
            value={pending.length}
            detail={
              overdue.length
                ? `${overdue.length} bài đã quá hạn`
                : "Bài tập chưa nộp"
            }
            icon={<ClipboardList />}
          />
          <StatCard
            label="Bài tập đã nộp"
            value={submitted.length}
            detail={`${assignments.length} bài tập được giao`}
            icon={<CheckCircle2 />}
          />
          <StatCard
            label="Điểm trung bình"
            value={average}
            detail="Thang điểm 10 · Bài đã nộp"
            icon={<BarChart2 />}
          />
          <StatCard
            label="Lớp đang tham gia"
            value={classes.length.toString().padStart(2, "0")}
            detail={`${progress?.reactionsCount || 0} phản ứng đã thực hiện`}
            icon={<GraduationCap />}
          />
        </div>
      )}
      {view === "overview" && (
        <div className="split-layout">
          <Panel
            title="Bài tập cần hoàn thành"
            description="Ưu tiên bài có hạn nộp gần nhất"
            action={
              <button
                className="ui-button ui-button-quiet ui-button-small"
                onClick={() => navigate("assignments")}
              >
                Xem tất cả <ArrowRight size={13} />
              </button>
            }
          >
            {renderAssignments(upcoming)}
          </Panel>
          <div>
            <Panel
              title="Lớp học của tôi"
              action={<span className="ui-badge">{classes.length} lớp</span>}
            >
              {classes.length ? (
                classes.slice(0, 4).map((c) => (
                  <div className="mini-class" key={c.id}>
                    <GraduationCap size={18} />
                    <div>
                      <strong>{c.name}</strong>
                      <small>
                        {SUBJECT_NAMES[c.subject]} · Khối {c.grade}
                      </small>
                    </div>
                    <button
                      className="icon-button"
                      aria-label={`Bài tập lớp ${c.name}`}
                      onClick={() => {
                        navigate("assignments");
                        setFilterClass(c.id);
                      }}
                    >
                      <ArrowRight size={14} />
                    </button>
                  </div>
                ))
              ) : (
                <EmptyState
                  icon={<GraduationCap size={21} />}
                  title="Kết nối với lớp của bạn"
                  description="Nhập mã mời để nhận bài tập từ giáo viên."
                />
              )}
            </Panel>
            <Panel title="Hoạt động gần đây">
              {activity.length ? (
                activity.slice(0, 3).map((a) => (
                  <div className="activity-row" key={a.id}>
                    <History size={16} />
                    <div>
                      <strong>{a.label}</strong>
                      <small>{formatDate(a.at, true)}</small>
                    </div>
                  </div>
                ))
              ) : (
                <div className="panel-body text-xs text-slate-400">
                  Hoạt động thực hành sẽ được ghi nhận tại đây.
                </div>
              )}
            </Panel>
          </div>
        </div>
      )}
      {view === "assignments" && (
        <Panel title="Danh sách bài tập">
          <div className="panel-toolbar">
            <label className="search-input">
              <Search size={15} />
              <input
                aria-label="Tìm bài tập"
                placeholder="Tìm bài tập..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
              />
            </label>
            <select
              className="ui-select"
              aria-label="Lọc lớp học"
              value={filterClass}
              onChange={(e) => {
                setFilterClass(e.target.value);
                setPage(1);
              }}
            >
              <option value="">Tất cả lớp học</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <select
              className="ui-select"
              aria-label="Lọc trạng thái"
              value={filterStatus}
              onChange={(e) => {
                setFilterStatus(e.target.value);
                setPage(1);
              }}
            >
              <option value="all">Tất cả trạng thái</option>
              <option value="todo">Chưa nộp</option>
              <option value="done">Đã nộp</option>
              <option value="overdue">Quá hạn</option>
            </select>
            <span className="toolbar-count">{filtered.length} bài tập</span>
          </div>
          {renderAssignments(filtered.slice((page - 1) * 10, page * 10))}
          <div className="table-footer">
            <span>
              Hiển thị {Math.min((page - 1) * 10 + 1, filtered.length)}–
              {Math.min(page * 10, filtered.length)} / {filtered.length} bài
            </span>
            <div className="flex gap-3">
              <button disabled={page <= 1} onClick={() => setPage(page - 1)}>
                Trước
              </button>
              <span>Trang {page}</span>
              <button
                disabled={page * 10 >= filtered.length}
                onClick={() => setPage(page + 1)}
              >
                Sau
              </button>
            </div>
          </div>
        </Panel>
      )}
      {view === "classes" && (
        <Panel
          title="Các lớp đang tham gia"
          description="Bấm xem bài tập để tập trung vào một lớp"
        >
          {classes.length ? (
            <div className="table-scroll">
              <DataTable>
                <thead>
                  <tr>
                    <th>LỚP HỌC</th>
                    <th>MÔN HỌC</th>
                    <th>MÃ LỚP</th>
                    <th>TIẾN ĐỘ</th>
                    <th>THAO TÁC</th>
                  </tr>
                </thead>
                <tbody>
                  {classes.map((c) => {
                    const list = assignments.filter((a) => a.classId === c.id);
                    const done = list.filter((a) =>
                      getSubmission(a.id, user.id),
                    ).length;
                    return (
                      <tr key={c.id}>
                        <td className="cell-title">
                          {c.name}
                          <span className="cell-subtitle">
                            Khối {c.grade}
                            {c.description ? ` · ${c.description}` : ""}
                          </span>
                        </td>
                        <td>
                          <span className="cell-subject">
                            <i
                              className={`subject-dot ${c.subject}`}
                              style={{ marginLeft: 0 }}
                            />
                            {SUBJECT_NAMES[c.subject]}
                          </span>
                        </td>
                        <td>
                          <span className="class-code">{c.code}</span>
                        </td>
                        <td className="cell-number">
                          {done}/{list.length} bài đã nộp
                        </td>
                        <td>
                          <div className="cell-actions">
                            <button
                              className="ui-button ui-button-small"
                              onClick={() => {
                                navigate("assignments");
                                setFilterClass(c.id);
                              }}
                            >
                              Xem bài tập
                            </button>
                            <button
                              className="icon-button"
                              aria-label={`Rời lớp ${c.name}`}
                              onClick={() => setLeaveTarget(c)}
                            >
                              <LogOut size={15} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </DataTable>
            </div>
          ) : (
            <EmptyState
              icon={<GraduationCap size={23} />}
              title="Bạn chưa tham gia lớp học"
              description="Xin mã mời từ giáo viên và nhập mã để kết nối với lớp của bạn."
              action={
                <button
                  className="ui-button ui-button-primary"
                  onClick={() => setJoinOpen(true)}
                >
                  <Plus size={14} /> Tham gia lớp
                </button>
              }
            />
          )}
        </Panel>
      )}
      {view === "results" && (
        <Panel
          title="Kết quả thực hành"
          description="Điểm đánh giá được tính trên thang điểm 10"
        >
          {resultAssignments.length ? (
            <div className="table-scroll">
              <DataTable>
                <thead>
                  <tr>
                    <th>BÀI TẬP</th>
                    <th>ĐIỂM /10</th>
                    <th>CÂU ĐÚNG</th>
                    <th>ĐÃ NỘP LÚC</th>
                    <th>
                      <span className="sr-only">Chi tiết</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {resultAssignments.map((a) => {
                    const sub = getSubmission(a.id, user.id)!;
                    return (
                      <tr key={a.id}>
                        <td className="cell-title">
                          {a.title}
                          <span className="cell-subtitle">
                            {classes.find((c) => c.id === a.classId)?.name}
                          </span>
                        </td>
                        <td>
                          <span
                            className={`ui-badge ${submissionScore(sub) >= 5 ? "ui-badge-green" : "ui-badge-amber"}`}
                          >
                            {submissionScore(sub).toFixed(1)}
                          </span>
                        </td>
                        <td className="cell-number">
                          {sub.correctCount}/{sub.totalQuestions}
                        </td>
                        <td className="cell-number">
                          {formatDate(sub.submittedAt, true)}
                        </td>
                        <td>
                          <button
                            className="ui-button ui-button-small"
                            onClick={() =>
                              setReview({ assignment: a, submission: sub })
                            }
                          >
                            Xem bài làm <ArrowRight size={12} />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </DataTable>
            </div>
          ) : (
            <EmptyState
              icon={<Award size={23} />}
              title="Chưa có kết quả thực hành"
              description="Hoàn thành và nộp bài tập để xem điểm số của bạn."
              action={
                <button
                  className="ui-button"
                  onClick={() => navigate("assignments")}
                >
                  Đến bài tập
                </button>
              }
            />
          )}
        </Panel>
      )}
      {view === "activity" && (
        <Panel title="Lịch sử hoạt động" description="50 hoạt động gần nhất">
          {activity.length ? (
            activity.map((a) => (
              <div className="activity-row" key={a.id}>
                <History size={17} />
                <div className="flex-1">
                  <strong>{a.label}</strong>
                  {a.detail && <small>{a.detail}</small>}
                  <small>{formatDate(a.at, true)}</small>
                </div>
                {a.xp > 0 && (
                  <span className="ui-badge ui-badge-green">+{a.xp} XP</span>
                )}
              </div>
            ))
          ) : (
            <EmptyState
              icon={<History size={23} />}
              title="Hành trình của bạn bắt đầu từ đây"
              description="Hãy thử một thí nghiệm. Hoạt động và tiến độ của bạn sẽ được ghi nhận."
              action={
                <Link className="ui-button" href="/lab">
                  Bắt đầu thực hành
                </Link>
              }
            />
          )}
        </Panel>
      )}
      {joinOpen && (
        <Modal
          title="Tham gia lớp học"
          description="Nhập mã lớp do giáo viên cung cấp."
          onClose={() => setJoinOpen(false)}
        >
          <form className="ui-form" onSubmit={join}>
            {joinError && (
              <p className="form-error" role="alert">
                {joinError}
              </p>
            )}
            <label className="form-field">
              Mã tham gia lớp
              <input
                name="code"
                required
                autoFocus
                autoComplete="off"
                maxLength={12}
                placeholder="Ví dụ: 123456"
                style={{
                  fontFamily: "Consolas, monospace",
                  letterSpacing: 3,
                  fontSize: 22,
                }}
              />
              <small>
                Mỗi lớp có một mã riêng. Hỏi giáo viên nếu bạn chưa có mã.
              </small>
            </label>
            <div className="form-actions">
              <button
                type="button"
                className="ui-button"
                onClick={() => setJoinOpen(false)}
              >
                Hủy
              </button>
              <button className="ui-button ui-button-primary" type="submit">
                Tham gia lớp <ArrowRight size={14} />
              </button>
            </div>
          </form>
        </Modal>
      )}
      {leaveTarget && (
        <Modal title="Rời lớp học" onClose={() => setLeaveTarget(null)}>
          <div className="ui-form">
            <p className="text-sm text-slate-500">
              Bạn muốn rời lớp <strong>{leaveTarget.name}</strong>? Bạn có thể
              tham gia lại bằng mã lớp.
            </p>
            <div className="form-actions">
              <button
                className="ui-button"
                onClick={() => setLeaveTarget(null)}
              >
                Ở lại
              </button>
              <button
                className="ui-button ui-button-danger"
                onClick={() => {
                  leaveClass(user.id, leaveTarget.code);
                  setLeaveTarget(null);
                  refresh();
                  showToast("Đã rời lớp học", "info");
                }}
              >
                Rời lớp
              </button>
            </div>
          </div>
        </Modal>
      )}
      {review && (
        <Modal
          title="Kết quả bài thực hành"
          description={review.assignment.title}
          onClose={() => setReview(null)}
          wide
        >
          <div className="ui-form">
            <div className="form-note">
              <strong>
                {submissionScore(review.submission).toFixed(1)} / 10 điểm
              </strong>{" "}
              · Đúng {review.submission.correctCount}/
              {review.submission.totalQuestions} câu ·{" "}
              {formatDate(review.submission.submittedAt, true)}
            </div>
            {(
              review.assignment.customQuiz ||
              experiments.find((e) => e.id === review.assignment.experimentId)
                ?.quiz ||
              []
            ).map((q, index) => {
              const answer = review.submission.answers[index];
              const correct = answer === q.correctIndex;
              return (
                <section
                  key={index}
                  className="mb-5 border-b border-slate-100 pb-4"
                >
                  <h3 className="text-sm font-semibold mb-2">
                    {index + 1}. {q.question}
                  </h3>
                  <p
                    className={`text-xs ${correct ? "text-emerald-700" : "text-rose-600"}`}
                  >
                    Bạn chọn:{" "}
                    {Number.isInteger(answer)
                      ? q.options[answer] || "Chưa trả lời"
                      : "Chưa trả lời"}{" "}
                    · {correct ? "Chính xác" : "Chưa chính xác"}
                  </p>
                  {!correct && (
                    <p className="text-xs text-emerald-700 mt-2">
                      Đáp án đúng: {q.options[q.correctIndex]}
                    </p>
                  )}
                  <p className="text-xs text-slate-500 mt-2 leading-relaxed">
                    {q.explanation}
                  </p>
                </section>
              );
            })}
            {review.submission.feedback && (
              <p className="form-note">{review.submission.feedback}</p>
            )}
            <div className="form-actions">
              <button className="ui-button" onClick={() => setReview(null)}>
                Đóng kết quả
              </button>
            </div>
          </div>
        </Modal>
      )}
    </WorkspaceShell>
  );
}
