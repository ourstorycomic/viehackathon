"use client";
import React, { useMemo, useState } from "react";
import Image from "next/image";
import { videoPoster } from "@/lib/videoPosters";
import {
  experimentVideos,
  experimentVideoTitle,
  videoDemo,
  relatedVideosForReaction,
} from "@/lib/experimentVideos";
import coverage from "@/data/reaction-media-coverage.json";
import type { ReactionResult, RealVideoDemo } from "@/lib/reactions";
import ReactionEffects from "./ReactionEffects";
import RealReactionVideoModal from "./RealReactionVideoModal";
import VideoAttribution from "./VideoAttribution";
import Modal from "./workspace/Modal";
import {
  VIDEO_GROUPS,
  searchExperimentVideos,
  videoGroup,
} from "@/lib/videoCatalog";
import "./ExperimentMedia.css";

const emptyReaction: ReactionResult = {
  type: "none",
  equation: "",
  equationHtml: "",
  description: "",
  effects: [],
  products: [],
  observations: [],
  heatChange: "none",
};
function VideoThumbnail({url}:{url:string}) {
  const poster=videoPoster(url);
  return <span className="video-thumbnail">{poster ? <Image unoptimized src={poster.src} width={480} height={270} alt="" loading="lazy"/> : <span>Ảnh xem trước chưa có</span>}<span className="video-thumbnail-play" aria-hidden="true">▶</span>{poster&&<small>{Math.floor(poster.duration/60)}:{String(Math.floor(poster.duration%60)).padStart(2,"0")}</small>}</span>;
}
export function ExperimentVideoLibrary() {
  const [open, setOpen] = useState(false),
    [query, setQuery] = useState(""),
    [group, setGroup] = useState<string>(VIDEO_GROUPS[0]);
  const [selected, setSelected] = useState<
    (typeof experimentVideos)[number] | null
  >(null);
  const matching = useMemo(
    () => searchExperimentVideos(query, group),
    [query, group],
  );
  return (
    <>
      <button type="button" data-hand-action onClick={() => setOpen(true)}>
        Video th&#237; nghi&#7879;m &#183; {experimentVideos.length}
      </button>
      {open && (
        <Modal
          wide
          title="Thư viện video thí nghiệm"
          description="Chọn chủ đề, tìm thí nghiệm và mở video để đối chiếu quan sát."
          onClose={() => setOpen(false)}
        >
          <div className="video-library-layout">
            <nav className="video-library-groups" aria-label="Chủ đề video">
              {VIDEO_GROUPS.map((item) => (
                <button
                  key={item}
                  aria-pressed={group === item}
                  onClick={() => setGroup(item)}
                >
                  <span>{item}</span>
                  <small>{searchExperimentVideos("", item).length}</small>
                </button>
              ))}
            </nav>
            <div className="video-library-results">
              <label className="video-library-search">
                <span>T&#236;m video</span>
                <input
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Sắt, kết tủa, đồng, đổi màu…"
                />
              </label>
              <p>
                {matching.length} video &#183; Ch&#7881; t&#7843;i n&#7897;i
                dung khi m&#7903; xem.
              </p>
              <details className="video-coverage-note">
                <summary>{coverage.summary.pairsWithVideo}/{coverage.summary.supportedPairs} cặp chất có video · Xem phần còn thiếu</summary>
                <p>Số video trong thư viện không phải số phản ứng đã có video. Hiện còn {coverage.summary.pairsMissingVideo} cặp trong bộ mô phỏng chưa có video đúng cặp. Video cùng cặp vẫn cần đối chiếu điều kiện trong ghi chú.</p>
                <div className="video-coverage-missing" aria-label="Các cặp chưa có video">
                  {coverage.pairs.filter((pair) => !pair.videoUrl).map((pair) => <span key={pair.id}>{pair.chemicals}</span>)}
                </div>
              </details>
              <div className="video-library-rows">
                {matching.map((video) => (
                  <button
                    key={video.id}
                    onClick={() => {
                      setOpen(false);
                      setSelected(video);
                    }}
                  >
                    <VideoThumbnail url={video.url}/>
                    <span>
                      <strong>{experimentVideoTitle(video)}</strong>
                      <small>
                        {videoGroup(video)} &#183; {video.author} &#183; {video.license}
                      </small>
                    </span>
                    <span>Xem &#8599;</span>
                  </button>
                ))}
              </div>
              {!matching.length && (
                <p>
                  Kh&#244;ng c&#243; video ph&#249; h&#7907;p. H&#227;y
                  th&#7917; t&#7915; kh&#243;a kh&#225;c.
                </p>
              )}
            </div>
          </div>
        </Modal>
      )}
      {selected && (
        <RealReactionVideoModal
          isOpen
          onClose={() => {
            setSelected(null);
            setOpen(true);
          }}
          video={videoDemo(selected)}
          reaction={emptyReaction}
        />
      )}
    </>
  );
}

