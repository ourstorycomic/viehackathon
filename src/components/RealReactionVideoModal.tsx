"use client";
import { useEffect, useRef, useState } from "react";
import type { RealVideoDemo, ReactionResult } from "@/lib/reactions";
import { videoPoster } from "@/lib/videoPosters";
import VideoAttribution from "./VideoAttribution";
import "./ExperimentMedia.css";
export default function RealReactionVideoModal({
  isOpen,
  onClose,
  video,
  reaction,
}: {
  isOpen: boolean;
  onClose: () => void;
  video: RealVideoDemo;
  reaction: ReactionResult;
}) {
  const [index, setIndex] = useState(0),
    [failed, setFailed] = useState(false);
  const close = useRef<HTMLButtonElement>(null);
  const dialog = useRef<HTMLElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const urls = [video.url, ...(video.fallbackUrls || [])];
  useEffect(() => {
    if (!isOpen) return;
    setIndex(0);
    setFailed(false);
    const previous = document.activeElement as HTMLElement | null;
    close.current?.focus();
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") onCloseRef.current();
      if (event.key === "Tab") {
        const nodes = dialog.current?.querySelectorAll<HTMLElement>('button, a[href], video[controls]');
        if (!nodes?.length) return;
        const first = nodes[0], last = nodes[nodes.length - 1];
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
      }
    };
    window.addEventListener("keydown", escape);
    return () => {
      window.removeEventListener("keydown", escape);
      previous?.focus();
    };
  }, [isOpen, video.url]);
  if (!isOpen) return null;
  return (
    <div
      className="experiment-media-backdrop"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        ref={dialog}
        className="experiment-video-dialog"
        role="dialog"
        aria-modal="true"
        aria-label={video.title}
      >
        <header>
          <div>
            <small>VIDEO THỰC NGHIỆM · ĐỐI CHIẾU QUAN SÁT</small>
            <h2>{video.title}</h2>
          </div>
          <button
            data-hand-action
            ref={close}
            onClick={onClose}
            aria-label="Đóng video"
          >
            ×
          </button>
        </header>
        <div className="experiment-video-body">
          {video.match === "related" && <p className="experiment-video-comparison">Video tham khảo: chất hoặc điều kiện khác với bàn thực hành đang mở.</p>}
          {video.match === "different-conditions" && <p className="experiment-video-comparison">Video cùng cặp chất nhưng dùng điều kiện khác. Đọc ghi chú trước khi so sánh màu sắc, khí và mức độ phản ứng.</p>}
          {failed ? (
            <p role="alert">
              Không phát được định dạng video trên trình duyệt này. Có thể mở
              trang nguồn bên dưới.
            </p>
          ) : (
            <video
              poster={videoPoster(video.url)?.src}
              key={urls[index]}
              controls
              playsInline
              preload="metadata"
              src={urls[index]}
              onError={() => {
                if (index < urls.length - 1) setIndex((i) => i + 1);
                else setFailed(true);
              }}
            />
          )}
          <p>{video.description}</p>
          {reaction.equation && (
            <div className="experiment-video-equation"><small>Phương trình trong mô phỏng đang chọn</small><p>{reaction.equation}</p></div>
          )}
          {reaction.conditions?.length ? (
            <p>
              <b>Điều kiện đang xét:</b> {reaction.conditions.join("; ")}
            </p>
          ) : null}
          {reaction.observations.length > 0 && (
            <ul aria-label="Hiện tượng trong mô phỏng đang chọn">
              {reaction.observations.map((item, i) => (
                <li key={i}>{item}</li>
              ))}
            </ul>
          )}
          {video.safetyWarning && (
            <p className="experiment-video-safety">{video.safetyWarning}</p>
          )}
          <footer>
            <VideoAttribution video={video}/>
            {!video.sourceUrl && <span>{video.sourceName || "Video có sẵn trong dự án"}</span>}
          </footer>
          <small>
            Video có điều kiện thực nghiệm riêng. Mô hình định tính không khẳng
            định tái tạo mọi nồng độ, nhiệt độ hoặc tốc độ phản ứng ngoài đời.
          </small>
        </div>
      </section>
    </div>
  );
}
