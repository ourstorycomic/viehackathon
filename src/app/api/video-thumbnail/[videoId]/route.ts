import { NextResponse } from "next/server";
import { onlineClips } from "@/media/reaction-media";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ videoId: string }> },
) {
  const { videoId } = await params;
  if (!onlineClips.some((clip) => clip.videoId === videoId))
    return new NextResponse(null, { status: 404 });
  try {
    const image = await fetch(
      `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
      { next: { revalidate: 86400 }, signal: AbortSignal.timeout(7000) },
    );
    if (!image.ok || !image.headers.get("content-type")?.startsWith("image/"))
      return new NextResponse(null, { status: 404 });
    return new NextResponse(await image.arrayBuffer(), {
      headers: {
        "Content-Type": "image/jpeg",
        "Cache-Control": "public, max-age=86400, stale-while-revalidate=604800",
      },
    });
  } catch {
    return new NextResponse(null, { status: 502 });
  }
}
