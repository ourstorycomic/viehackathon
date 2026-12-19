"use client";
import { useMemo, useState } from "react";
import {
  librarySources,
  normalizeMediaSearch,
  type VideoReference,
} from "@/media/reaction-media";
import { SourceCard, VideoDialog } from "../ReactionVideoPlayer";

export default function VideoLibrary({
  initialQuery = "",
}: {
  initialQuery?: string;
}) {
  const [query, setQuery] = useState(initialQuery);
  const [type, setType] = useState("all");
  const [additional, setAdditional] = useState(false);
  const [page, setPage] = useState(0);
  const [chosen, setChosen] = useState<VideoReference | null>(null);
  const results = useMemo(() => {
    const terms = normalizeMediaSearch(query).split(" ").filter(Boolean);
    return librarySources("en", additional).filter(
      (source) =>
        (type === "all" || source.provider === type) &&
        terms.every((term) =>
          normalizeMediaSearch(
            `${source.title} ${source.author} ${source.searchTerms}`,
          ).includes(term),
        ),
    );
  }, [query, type, additional]);
  const pageCount = Math.max(1, Math.ceil(results.length / 9));
  const current = Math.min(page, pageCount - 1);
  return (
    <main className="video-library-page wrap">
      <div className="video-library-intro">
        <p className="source-eyebrow">Reference collection</p>
        <h1>Reaction films.</h1>
        <p>
          Start with a reaction, then compare what you can see. English-language
          publisher sources and visual clips with English study notes.
        </p>
      </div>
      <div className="video-library-controls">
        <label>
          Search references
          <input
            type="search"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setPage(0);
            }}
            placeholder="Reaction, formula or publisher"
          />
        </label>
        <label>
          Source
          <select
            value={type}
            onChange={(event) => {
              setType(event.target.value);
              setPage(0);
            }}
          >
            <option value="all">All curated sources</option>
            <option value="local">Visual clips · Commons</option>
            <option value="youtube">YouTube references</option>
          </select>
        </label>
      </div>
      <label className="video-language-option">
        <input
          type="checkbox"
          checked={additional}
          onChange={(event) => {
            setAdditional(event.target.checked);
            setPage(0);
          }}
        />
        Include additional sources in other languages
      </label>
      <div className="video-library-count">
        <span>{results.length} references</span>
        <span>Preview first. Play when you choose.</span>
      </div>
      <div className="video-library-grid">
        {results.slice(current * 9, current * 9 + 9).map((source) => (
          <SourceCard
            key={source.url}
            source={source}
            large
            onOpen={() => setChosen(source)}
          />
        ))}
      </div>
      {!results.length && (
        <div className="video-library-empty">
          <h2>No matching reference.</h2>
          <p>
            Try a formula such as CuSO4 or HNO3, or browse the curated
            collection.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setType("all");
              setPage(0);
            }}
          >
            Clear search
          </button>
        </div>
      )}
      <nav className="video-library-pagination" aria-label="Reference pages">
        <button
          type="button"
          disabled={current === 0}
          onClick={() => setPage(current - 1)}
        >
          ← Previous
        </button>
        <span>
          Page {current + 1} of {pageCount}
        </span>
        <button
          type="button"
          disabled={current >= pageCount - 1}
          onClick={() => setPage(current + 1)}
        >
          Next →
        </button>
      </nav>
      <p className="video-library-footnote">
        A matching pair does not guarantee identical conditions. Credits, source
        links and comparison notes are included with each film.
      </p>
      {chosen && (
        <VideoDialog source={chosen} onClose={() => setChosen(null)} />
      )}
    </main>
  );
}