export function ReactionVideoResources({reaction,compact=false}:{reaction:ReactionResult;compact?:boolean}) {
  const [selected,setSelected]=useState<RealVideoDemo|null>(null);
  const related=useMemo(()=>relatedVideosForReaction(reaction),[reaction]);
  return <section className={`reaction-video-resources ${compact ? "is-compact" : ""}`} aria-label="Video đối chiếu phản ứng">
    {!compact && <h3>Đối chiếu với thí nghiệm thật</h3>}
    {reaction.realVideo ? <div className="reaction-video-primary">
      <span>{reaction.realVideo.match === "different-conditions" ? "Cùng cặp chất · điều kiện video khác" : "Video cùng cặp chất"}</span>
      {!compact && <><strong>{reaction.realVideo.title}</strong><p>{reaction.realVideo.description}</p></>}
      <button className="video-resource-card" data-hand-action onClick={()=>setSelected(reaction.realVideo!)}><VideoThumbnail url={reaction.realVideo.url}/><span><strong>{reaction.realVideo.title}</strong><small>Xem video đối chiếu phản ứng</small></span></button>
      <VideoAttribution video={reaction.realVideo}/>
    </div> : <p className="reaction-video-missing">Chưa có video đúng cặp chất này. Các video bên dưới minh họa hiện tượng liên quan, có chất hoặc điều kiện khác.</p>}
    {related.length>0 && <details open={!compact} className="reaction-related-videos">
      <summary>Video tham khảo cùng hiện tượng</summary>
      <div>{related.map((video)=><button key={video.url} className="video-resource-card" data-hand-action onClick={()=>setSelected(video)}><VideoThumbnail url={video.url}/><span><strong>{video.title}</strong><small>Tham khảo · khác cặp chất hoặc điều kiện</small></span></button>)}</div>
    </details>}
    {!compact && <ExperimentVideoLibrary/>}
    {selected && <RealReactionVideoModal isOpen onClose={()=>setSelected(null)} video={selected} reaction={selected.match === "related" ? emptyReaction : reaction}/>}
  </section>;
}
export function ReactionFloatingNote({
  reaction,
  onDetails,
}: {
  reaction: ReactionResult;
  onDetails: () => void;
}) {
  const [collapsed, setCollapsed] = useState(false);
  return (
    <>
      <aside
        className={`reaction-floating-note ${collapsed ? "is-collapsed" : ""}`}
        aria-label="Giải thích phản ứng"
      >
        <header>
          <span>
            {reaction.unverified
              ? "CHƯA CÓ DỮ LIỆU"
              : reaction.pendingConditions
                ? "CHƯA ĐỦ ĐIỀU KIỆN"
                : "ĐỐI CHIẾU HIỆN TƯỢNG"}
          </span>
          <button
            aria-label={collapsed ? "Mở giải thích" : "Thu gọn giải thích"}
            onClick={() => setCollapsed((value) => !value)}
          >
            {collapsed ? "+" : "−"}
          </button>
        </header>
        {!collapsed && (
          <>
            <strong>{reaction.equation}</strong>
            <p>{reaction.description}</p>
            <ReactionEffects reaction={reaction}/>
            {reaction.conditions?.length ? (
              <small>{reaction.conditions.join(" · ")}</small>
            ) : null}
            <div>
              <button data-hand-action onClick={onDetails}>
                Công thức & giải thích
              </button>
            </div>
            <ReactionVideoResources key={reaction.equation} reaction={reaction} compact/>
          </>
        )}
      </aside>
    </>
  );
}
