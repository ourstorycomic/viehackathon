import localAssets from "../data/commons-clips.json";
import simlabAssets from "../data/external-reaction-videos.json";
import englishAssets from "../data/english-reaction-videos.json";
const onlineAssets = [...englishAssets, ...simlabAssets];

export type MediaMatch = "exact" | "different-conditions" | "related";
export interface VideoReference {
  searchTerms?: string;
  url: string;
  title?: string;
  match?: MediaMatch;
  author?: string;
  license?: string;
  licenseUrl?: string;
  sourceUrl?: string;
  sourcePage?: string;
  modified?: boolean;
  poster?: string;
  provider?: "local" | "youtube";
  videoId?: string;
  authorUrl?: string;
  verification?: string;
}
export interface CommonsClip {
  id: string;
  title: string;
  url: string;
  poster: string;
  author: string;
  license: string;
  licenseUrl: string;
  sourcePage: string;
  modified: boolean;
  bytes: number;
  sha1: string;
  topic: string;
  reactants?: readonly string[];
  pairs?: readonly (readonly string[])[];
  condition?: string;
  extraConditions?: boolean;
}
export const commonsClips: readonly CommonsClip[] = localAssets;
export const onlineClips = onlineAssets;
const pairKey = (ids: readonly string[]) =>
  ids
    .map((id) =>
      id
        .toLowerCase()
        .replace(/[^a-z0-9]/g, "")
        .replace(/^h2o$/, "water"),
    )
    .sort()
    .join("|");
export function localReference(
  clip: CommonsClip,
  match: MediaMatch = "related",
): VideoReference {
  return {
    ...clip,
    provider: "local",
    sourceUrl: clip.sourcePage,
    match,
    searchTerms: (clip.pairs || [clip.reactants || []]).flat().join(" "),
  };
}
export function onlineReference(
  clip: (typeof onlineAssets)[number],
  related = false,
): VideoReference {
  return {
    provider: "youtube",
    videoId: clip.videoId,
    url: clip.sourcePage,
    sourceUrl: clip.sourcePage,
    title: clip.title,
    searchTerms: clip.pairs.flat().join(" "),
    poster: `/api/video-thumbnail/${clip.videoId}`,
    author: clip.author.trim(),
    authorUrl: clip.authorUrl,
    verification: clip.verification,
    match: related ? "related" : "different-conditions",
  };
}
/** Only explicitly mapped pairs receive a reference. Metadata does not prove identical conditions. */
export function findReactionVideos(
  reactants: readonly string[],
  mode = "room",
  locale: "en" | "vi" = "en",
): VideoReference[] {
  if (reactants.length !== 2) return [];
  const key = pairKey(reactants);
  const local = commonsClips
    .filter((clip) =>
      (clip.pairs?.length ? clip.pairs : [clip.reactants || []]).some(
        (pair) => pairKey(pair) === key,
      ),
    )
    .map((clip) =>
      localReference(
        clip,
        clip.extraConditions || clip.condition !== mode
          ? "different-conditions"
          : "exact",
      ),
    );
  const online = onlineAssets
    .filter(
      (clip) =>
        locale === "vi" ||
        englishAssets.some((source) => source.videoId === clip.videoId),
    )
    .filter((clip) => clip.pairs.some((pair) => pairKey(pair) === key))
    .map((clip) => onlineReference(clip));
  return [
    ...local.filter((clip) => clip.match === "exact"),
    ...local.filter((clip) => clip.match !== "exact"),
    ...online,
  ];
}

export function librarySources(
  locale: "en" | "vi" = "en",
  additional = false,
): VideoReference[] {
  return [
    ...englishAssets.map((clip) => onlineReference(clip, true)),
    ...commonsClips.map((clip) => localReference(clip)),
    ...simlabAssets
      .filter((clip) => locale === "vi" || additional)
      .map((clip) => onlineReference(clip, true)),
  ];
}

export function normalizeMediaSearch(value: string) {
  return value
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}
export function matchCommonsClip(
  reactants: readonly string[],
  mode: string,
): VideoReference | null {
  return (
    findReactionVideos(reactants, mode).find(
      (clip) => clip.provider === "local",
    ) || null
  );
}
/** Resolve catalog entries instead of accepting caller-supplied iframe URLs. */
export function resolveVideo(
  reference: VideoReference | null | undefined,
): VideoReference | null {
  if (!reference) return null;
  const local = commonsClips.find((clip) => clip.url === reference.url);
  if (local) return localReference(local, reference.match);
  const online = onlineAssets.find(
    (clip) =>
      clip.sourcePage === reference.url && clip.videoId === reference.videoId,
  );
  return online
    ? {
        ...onlineReference(online),
        match: reference.match || "different-conditions",
      }
    : null;
}
