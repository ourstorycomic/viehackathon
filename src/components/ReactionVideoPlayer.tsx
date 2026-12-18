"use client";

import React, { useEffect, useMemo, useState } from "react";
import assets from "../data/commons-clips.json";
import type { ConditionMode } from "./ReactionConditions";
import "./ReactionVideoPlayer.css";

export interface VideoReference {
  url: string;
  title?: string;
  match?: "exact" | "different-conditions" | "related";
  author?: string;
  license?: string;
  licenseUrl?: string;
  sourceUrl?: string;
  sourcePage?: string;
  modified?: boolean;
  poster?: string;
}
export interface CommonsClip {
  id: string; title: string; url: string; poster: string; author: string; license: string;
  licenseUrl: string; sourcePage: string; modified: boolean; bytes: number; sha1: string;
  topic: string; reactants?: readonly string[]; pairs?: readonly (readonly string[])[];
  condition?: string; extraConditions?: boolean;
}
export const commonsClips: readonly CommonsClip[] = assets;
const normalizeId = (value: string) => value.toLowerCase().replace(/[^a-z0-9]/g, "").replace(/^h2o$/, "water");

/** Match explicit catalog metadata only; an unknown pair never receives an invented match. */
export function matchCommonsClip(reactants: readonly string[], mode: ConditionMode): VideoReference | null {
  if (reactants.length !== 2) return null;
  const pair = reactants.map(normalizeId).sort().join("|");
  const lists = (item: CommonsClip) => item.pairs?.length ? item.pairs : item.reactants ? [item.reactants] : [];
  const clip = commonsClips.find((item) => lists(item).some((list) => list.map(normalizeId).sort().join("|") === pair));
  return clip ? { ...clip, sourceUrl: clip.sourcePage, match: clip.extraConditions || clip.condition !== mode ? "different-conditions" : "exact" } : null;
}
export function resolveCommonsClip(reference: VideoReference | null | undefined): VideoReference | null {
  if (!reference) return null;
  const asset = commonsClips.find((clip) => clip.url === reference.url);
  if (asset) return { ...reference, ...asset, sourceUrl: asset.sourcePage };
  const source = reference.sourceUrl || reference.sourcePage;
  try {
    if (!source || new URL(source).origin !== "https://commons.wikimedia.org" || !reference.author || !reference.license || !reference.licenseUrl) return null;
  } catch { return null; }
  return { ...reference, sourceUrl: source };
}
export function VideoAttribution({ video }: { video: VideoReference }) {
  const reference = resolveCommonsClip(video);
  if (!reference) return <p className="dat-video-credit">No attributed Commons source is available.</p>;
  return <div className="dat-video-credit" aria-label="Video attribution">
    <span>Author: {reference.author}</span>
    <a href={reference.licenseUrl} target="_blank" rel="noreferrer">License: {reference.license}</a>
    <a href={reference.sourceUrl} target="_blank" rel="noreferrer">Wikimedia Commons source ↗</a>
    <span>{reference.modified ? "Modified clip; see the source for details." : "Content unchanged."}</span>
  </div>;
}

export default function ReactionVideoPlayer({ video, showLibrary = false }: { video?: VideoReference | null; showLibrary?: boolean }) {
  const [chosen, setChosen] = useState<VideoReference | null>(null);
  const [query, setQuery] = useState("");
  const [failed, setFailed] = useState(false);
  const reference = resolveCommonsClip(chosen || video);
  useEffect(() => { setChosen(null); setFailed(false); }, [video?.url, video?.match]);
  useEffect(() => { setFailed(false); }, [reference?.url]);
  const results = useMemo(() => commonsClips.filter((clip) => `${clip.title} ${clip.topic}`.toLowerCase().includes(query.trim().toLowerCase())), [query]);
  return <section className="dat-video" aria-label="Reaction video reference">
    <h3>Compare with a real experiment</h3>
    {reference ? <>
      <span className="dat-video__match">{reference.match === "different-conditions" ? "Different conditions" : reference.match === "related" ? "Reference clip" : "Same reactants"}</span>
      <h4>{reference.title || "Chemistry experiment"}</h4>
      {reference.match === "different-conditions" && <p>Conditions in this video differ from the selected simulation. Compare concentration, temperature and additional reagents.</p>}
      {reference.match === "related" && <p>This clip is a reference example. It does not confirm the selected reaction.</p>}
      {failed ? <p role="alert">The video could not be loaded. The author, license and source remain available below.</p> : <video key={reference.url} controls playsInline preload="metadata" src={reference.url} poster={reference.poster} aria-label={reference.title || "Chemistry experiment video"} onError={() => setFailed(true)}/>}
      <VideoAttribution video={reference}/>
    </> : <p>No attributed video is available for this reaction. Browse the library for a reference example.</p>}
    {showLibrary && <details className="dat-video-library"><summary>Commons video library · {commonsClips.length}</summary>
      <label>Search videos<input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search chemistry videos"/></label>
      <div className="dat-video-library__results">{results.map((clip) => <button key={clip.id} type="button" onClick={() => setChosen({ ...clip, sourceUrl: clip.sourcePage, match: "related" })}>
        <img src={clip.poster} alt="" />
        <span>{clip.title}</span><small>{clip.license} · {clip.author}</small>
      </button>)}</div>
      {!results.length && <p>No matching videos.</p>}
    </details>}
  </section>;
}
