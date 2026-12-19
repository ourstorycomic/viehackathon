"use client";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  findReactionVideos,
  resolveVideo,
  type VideoReference,
} from "@/media/reaction-media";
import "./ReactionVideoPlayer.css";
export {
  commonsClips,
  matchCommonsClip,
  type CommonsClip,
  type VideoReference,
} from "@/media/reaction-media";
export const resolveCommonsClip = resolveVideo;

export function VideoAttribution({
  video,
  locale = "en",
}: {
  video: VideoReference;
  locale?: "en" | "vi";
}) {
  const source = resolveVideo(video);
  if (!source) return null;
  return (
    <div
      className="dat-video-credit"
      aria-label={locale === "vi" ? "Nguồn video" : "Video attribution"}
    >
      <span>
        {locale === "vi" ? "Tác giả" : "By"} {source.author}
      </span>
      {source.provider === "youtube" ? (
        <>
          <a href={source.sourceUrl} target="_blank" rel="noreferrer">
            Watch on YouTube ↗
          </a>
          <span>Video rights remain with the publisher.</span>
        </>
      ) : (
        <>
          <a href={source.licenseUrl} target="_blank" rel="noreferrer">
            {source.license}
          </a>
          <a href={source.sourceUrl} target="_blank" rel="noreferrer">
            Wikimedia Commons ↗
          </a>
          <span>
            {source.modified
              ? "Modified clip; see source."
              : "Content unchanged."}
          </span>
        </>
      )}
    </div>
  );
}

export function SourceCard({
  source,
  onOpen,
  large = false,
}: {
  source: VideoReference;
  onOpen: () => void;
  large?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  return (
    <button
      type="button"
      className={`source-card ${large ? "source-card-large" : ""}`}
      onClick={onOpen}
      aria-label={`View reference: ${source.title}`}
    >
      <span className="source-thumbnail">
        {!failed && source.poster ? (
          <img
            src={source.poster}
            alt=""
            loading="lazy"
            onError={() => setFailed(true)}
          />
        ) : (
          <span className="source-image-fallback">Preview unavailable</span>
        )}
        <span className="source-play" aria-hidden="true">
          ▶
        </span>
      </span>
      <span className="source-copy">
        <strong>{source.title}</strong>
        <span>{source.author}</span>
        <small>
          {source.provider === "youtube"
            ? "YouTube reference"
            : "Visual demonstration"}{" "}
          <span aria-hidden="true">↗</span>
        </small>
      </span>
    </button>
  );
}

export function VideoDialog({
  source,
  onClose,
  locale = "en",
}: {
  source: VideoReference;
  onClose: () => void;
  locale?: "en" | "vi";
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const vi = locale === "vi";
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className="video-preview"
      aria-label={source.title}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      <header>
        <div>
          <span className="source-eyebrow">
            {vi ? "Video đối chiếu" : "Filmed reference"}
          </span>
          <h2>{source.title}</h2>
        </div>
        <div className="video-preview-actions">
          <Link href="/" onClick={onClose}>
            Home
          </Link>
          <button type="button" onClick={onClose} aria-label="Close video">
            Close ×
          </button>
        </div>
      </header>
      <div className="video-preview-body">
        {source.provider === "youtube" ? (
          loaded ? (
            <>
              <iframe
                src={`https://www.youtube-nocookie.com/embed/${source.videoId}?rel=0`}
                title={`YouTube reference: ${source.title}`}
                allow="encrypted-media; picture-in-picture; fullscreen"
                allowFullScreen
                referrerPolicy="strict-origin-when-cross-origin"
              />
              <p className="video-playback-note">
                If embedding is unavailable, use the original source link below.
              </p>
            </>
          ) : (
            <div className="youtube-poster">
              <img src={source.poster} alt="" />
              <div>
                <button
                  type="button"
                  className="video-load-button"
                  onClick={() => setLoaded(true)}
                >
                  {vi ? "Mở trình phát YouTube" : "Load YouTube player"}
                </button>
                <p>
                  {vi
                    ? "Chỉ kết nối YouTube khi bạn chọn mở."
                    : "Connects to YouTube only when you load the player."}
                </p>
              </div>
            </div>
          )
        ) : failed ? (
          <p role="alert">
            The video could not be loaded. Its source and license remain
            available below.
          </p>
        ) : (
          <video
            controls
            playsInline
            preload="metadata"
            src={source.url}
            poster={source.poster}
            aria-label={source.title}
            onError={() => setFailed(true)}
          />
        )}
        <VideoAttribution video={source} locale={locale} />
        <div className="source-comparison">
          <strong>
            {source.match === "related"
              ? "Reference example"
              : source.match === "exact"
                ? "Same reactants"
                : "Compare the conditions"}
          </strong>
          <p>
            {source.match === "related"
              ? "This library example does not confirm a different selected reaction."
              : "Concentration, temperature or extra reagents may differ. A video does not verify every detail of the model."}
          </p>
          {source.provider === "youtube" && (
            <small>
              Publisher metadata identifies this source; full playback has not
              been independently reviewed.
            </small>
          )}
        </div>
        <p className="dat-video-prompt">
          {vi
            ? "Ghi nhận một chi tiết nhìn thấy. Chi tiết nào phù hợp với mô hình, và điều kiện nào chưa xác định được?"
            : "Record one visible detail. What agrees with the model, and which conditions are still unknown?"}
        </p>
      </div>
    </dialog>
  );
}

export default function ReactionVideoPlayer({
  video,
  reactants = [],
  mode = "room",
  showLibrary = false,
  locale = "en",
}: {
  video?: VideoReference | null;
  reactants?: readonly string[];
  mode?: string;
  showLibrary?: boolean;
  locale?: "en" | "vi";
}) {
  const [chosen, setChosen] = useState<VideoReference | null>(null);
  const key = reactants.join("|");
  const references = useMemo(() => {
    const first = resolveVideo(video);
    const matches = findReactionVideos(
      key.split("|").filter(Boolean),
      mode,
      locale,
    );
    return first
      ? [first, ...matches.filter((source) => source.url !== first.url)]
      : matches;
  }, [video, key, mode, locale]);
  useEffect(() => {
    setChosen(null);
  }, [key, mode]);
  return (
    <section
      className="reaction-references"
      aria-label={
        locale === "vi"
          ? "Video đối chiếu phản ứng"
          : "Reaction video reference"
      }
    >
      <div className="reference-heading">
        <h3>{locale === "vi" ? "Video đối chiếu" : "Filmed references"}</h3>
        {showLibrary && (
          <Link
            href={`/videos${key ? "?q=" + encodeURIComponent(reactants.join(" ")) : ""}`}
          >
            Browse library ↗
          </Link>
        )}
      </div>
      {references.length ? (
        <div className="reference-cards">
          {references.slice(0, 2).map((source) => (
            <SourceCard
              key={source.url}
              source={source}
              onOpen={() => setChosen(source)}
            />
          ))}
        </div>
      ) : reactants.length === 2 ? (
        <p className="reference-empty">
          No curated reference is available for this pair yet.
        </p>
      ) : (
        <p className="reference-empty">
          Select a reaction to see matching references.
        </p>
      )}
      {chosen && (
        <VideoDialog
          source={chosen}
          onClose={() => setChosen(null)}
          locale={locale}
        />
      )}
    </section>
  );
}
