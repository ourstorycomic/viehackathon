"use client";
import { WorkspaceGuide } from "@/components/workspace/GuideProvider";
import { guides, physicsPracticeGuides } from "@/lib/guideCatalog";

import React, { useEffect, useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, Search } from "lucide-react";
import Pendulum from "./Pendulum";
import Circuit from "./Circuit";
import Optics from "./Optics";
import Physics2DWorkbench from "./Physics2DWorkbench";
import LabHeader from "@/components/LabHeader";
import {
  PHYSICS_2D_LESSONS,
  PHYSICS_2D_GROUPS,
  physics2DLesson,
  searchPhysics2DLessons,
  type Physics2DId,
} from "@/lib/physics2dCatalog";
import { PhysicsLessonContext } from "@/components/workspace/PhysicsLessonSupport";
import PhysicsLessonIllustration from "@/components/workspace/PhysicsLessonIllustration";
import PracticeFooter from "@/components/workspace/PracticeFooter";
import "../physics2d.css";

export default function Physics2DPage({
  initialId,
}: {
  initialId: Physics2DId | null;
}) {
  const [selected, setSelected] = useState<Physics2DId | null>(initialId),
    [category, setCategory] = useState("Tất cả"),
    [query, setQuery] = useState("");
  useEffect(() => setSelected(initialId), [initialId]);
  useEffect(() => {
    const back = () =>
      setSelected(
        physics2DLesson(new URLSearchParams(window.location.search).get("mode"))
          ?.id ?? null,
      );
    window.addEventListener("popstate", back);
    return () => window.removeEventListener("popstate", back);
  }, []);
  const choose = (id: Physics2DId | null) => {
    setSelected(id);
    const url = new URL(window.location.href);
    if (id) url.searchParams.set("mode", id);
    else url.searchParams.delete("mode");
    window.history.pushState(null, "", url);
  };
  const lesson = physics2DLesson(selected);
  const filtered = useMemo(
    () => searchPhysics2DLessons(query, category),
    [query, category],
  );
  return (
    <>
      <div className="physics-page">
        <WorkspaceGuide
          guide={lesson ? physicsPracticeGuides[lesson.id] : guides.physics}
        />
        <LabHeader currentSubject="physics" />
        <div className="subject-toolbar">
          <div>
            <h1>{lesson ? lesson.title : "Phòng thực hành Vật lý 2D"}</h1>
            <p>
              {lesson
                ? `${lesson.category} · Mô phỏng, đo và đối chiếu`
                : `${PHYSICS_2D_LESSONS.length} bài thực hành · ${PHYSICS_2D_GROUPS.length} nhóm nội dung · Có quy trình khảo sát và tự kiểm tra`}
            </p>
          </div>
          {lesson && (
            <button className="ui-button" onClick={() => choose(null)}>
              <ArrowLeft size={15} />
              Đổi bài thực hành
            </button>
          )}
        </div>
        <main id="tour-physics-main" className="physics-main">
          {lesson ? (
            <PhysicsLessonContext.Provider value={lesson}>
              {selected === "pendulum" ? (
                <Pendulum />
              ) : selected === "circuit" ? (
                <Circuit />
              ) : selected === "optics" ? (
                <Optics />
              ) : (
                <Physics2DWorkbench key={lesson.id} lesson={lesson} />
              )}
            </PhysicsLessonContext.Provider>
          ) : (
            <section
              className="physics-catalog"
              aria-label="Danh mục bài thực hành Vật lý 2D"
            >
              <div className="physics-catalog-heading">
                <div>
                  <h2>Chọn bài thực hành</h2>
                  <p>
                    Mỗi bài có thông số riêng, kết quả đo, phương trình và sổ số
                    liệu.
                  </p>
                </div>
                <label className="physics-catalog-search">
                  <Search size={17} />
                  <input
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Tìm bài, hiện tượng, công thức…"
                    aria-label="Tìm bài thực hành Vật lý"
                  />
                </label>
              </div>
              <div className="physics-catalog-body">
                <nav
                  className="physics-catalog-groups"
                  aria-label="Nhóm nội dung Vật lý"
                >
                  {["Tất cả", ...PHYSICS_2D_GROUPS].map((group) => (
                    <button
                      key={group}
                      aria-pressed={category === group}
                      onClick={() => setCategory(group)}
                    >
                      <span>{group}</span>
                      <small>
                        {group === "Tất cả"
                          ? PHYSICS_2D_LESSONS.length
                          : PHYSICS_2D_LESSONS.filter(
                              (l) => l.category === group,
                            ).length}
                      </small>
                    </button>
                  ))}
                </nav>
                <div className="physics-catalog-results">
                  <div className="physics-catalog-count">
                    {filtered.length} bài phù hợp
                    <span>Chọn để mở bàn thực hành</span>
                  </div>
                  {filtered.map((l) => (
                    <button
                      className="physics-catalog-row"
                      key={l.id}
                      onClick={() => choose(l.id)}
                    >
                      <PhysicsLessonIllustration id={l.id} />
                      <span className="physics-lesson-number">
                        {String(PHYSICS_2D_LESSONS.indexOf(l) + 1).padStart(
                          2,
                          "0",
                        )}
                      </span>
                      <span>
                        <strong>{l.title}</strong>
                        <small>{l.summary}</small>
                      </span>
                      <span className="physics-row-category">{l.category}</span>
                      <ArrowRight size={17} />
                    </button>
                  ))}
                  {!filtered.length && (
                    <div className="physics-catalog-empty">
                      <p>Không có bài phù hợp với bộ lọc.</p>
                      <button
                        className="ui-button"
                        onClick={() => {
                          setQuery("");
                          setCategory("Tất cả");
                        }}
                      >
                        Xem tất cả bài thực hành
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </section>
          )}
        </main>
      </div>
      <PracticeFooter />
    </>
  );
}
