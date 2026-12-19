import WorkspaceHeader from "@/components/bond/WorkspaceHeader";
import VideoLibrary from "@/components/bond/VideoLibrary";
import "@/components/ReactionVideoPlayer.css";

export const metadata = { title: "Reaction films" };
export default async function VideosPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const query = (await searchParams).q;
  return (
    <div className="video-library-site">
      <WorkspaceHeader section="Reaction films" />
      <VideoLibrary initialQuery={typeof query === "string" ? query : ""} />
    </div>
  );
}
