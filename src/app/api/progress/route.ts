import { NextRequest, NextResponse } from "next/server";
import { assessAttempt, isAttemptInput } from "@/lib/learning";
import {
  listAttempts,
  saveAttempt,
  deleteAttempts,
  database,
} from "@/server/database";
import { readBody, sameOrigin, session, withSession } from "@/server/session";
import { allowRequest } from "@/server/limits";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function GET(request: NextRequest) {
  const owner = session(request);
  try {
    const attempts = await listAttempts(owner.hash);
    return withSession(
      NextResponse.json({
        attempts: attempts || [],
        storage: attempts ? "cloud" : "device",
      }),
      owner.token,
    );
  } catch {
    return withSession(
      NextResponse.json(
        {
          error:
            "Cloud notebook is temporarily unavailable. Your device copy is still available.",
          storage: "offline",
        },
        { status: 503 },
      ),
      owner.token,
    );
  }
}
export async function POST(request: NextRequest) {
  if (!sameOrigin(request))
    return NextResponse.json(
      { error: "Cross-origin request rejected." },
      { status: 403 },
    );
  let body;
  try {
    body = await readBody(request);
  } catch {
    return NextResponse.json(
      { error: "Invalid or oversized JSON." },
      { status: 400 },
    );
  }
  if (!isAttemptInput(body))
    return NextResponse.json(
      { error: "Invalid learning evidence." },
      { status: 400 },
    );
  const owner = session(request);
  // Explicit projection: client-supplied scores, dates and unrelated fields are never persisted.
  const {
    id,
    missionId,
    prediction,
    confidence,
    transfer,
    transferConfidence,
    explanation,
    locale,
  } = body;
  const attempt = assessAttempt({
    id,
    missionId,
    prediction,
    confidence,
    transfer,
    transferConfidence,
    explanation,
    locale,
  });
  try {
    if (!(await allowRequest(`save:${owner.hash}`, 100)))
      return withSession(
        NextResponse.json(
          {
            error:
              "Notebook save limit reached. Your entry is kept on this device.",
          },
          { status: 429 },
        ),
        owner.token,
      );
    const saved = await saveAttempt(owner.hash, attempt);
    return withSession(
      NextResponse.json({
        attempt: saved || attempt,
        storage: saved ? "cloud" : "device",
      }),
      owner.token,
    );
  } catch {
    return withSession(
      NextResponse.json(
        {
          error: "Cloud save unavailable. Keep the device copy and retry.",
          storage: "offline",
        },
        { status: 503 },
      ),
      owner.token,
    );
  }
}
export async function DELETE(request: NextRequest) {
  if (!sameOrigin(request))
    return NextResponse.json(
      { error: "Cross-origin request rejected." },
      { status: 403 },
    );
  const owner = session(request);
  try {
    await deleteAttempts(owner.hash);
    const response = NextResponse.json({
      deleted: true,
      storage: database() ? "cloud" : "device",
    });
    response.cookies.delete("bond_session");
    response.headers.set("Cache-Control", "no-store");
    return response;
  } catch {
    return NextResponse.json(
      { error: "Cloud deletion failed. Please retry when connected." },
      { status: 503 },
    );
  }
}
