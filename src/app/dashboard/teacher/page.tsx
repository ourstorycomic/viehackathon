"use client";
import { WorkspaceGuide } from "@/components/workspace/GuideProvider";
import { dashboardGuides } from "@/lib/guideCatalog";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  BarChart2,
  BookOpen,
  CheckCircle2,
  ClipboardList,
  Copy,
  Download,
  Eye,
  GraduationCap,
  LayoutDashboard,
  Plus,
  Search,
  Trash2,
  Users,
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
  createAssignment,
  createClass,
  deleteClass,
  getAssignmentsForClass,
  getClasses,
  getStudentsForClass,
  getSubmissionsForAssignment,
  type Assignment,
  type ClassRoom,
  type Submission,
} from "@/lib/storage";
import { experiments, type QuizQuestion } from "@/lib/experiments";
import {
  exportCSV,
  formatDate,
  SUBJECT_NAMES,
  submissionScore,
} from "@/lib/workspace";

type View = "overview" | "classes" | "assignments" | "results";
const viewMeta: Record<View, { title: string; description: string }> = {
  overview: {
    title: "Tổng quan giảng dạy",
    description: "Theo dõi lớp học, bài tập và tiến độ thực hành tại một nơi.",
  },
  classes: {
    title: "Quản lý lớp học",
    description: "Tổ chức lớp, chia sẻ mã mời và theo dõi từng học sinh.",
  },
  assignments: {
    title: "Bài tập thực hành",
    description: "Giao thí nghiệm và theo dõi tình hình nộp bài của lớp.",
  },
  results: {
    title: "Kết quả học tập",
    description: "Điểm số, bài nộp và nhật ký thực hành của học sinh.",
  },
};
export default function TeacherDashboard() {
  const { user, loading, refresh } = useWorkspaceData("teacher");
  const { showToast } = useToast();
  const [view, setView] = useState<View>("overview");
  const [search, setSearch] = useState("");
  const [subjectFilter, setSubjectFilter] = useState("");
  const [gradeFilter, setGradeFilter] = useState("");
  const [classFilter, setClassFilter] = useState("");
  const [page, setPage] = useState(1);
  const [modal, setModal] = useState<"class" | "assignment" | null>(null);
  const [error, setError] = useState("");
  const [roster, setRoster] = useState<ClassRoom | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ClassRoom | null>(null);
  const [detailSubmission, setDetailSubmission] = useState<Submission | null>(
    null,
  );
  const [resultAssignment, setResultAssignment] = useState("");
  const [assignmentClass, setAssignmentClass] = useState("");
  const [experimentId, setExperimentId] = useState("");
  const [customQuiz, setCustomQuiz] = useState<QuizQuestion[]>([]);
  const [customEnabled, setCustomEnabled] = useState(false);
  const [insight, setInsight] = useState<{
    title: string;
    content: string;
  } | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const classes = getClasses().filter((c) => c.teacherId === user?.id);
  const assignments = classes
    .flatMap((c) => getAssignmentsForClass(c.id))
    .sort((a, b) => b.createdAt - a.createdAt);
  const submissions = assignments.flatMap((a) =>
    getSubmissionsForAssignment(a.id),
  );
  const students = new Map(
    classes.flatMap((c) => getStudentsForClass(c.id)).map((s) => [s.id, s]),
  );
  const average = submissions.length
    ? (
        submissions.reduce((sum, s) => sum + submissionScore(s), 0) /
        submissions.length
      ).toFixed(1)
    : "—";
  const activeClass = classes.find((c) => c.id === assignmentClass);
  const availableExperiments = experiments.filter(
    (e) => e.subject === activeClass?.subject && e.grade === activeClass?.grade,
  );
  const selectedExperiment = experiments.find((e) => e.id === experimentId);
  const query = search.trim().toLocaleLowerCase("vi");
  const filteredClasses = classes.filter(
    (c) =>
      (!subjectFilter || c.subject === subjectFilter) &&
      (!gradeFilter || c.grade === Number(gradeFilter)) &&
      `${c.name} ${c.code} ${c.description || ""}`
        .toLocaleLowerCase("vi")
        .includes(query),
  );
  const filteredAssignments = assignments.filter(
    (a) =>
      (!classFilter || a.classId === classFilter) &&
      `${a.title} ${classes.find((c) => c.id === a.classId)?.name || ""}`
        .toLocaleLowerCase("vi")
        .includes(query),
  );
  const visibleAssignments =
    view === "overview"
      ? assignments.slice(0, 5)
      : filteredAssignments.slice((page - 1) * 10, page * 10);
  const selectedResult = assignments.find((a) => a.id === resultAssignment);
  const resultStudents = selectedResult
    ? getStudentsForClass(selectedResult.classId)
    : [];
  const resultSubmissions = selectedResult
    ? getSubmissionsForAssignment(selectedResult.id)
    : [];
  const navigate = (id: string) => {
    setView(id as View);
    setSearch("");
    setPage(1);
    setRoster(null);
  };
  const openClass = () => {
    setError("");
    setModal("class");
  };
  const openAssignment = (classId = "") => {
    setError("");
    setAssignmentClass(classId || classes[0]?.id || "");
    setExperimentId("");
    setCustomQuiz([]);
    setCustomEnabled(false);
    setModal("assignment");
  };
  const copyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      showToast("Đã sao chép mã lớp");
    } catch {
      showToast(`Mã lớp: ${code}`, "info");
    }
  };
  const createClassHandler = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    if (!user) return;
    const data = new FormData(event.currentTarget);
    const name = String(data.get("name") || "").trim();
    if (!name) {
      setError("Vui lòng nhập tên lớp học.");
      return;
    }
    const cls = createClass({
      name,
      teacherId: user.id,
      grade: Number(data.get("grade")),
      subject: String(data.get("subject")) as ClassRoom["subject"],
      description: String(data.get("description") || "").trim() || undefined,
    });
    refresh();
    setModal(null);
    setView("classes");
    showToast(`Đã tạo lớp ${cls.name}. Mã mời: ${cls.code}`);
  };
  const createAssignmentHandler = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    if (!user) return;
    const data = new FormData(event.currentTarget);
    if (
      !activeClass ||
      !selectedExperiment ||
      !availableExperiments.some((e) => e.id === experimentId)
    ) {
      setError("Chọn lớp học và thí nghiệm phù hợp với môn, khối lớp.");
      return;
    }
    const dueDate = String(data.get("dueDate") || "");
    if (dueDate && new Date(dueDate).getTime() <= Date.now()) {
      setError("Hạn nộp bài cần ở thời điểm trong tương lai.");
      return;
    }
    if (
      customEnabled &&
      (!customQuiz.length ||
        customQuiz.some(
          (q) => !q.question.trim() || q.options.some((o) => !o.trim()),
        ))
    ) {
      setError(
        "Điền đầy đủ câu hỏi và các lựa chọn, hoặc tắt bộ câu hỏi riêng.",
      );
      return;
    }
    createAssignment({
      classId: activeClass.id,
      teacherId: user.id,
      experimentId,
      title: String(data.get("title") || "").trim() || selectedExperiment.name,
      dueDate: dueDate ? new Date(dueDate).toISOString() : undefined,
      targetCondition: String(data.get("target") || "").trim() || undefined,
      safetyRubric: String(data.get("safety") || "")
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean),
      customQuiz: customEnabled ? customQuiz : undefined,
    });
    refresh();
    setModal(null);
    setView("assignments");
    showToast("Đã giao bài cho lớp");
  };
  const exportResults = () => {
    if (!selectedResult) return;
    exportCSV(`ket-qua-${selectedResult.id}.csv`, [
      [
        "Học sinh",
        "Email",
        "Lớp",
        "Bài tập",
        "Trạng thái",
        "Điểm /10",
        "Đúng",
        "Tổng câu",
        "Thời gian nộp",
        "Lỗi an toàn",
      ],
      ...resultStudents.map((s) => {
        const sub = resultSubmissions.find((r) => r.studentId === s.id);
        return [
          s.name,
          s.email,
          classes.find((c) => c.id === selectedResult.classId)?.name || "",
          selectedResult.title,
          sub ? "Đã nộp" : "Chưa nộp",
          sub ? submissionScore(sub) : "",
          sub?.correctCount ?? "",
          sub?.totalQuestions ?? "",
          sub ? formatDate(sub.submittedAt, true) : "",
          sub?.safetyErrors.join("; ") || "",
        ];
      }),
    ]);
  };
  const requestInsight = async (
    requestType: "blindspots" | "learning_gain_report",
  ) => {
    if (!selectedResult || !resultSubmissions.length || analyzing) return;
    setAnalyzing(true);
    const title =
      requestType === "blindspots"
        ? "Phân tích bài nộp"
        : "Báo cáo kết quả học tập";
    setInsight({ title, content: "Đang phân tích dữ liệu bài thực hành..." });
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 30000);
    try {
      const questions = selectedResult.customQuiz?.length
        ? selectedResult.customQuiz
        : experiments.find((e) => e.id === selectedResult.experimentId)?.quiz ||
          [];
      const response = await fetch("/api/ai/teacher-insights", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          requestType,
          assignmentTitle: selectedResult.title,
          submissions: resultSubmissions.map((submission, index) => ({
            studentName: `Học sinh ${index + 1}`,
            score: submissionScore(submission),
            mistakes: [
              ...submission.safetyErrors,
              ...questions
                .filter(
                  (question, i) =>
                    submission.answers[i] !== question.correctIndex,
                )
                .map((question) => question.question),
            ],
          })),
        }),
      });
      const data = await response.json();
      if (!response.ok)
        throw new Error(data.error || "Chưa thể tạo báo cáo lúc này.");
      const content =
        data.report ||
        [
          data.summary,
          ...(data.blindspots || []).map(
            (item: {
              topic?: string;
              failureRate?: string;
              rootCause?: string;
              actionPlan?: string;
            }) =>
              [item.topic, item.failureRate, item.rootCause, item.actionPlan]
                .filter(Boolean)
                .join(" — "),
          ),
          data.quickTeacherNote,
          data.pedagogicalRecommendation,
        ]
          .filter(Boolean)
          .join("\n\n");
      setInsight({
        title,
        content: content || "Chưa có đủ dữ liệu để tạo phân tích.",
      });
    } catch (error) {
      setInsight({
        title,
        content:
          error instanceof Error && error.name !== "AbortError"
            ? error.message
            : "Kết nối hết thời gian chờ. Bạn có thể thử lại.",
      });
    } finally {
      clearTimeout(timeout);
      setAnalyzing(false);
    }
  };
  const assignmentTable = (rows: Assignment[]) =>
    rows.length && view === "overview" ? (
      <div className="assignment-previews">
        {rows.map((a) => {
          const total = getStudentsForClass(a.classId).length;
          const done = getSubmissionsForAssignment(a.id).length;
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
                <div className="inline-progress">
                  <div className="progress-track">
                    <div
                      className="progress-fill"
                      style={{
                        width: `${total ? Math.min((done / total) * 100, 100) : 0}%`,
                      }}
                    />
                  </div>
                  <small>
                    {done}/{total} học sinh đã nộp
                  </small>
                </div>
              </div>
              <button
                className="icon-button"
                aria-label={`Kết quả ${a.title}`}
                onClick={() => {
                  navigate("results");
                  setResultAssignment(a.id);
                }}
              >
                <ArrowRight size={16} />
              </button>
            </div>
          );
        })}
      </div>
    ) : rows.length ? (
      <div className="table-scroll">
        <DataTable>
          <thead>
            <tr>
              <th>BÀI TẬP</th>
              <th>LỚP HỌC</th>
              <th>HẠN NỘP</th>
              <th>TIẾN ĐỘ NỘP</th>
              <th>TRẠNG THÁI</th>
              <th>
                <span className="sr-only">Thao tác</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((a) => {
              const cls = classes.find((c) => c.id === a.classId);
              const total = getStudentsForClass(a.classId).length;
              const done = getSubmissionsForAssignment(a.id).length;
              const expired =
                !!a.dueDate && new Date(a.dueDate).getTime() < Date.now();
              return (
                <tr key={a.id}>
                  <td className="cell-title">
                    {a.title}
                    <span className="cell-subtitle">
                      {experiments.find((e) => e.id === a.experimentId)?.name}
                    </span>
                  </td>
                  <td className="cell-number">{cls?.name}</td>
                  <td className="cell-number">{formatDate(a.dueDate)}</td>
                  <td>
                    <div className="inline-progress">
                      <div className="progress-track">
                        <div
                          className="progress-fill"
                          style={{
                            width: `${total ? Math.min((done / total) * 100, 100) : 0}%`,
                          }}
                        />
                      </div>
                      <span>
                        {done}/{total}
                      </span>
                    </div>
                  </td>
                  <td>
                    <span
                      className={`ui-badge ${expired ? "ui-badge-amber" : "ui-badge-green"}`}
                    >
                      {expired ? "Đã đến hạn" : "Đang giao"}
                    </span>
                  </td>
                  <td>
                    <button
                      className="ui-button ui-button-small"
                      onClick={() => {
                        navigate("results");
                        setResultAssignment(a.id);
                      }}
                    >
                      Xem kết quả <ArrowRight size={12} />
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
        icon={<ClipboardList size={22} />}
        title={query ? "Không tìm thấy bài tập" : "Chưa có bài tập"}
        description={
          query
            ? "Thử từ khóa khác hoặc chọn một lớp khác."
            : "Chọn thí nghiệm và giao bài thực hành đầu tiên cho lớp."
        }
        action={
          !query && (
            <button
              className="ui-button"
              onClick={() => openAssignment()}
              disabled={!classes.length}
            >
              <Plus size={15} /> Giao bài mới
            </button>
          )
        }
      />
    );
  if (loading || !user || user.role !== "teacher")
    return (
      <div className="min-h-screen grid place-items-center bg-slate-50">
        <p className="text-sm text-slate-500" role="status">
          Đang tải không gian giảng dạy...
        </p>
      </div>
    );
  return (
    <WorkspaceShell
      title={roster ? roster.name : viewMeta[view].title}
      description={
        roster
          ? `${SUBJECT_NAMES[roster.subject]} · Khối ${roster.grade} · Mã lớp ${roster.code}`
          : viewMeta[view].description
      }
      eyebrow="Không gian giáo viên"
      active={view}
      onNavigate={navigate}
      navigation={[
        { id: "overview", label: "Tổng quan", icon: <LayoutDashboard /> },
        {
          id: "classes",
          label: "Lớp học",
          icon: <Users />,
          count: classes.length,
        },
        {
          id: "assignments",
          label: "Bài tập",
          icon: <ClipboardList />,
          count: assignments.length,
        },
        { id: "results", label: "Kết quả & báo cáo", icon: <BarChart2 /> },
      ]}
      actions={
        <>
          <button
            className="ui-button"
            onClick={() => openAssignment()}
            disabled={!classes.length}
          >
            <ClipboardList size={16} /> Giao bài
          </button>
          <button className="ui-button ui-button-primary" onClick={openClass}>
            <Plus size={16} /> Tạo lớp học
          </button>
        </>
      }
    >
      <WorkspaceGuide guide={dashboardGuides["teacher-" + view]} />
      {(view === "overview" || view === "classes") && (
        <div className="stats-grid">
          <StatCard
            label="Lớp đang quản lý"
            value={classes.length.toString().padStart(2, "0")}
            detail="Lớp học của bạn"
            icon={<GraduationCap />}
          />
          <StatCard
            label="Tổng học sinh"
            value={students.size}
            detail="Học sinh đã tham gia các lớp"
            icon={<Users />}
          />
          <StatCard
            label="Bài tập đã giao"
            value={assignments.length}
            detail={`${submissions.length} lượt nộp bài`}
            icon={<ClipboardList />}
          />
          <StatCard
            label="Điểm trung bình"
            value={average}
            detail="Thang điểm 10 · Bài đã nộp"
            icon={<BarChart2 />}
          />
        </div>
      )}
      {roster ? (
        <Panel
          title="Danh sách học sinh"
          description={roster.description}
          action={
            <button
              className="ui-button ui-button-small"
              onClick={() => setRoster(null)}
            >
              <ArrowLeft size={14} /> Trở về
            </button>
          }
        >
          <div className="panel-toolbar">
            <span className="text-xs text-slate-500">Mã tham gia lớp</span>
            <button
              className="class-code"
              onClick={() => copyCode(roster.code)}
            >
              {roster.code}
              <Copy size={12} />
            </button>
            <button
              className="ui-button ui-button-small"
              onClick={() => openAssignment(roster.id)}
            >
              Giao bài cho lớp
            </button>
          </div>
          {getStudentsForClass(roster.id).length ? (
            <div className="table-scroll">
              <DataTable>
                <thead>
                  <tr>
                    <th>HỌC SINH</th>
                    <th>EMAIL</th>
                    <th>BÀI ĐÃ NỘP</th>
                    <th>ĐIỂM TRUNG BÌNH</th>
                  </tr>
                </thead>
                <tbody>
                  {getStudentsForClass(roster.id).map((student) => {
                    const classSubs = submissions.filter(
                      (s) =>
                        s.studentId === student.id &&
                        getAssignmentsForClass(roster.id).some(
                          (a) => a.id === s.assignmentId,
                        ),
                    );
                    return (
                      <tr key={student.id}>
                        <td className="cell-title">{student.name}</td>
                        <td>{student.email}</td>
                        <td>
                          {classSubs.length}/
                          {getAssignmentsForClass(roster.id).length}
                        </td>
                        <td>
                          {classSubs.length
                            ? (
                                classSubs.reduce(
                                  (n, s) => n + submissionScore(s),
                                  0,
                                ) / classSubs.length
                              ).toFixed(1)
                            : "—"}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </DataTable>
            </div>
          ) : (
            <EmptyState
              icon={<Users size={22} />}
              title="Chưa có học sinh trong lớp"
              description="Gửi mã lớp ở trên cho học sinh. Danh sách sẽ cập nhật khi học sinh tham gia."
            />
          )}
        </Panel>
      ) : (
        <>
          {view === "overview" && (
            <div className="split-layout">
              <Panel
                title="Bài tập gần đây"
                description="Tiến độ thực hành của các lớp"
                action={
                  <button
                    className="ui-button ui-button-quiet ui-button-small"
                    onClick={() => navigate("assignments")}
                  >
                    Tất cả <ArrowRight size={13} />
                  </button>
                }
              >
                {assignmentTable(visibleAssignments)}
              </Panel>
              <Panel
                title="Lớp học của bạn"
                action={<span className="ui-badge">{classes.length} lớp</span>}
              >
                {classes.length ? (
                  classes.slice(0, 5).map((c) => (
                    <div className="mini-class" key={c.id}>
                      <GraduationCap size={18} />
                      <div>
                        <button
                          onClick={() => {
                            setView("classes");
                            setRoster(c);
                          }}
                          className="text-left"
                        >
                          <strong>{c.name}</strong>
                        </button>
                        <small>
                          {SUBJECT_NAMES[c.subject]} ·{" "}
                          {getStudentsForClass(c.id).length} học sinh
                        </small>
                      </div>
                      <button
                        className="icon-button"
                        aria-label={`Xem lớp ${c.name}`}
                        onClick={() => {
                          setView("classes");
                          setRoster(c);
                        }}
                      >
                        <ArrowRight size={14} />
                      </button>
                    </div>
                  ))
                ) : (
                  <EmptyState
                    icon={<GraduationCap size={22} />}
                    title="Bắt đầu với một lớp học"
                    description="Tạo lớp và chia sẻ mã mời với học sinh."
                    action={
                      <button className="ui-button" onClick={openClass}>
                        Tạo lớp đầu tiên
                      </button>
                    }
                  />
                )}
              </Panel>
            </div>
          )}
          {view === "classes" && (
            <Panel
              title="Danh sách lớp học"
              description="Quản lý lớp và học sinh theo môn, khối lớp"
            >
              <div className="panel-toolbar">
                <label className="search-input">
                  <Search size={15} />
                  <input
                    aria-label="Tìm lớp học"
                    placeholder="Tìm tên hoặc mã lớp..."
                    value={search}
                    onChange={(e) => {
                      setSearch(e.target.value);
                      setPage(1);
                    }}
                  />
                </label>
                <select
                  className="ui-select"
                  aria-label="Môn học"
                  value={subjectFilter}
                  onChange={(e) => {
                    setSubjectFilter(e.target.value);
                    setPage(1);
                  }}
                >
                  <option value="">Tất cả môn học</option>
                  {Object.entries(SUBJECT_NAMES).map(([id, name]) => (
                    <option key={id} value={id}>
                      {name}
                    </option>
                  ))}
                </select>
                <select
                  className="ui-select"
                  aria-label="Khối lớp"
                  value={gradeFilter}
                  onChange={(e) => {
                    setGradeFilter(e.target.value);
                    setPage(1);
                  }}
                >
                  <option value="">Tất cả khối lớp</option>
                  {[8, 9, 10, 11, 12].map((g) => (
                    <option key={g} value={g}>
                      Khối {g}
                    </option>
                  ))}
                </select>
                <span className="toolbar-count">
                  {filteredClasses.length} lớp học
                </span>
              </div>
              {filteredClasses.length ? (
                <div className="table-scroll">
                  <DataTable>
                    <thead>
                      <tr>
                        <th>TÊN LỚP HỌC</th>
                        <th>MÔN HỌC</th>
                        <th>MÃ THAM GIA</th>
                        <th>HỌC SINH</th>
                        <th>BÀI TẬP</th>
                        <th>THAO TÁC</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredClasses
                        .slice((page - 1) * 10, page * 10)
                        .map((c) => (
                          <tr key={c.id}>
                            <td className="cell-title">
                              <button
                                className="text-left"
                                onClick={() => setRoster(c)}
                              >
                                {c.name}
                              </button>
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
                              <button
                                className="class-code"
                                title="Sao chép mã lớp"
                                onClick={() => copyCode(c.code)}
                              >
                                {c.code}
                                <Copy size={12} />
                              </button>
                            </td>
                            <td className="cell-number">
                              {getStudentsForClass(c.id).length} học sinh
                            </td>
                            <td className="cell-number">
                              {getAssignmentsForClass(c.id).length} bài tập
                            </td>
                            <td>
                              <div className="cell-actions">
                                <button
                                  className="ui-button ui-button-small"
                                  onClick={() => openAssignment(c.id)}
                                >
                                  Giao bài
                                </button>
                                <button
                                  className="icon-button"
                                  aria-label={`Xem học sinh lớp ${c.name}`}
                                  onClick={() => setRoster(c)}
                                >
                                  <Eye size={16} />
                                </button>
                                <button
                                  className="icon-button"
                                  aria-label={`Xóa lớp ${c.name}`}
                                  onClick={() => setDeleteTarget(c)}
                                >
                                  <Trash2 size={15} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </DataTable>
                </div>
              ) : (
                <EmptyState
                  icon={<Users size={23} />}
                  title={
                    classes.length ? "Không có lớp phù hợp" : "Chưa có lớp học"
                  }
                  description={
                    classes.length
                      ? "Thử đổi từ khóa hoặc bộ lọc."
                      : "Tạo lớp theo môn học, rồi gửi mã mời cho học sinh."
                  }
                  action={
                    !classes.length && (
                      <button
                        className="ui-button ui-button-primary"
                        onClick={openClass}
                      >
                        <Plus size={15} /> Tạo lớp đầu tiên
                      </button>
                    )
                  }
                />
              )}
              <div className="table-footer">
                <span>{filteredClasses.length} lớp học</span>
                <div className="flex gap-3">
                  <button
                    disabled={page <= 1}
                    onClick={() => setPage(page - 1)}
                  >
                    Trước
                  </button>
                  <span>Trang {page}</span>
                  <button
                    disabled={page * 10 >= filteredClasses.length}
                    onClick={() => setPage(page + 1)}
                  >
                    Sau
                  </button>
                </div>
              </div>
            </Panel>
          )}
          {view === "assignments" && (
            <Panel
              title="Tất cả bài tập"
              description="Theo dõi từ lúc giao bài đến khi học sinh hoàn thành"
            >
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
                  aria-label="Lọc theo lớp"
                  value={classFilter}
                  onChange={(e) => {
                    setClassFilter(e.target.value);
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
                <span className="toolbar-count">
                  {filteredAssignments.length} bài tập
                </span>
              </div>
              {assignmentTable(visibleAssignments)}
              <div className="table-footer">
                <span>{filteredAssignments.length} bài tập</span>
                <div className="flex gap-3">
                  <button
                    disabled={page <= 1}
                    onClick={() => setPage(page - 1)}
                  >
                    Trước
                  </button>
                  <span>Trang {page}</span>
                  <button
                    disabled={page * 10 >= filteredAssignments.length}
                    onClick={() => setPage(page + 1)}
                  >
                    Sau
                  </button>
                </div>
              </div>
            </Panel>
          )}
          {view === "results" && (
            <Panel
              title="Bảng kết quả thực hành"
              description="Bao gồm cả học sinh chưa nộp bài"
              action={
                <button
                  className="ui-button ui-button-small"
                  onClick={exportResults}
                  disabled={!selectedResult}
                >
                  <Download size={14} /> Xuất CSV
                </button>
              }
            >
              <div className="panel-toolbar">
                <select
                  className="ui-select"
                  aria-label="Chọn bài tập xem kết quả"
                  value={resultAssignment}
                  onChange={(e) => setResultAssignment(e.target.value)}
                >
                  <option value="">Chọn một bài tập...</option>
                  {assignments.map((a) => (
                    <option key={a.id} value={a.id}>
                      {classes.find((c) => c.id === a.classId)?.name} ·{" "}
                      {a.title}
                    </option>
                  ))}
                </select>
                <button
                  className="ui-button ui-button-small"
                  disabled={!resultSubmissions.length || analyzing}
                  onClick={() => void requestInsight("blindspots")}
                >
                  <BarChart2 size={14} /> Phân tích bài nộp
                </button>
                <button
                  className="ui-button ui-button-small"
                  disabled={!resultSubmissions.length || analyzing}
                  onClick={() => void requestInsight("learning_gain_report")}
                >
                  <BookOpen size={14} /> Tạo báo cáo
                </button>
                {selectedResult && (
                  <span className="toolbar-count">
                    {resultSubmissions.length}/{resultStudents.length} học sinh
                    đã nộp
                  </span>
                )}
              </div>
              {!selectedResult ? (
                <EmptyState
                  icon={<BarChart2 size={23} />}
                  title="Chọn bài tập để xem kết quả"
                  description="Điểm số và nhật ký thao tác của học sinh sẽ hiển thị tại đây."
                />
              ) : resultStudents.length ? (
                <div className="table-scroll">
                  <DataTable>
                    <thead>
                      <tr>
                        <th>HỌC SINH</th>
                        <th>TRẠNG THÁI</th>
                        <th>ĐIỂM /10</th>
                        <th>CÂU ĐÚNG</th>
                        <th>THỜI GIAN NỘP</th>
                        <th>
                          <span className="sr-only">Chi tiết</span>
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {resultStudents.map((s) => {
                        const sub = resultSubmissions.find(
                          (r) => r.studentId === s.id,
                        );
                        return (
                          <tr key={s.id}>
                            <td className="cell-title">
                              {s.name}
                              <span className="cell-subtitle">{s.email}</span>
                            </td>
                            <td>
                              <span
                                className={`ui-badge ${sub ? "ui-badge-green" : "ui-badge-amber"}`}
                              >
                                {sub ? "Đã nộp" : "Chưa nộp"}
                              </span>
                            </td>
                            <td className="cell-number">
                              {sub ? submissionScore(sub).toFixed(1) : "—"}
                            </td>
                            <td className="cell-number">
                              {sub
                                ? `${sub.correctCount}/${sub.totalQuestions}`
                                : "—"}
                            </td>
                            <td className="cell-number">
                              {sub ? formatDate(sub.submittedAt, true) : "—"}
                            </td>
                            <td>
                              {sub && (
                                <button
                                  className="ui-button ui-button-small"
                                  onClick={() => setDetailSubmission(sub)}
                                >
                                  Chi tiết <Eye size={13} />
                                </button>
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
                  icon={<Users size={23} />}
                  title="Lớp chưa có học sinh"
                  description="Chia sẻ mã lớp để học sinh tham gia và thực hành."
                />
              )}
            </Panel>
          )}
        </>
      )}
      {modal === "class" && (
        <Modal
          title="Tạo lớp học"
          description="Mỗi lớp có mã tham gia riêng để gửi cho học sinh."
          onClose={() => setModal(null)}
        >
          <form className="ui-form" onSubmit={createClassHandler}>
            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}
            <label className="form-field">
              Tên lớp học{" "}
              <input
                name="name"
                placeholder="Ví dụ: Hóa học 10A1"
                required
                maxLength={100}
                autoFocus
              />
            </label>
            <div className="form-grid">
              <label className="form-field">
                Môn học
                <select name="subject">
                  {Object.entries(SUBJECT_NAMES).map(([id, name]) => (
                    <option key={id} value={id}>
                      {name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="form-field">
                Khối lớp
                <select name="grade" defaultValue="10">
                  {[8, 9, 10, 11, 12].map((g) => (
                    <option key={g} value={g}>
                      Khối {g}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <label className="form-field">
              Mô tả{" "}
              <span className="text-slate-400 font-normal">
                (không bắt buộc)
              </span>
              <textarea
                name="description"
                rows={3}
                maxLength={400}
                placeholder="Nội dung, mục tiêu của lớp học..."
              />
            </label>
            <div className="form-actions">
              <button
                type="button"
                className="ui-button"
                onClick={() => setModal(null)}
              >
                Hủy
              </button>
              <button type="submit" className="ui-button ui-button-primary">
                <Plus size={15} /> Tạo lớp học
              </button>
            </div>
          </form>
        </Modal>
      )}
      {modal === "assignment" && (
        <Modal
          title="Giao bài thực hành"
          description="Chọn lớp và thí nghiệm phù hợp với chương trình học."
          onClose={() => setModal(null)}
          wide
        >
          <form className="ui-form" onSubmit={createAssignmentHandler}>
            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}
            <div className="form-grid">
              <label className="form-field">
                Lớp nhận bài
                <select
                  value={assignmentClass}
                  onChange={(e) => {
                    setAssignmentClass(e.target.value);
                    setExperimentId("");
                  }}
                  required
                >
                  <option value="">Chọn lớp học</option>
                  {classes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} · {SUBJECT_NAMES[c.subject]} · Khối {c.grade}
                    </option>
                  ))}
                </select>
              </label>
              <label className="form-field">
                Hạn nộp <small>Không bắt buộc</small>
                <input type="datetime-local" name="dueDate" />
              </label>
            </div>
            <label className="form-field">
              Thí nghiệm
              <select
                value={experimentId}
                onChange={(e) => setExperimentId(e.target.value)}
                required
              >
                <option value="">Chọn thí nghiệm</option>
                {availableExperiments.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.name}
                  </option>
                ))}
              </select>
              {activeClass && !availableExperiments.length && (
                <small>
                  Chưa có thí nghiệm cho môn và khối này. Hãy chọn lớp khác.
                </small>
              )}
            </label>
            {selectedExperiment && (
              <div className="form-note">
                <strong>{selectedExperiment.lesson}</strong>
                <br />
                {selectedExperiment.description}
                <br />
                {selectedExperiment.steps.length} bước thực hành ·{" "}
                {selectedExperiment.quiz.length} câu hỏi có sẵn
              </div>
            )}
            <label className="form-field">
              Tên bài tập
              <input
                name="title"
                key={experimentId}
                defaultValue={selectedExperiment?.name || ""}
                placeholder="Tên bài tập hiển thị cho học sinh"
                maxLength={160}
              />
            </label>
            <label className="form-field">
              Yêu cầu thực hành
              <textarea
                name="target"
                rows={2}
                placeholder="Mục tiêu và kết quả cần đạt..."
              />
            </label>
            <details className="mb-4">
              <summary className="text-xs text-slate-500 cursor-pointer mb-3">
                Tiêu chí an toàn và câu hỏi riêng
              </summary>
              <label className="form-field">
                Tiêu chí an toàn
                <textarea
                  name="safety"
                  rows={2}
                  placeholder="Mỗi dòng là một tiêu chí"
                />
              </label>
              <label className="form-checkbox">
                <input
                  type="checkbox"
                  checked={customEnabled}
                  onChange={(e) => setCustomEnabled(e.target.checked)}
                />{" "}
                Sử dụng bộ câu hỏi riêng
              </label>
              {customEnabled && (
                <>
                  {customQuiz.map((q, index) => (
                    <div className="quiz-editor" key={index}>
                      <div className="flex justify-between items-center mb-3">
                        <strong className="text-xs">Câu {index + 1}</strong>
                        <button
                          type="button"
                          className="icon-button"
                          aria-label={`Xóa câu ${index + 1}`}
                          onClick={() =>
                            setCustomQuiz(
                              customQuiz.filter((_, i) => i !== index),
                            )
                          }
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                      <label className="form-field">
                        Nội dung câu hỏi
                        <input
                          value={q.question}
                          onChange={(e) =>
                            setCustomQuiz(
                              customQuiz.map((item, i) =>
                                i === index
                                  ? { ...item, question: e.target.value }
                                  : item,
                              ),
                            )
                          }
                        />
                      </label>
                      <div className="quiz-options">
                        {q.options.map((option, oi) => (
                          <label key={oi}>
                            <input
                              type="radio"
                              name={`answer-${index}`}
                              checked={q.correctIndex === oi}
                              aria-label={`Đáp án đúng ${String.fromCharCode(65 + oi)} câu ${index + 1}`}
                              onChange={() =>
                                setCustomQuiz(
                                  customQuiz.map((item, i) =>
                                    i === index
                                      ? { ...item, correctIndex: oi }
                                      : item,
                                  ),
                                )
                              }
                            />
                            <input
                              type="text"
                              placeholder={`Đáp án ${String.fromCharCode(65 + oi)}`}
                              aria-label={`Lựa chọn ${String.fromCharCode(65 + oi)} câu ${index + 1}`}
                              value={option}
                              onChange={(e) =>
                                setCustomQuiz(
                                  customQuiz.map((item, i) =>
                                    i === index
                                      ? {
                                          ...item,
                                          options: item.options.map((o, j) =>
                                            j === oi ? e.target.value : o,
                                          ),
                                        }
                                      : item,
                                  ),
                                )
                              }
                            />
                          </label>
                        ))}
                      </div>
                      <label className="form-field mt-3">
                        Giải thích
                        <input
                          value={q.explanation}
                          onChange={(e) =>
                            setCustomQuiz(
                              customQuiz.map((item, i) =>
                                i === index
                                  ? { ...item, explanation: e.target.value }
                                  : item,
                              ),
                            )
                          }
                        />
                      </label>
                    </div>
                  ))}
                  <button
                    type="button"
                    className="ui-button ui-button-small"
                    onClick={() =>
                      setCustomQuiz([
                        ...customQuiz,
                        {
                          question: "",
                          options: ["", "", "", ""],
                          correctIndex: 0,
                          explanation: "",
                        },
                      ])
                    }
                  >
                    <Plus size={14} /> Thêm câu hỏi
                  </button>
                </>
              )}
            </details>
            <div className="form-actions">
              <button
                type="button"
                className="ui-button"
                onClick={() => setModal(null)}
              >
                Hủy
              </button>
              <button
                type="submit"
                className="ui-button ui-button-primary"
                disabled={!selectedExperiment}
              >
                <ClipboardList size={15} /> Giao bài cho lớp
              </button>
            </div>
          </form>
        </Modal>
      )}
      {deleteTarget && (
        <Modal title="Xóa lớp học" onClose={() => setDeleteTarget(null)}>
          <div className="ui-form">
            <p className="text-sm text-slate-600">
              Xóa lớp <strong>{deleteTarget.name}</strong> cùng bài tập và bài
              nộp thuộc lớp này? Thao tác này không thể hoàn tác.
            </p>
            <div className="form-actions">
              <button
                className="ui-button"
                onClick={() => setDeleteTarget(null)}
              >
                Giữ lại lớp
              </button>
              <button
                className="ui-button ui-button-danger"
                onClick={() => {
                  deleteClass(deleteTarget.id);
                  setDeleteTarget(null);
                  refresh();
                  showToast("Đã xóa lớp học", "info");
                }}
              >
                Xóa lớp học
              </button>
            </div>
          </div>
        </Modal>
      )}
      {detailSubmission && (
        <Modal
          title="Chi tiết bài nộp"
          description={`${students.get(detailSubmission.studentId)?.name || "Học sinh"} · ${formatDate(detailSubmission.submittedAt, true)}`}
          onClose={() => setDetailSubmission(null)}
          wide
        >
          <div className="ui-form">
            <div className="form-note">
              Điểm:{" "}
              <strong>
                {submissionScore(detailSubmission).toFixed(1)} / 10
              </strong>{" "}
              · Trả lời đúng {detailSubmission.correctCount}/
              {detailSubmission.totalQuestions} câu
            </div>
            <h3 className="text-sm font-semibold mb-3">Nhật ký thực hành</h3>
            {detailSubmission.actionsLog.length ? (
              <ol className="space-y-2 text-xs text-slate-600">
                {detailSubmission.actionsLog.map((log, i) => (
                  <li key={i} className="border-b border-slate-100 py-2">
                    {i + 1}. {log}
                  </li>
                ))}
              </ol>
            ) : (
              <p className="text-xs text-slate-400">Chưa ghi nhận thao tác.</p>
            )}
            <h3 className="text-sm font-semibold mt-5 mb-2">
              An toàn thực hành
            </h3>
            <p className="text-xs text-slate-500">
              {detailSubmission.safetyErrors.length
                ? detailSubmission.safetyErrors.join(" · ")
                : "Không ghi nhận lỗi an toàn."}
            </p>
            {detailSubmission.feedback && (
              <p className="form-note mt-4">{detailSubmission.feedback}</p>
            )}
          </div>
        </Modal>
      )}
      {insight && (
        <Modal
          title={insight.title}
          description="Trợ giảng phân tích dữ liệu bài nộp để hỗ trợ giáo viên."
          onClose={() => setInsight(null)}
          wide
        >
          <div className="ui-form">
            <p
              className="text-sm text-slate-600 leading-relaxed whitespace-pre-wrap"
              role={analyzing ? "status" : undefined}
            >
              {insight.content}
            </p>
            <div className="form-actions">
              <button className="ui-button" onClick={() => setInsight(null)}>
                Đóng báo cáo
              </button>
            </div>
          </div>
        </Modal>
      )}
    </WorkspaceShell>
  );
}
