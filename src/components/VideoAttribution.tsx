import React from "react";
import type { RealVideoDemo } from "@/lib/reactions";
import { experimentVideos } from "@/lib/experimentVideos";
import "./VideoAttribution.css";

export default function VideoAttribution({ video }: { video: RealVideoDemo }) {
  const asset = experimentVideos.find((item) => item.url === video.url);
  return <div className="video-attribution" aria-label="Nguồn và giấy phép video">
    {video.author && <span>Tác giả: {video.author}</span>}
    {video.license && (video.licenseUrl
      ? <a href={video.licenseUrl} target="_blank" rel="noreferrer">{video.license} ↗</a>
      : <span>{video.license}</span>)}
    {video.sourceUrl && <a href={video.sourceUrl} target="_blank" rel="noreferrer">{video.sourceName || "Trang nguồn"} ↗</a>}
    {asset && <span>{asset.modified ? "Video đã được chỉnh sửa · xem trang nguồn" : "Không chỉnh sửa nội dung video"}</span>}
  </div>;
}
