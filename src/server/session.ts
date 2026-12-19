import { randomBytes, createHash } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";

export function session(request: NextRequest) {
  const existing = request.cookies.get("bond_session")?.value;
  const token =
    existing && /^[0-9a-f]{64}$/.test(existing)
      ? existing
      : randomBytes(32).toString("hex");
  return { hash: createHash("sha256").update(token).digest("hex"), token };
}
export function withSession(response: NextResponse, token: string) {
  response.cookies.set("bond_session", token, {
    httpOnly: true,
    secure:
      process.env.NODE_ENV === "production" &&
      process.env.BOND_LOCAL_TEST !== "1",
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 180,
    path: "/",
  });
  response.headers.set("Cache-Control", "no-store");
  return response;
}
export function sameOrigin(request: NextRequest) {
  const origin = request.headers.get("origin");
  // Non-browser API clients may omit Origin; cross-site browsers are rejected.
  return (
    (!origin ||
      origin === request.nextUrl.origin ||
      origin ===
        `${request.nextUrl.protocol}//${request.headers.get("host")}`) &&
    request.headers.get("sec-fetch-site") !== "cross-site"
  );
}
export async function readBody(
  request: NextRequest,
  maxBytes = 12000,
): Promise<unknown> {
  if (!request.headers.get("content-type")?.includes("application/json"))
    throw new Error("Expected JSON");
  if (Number(request.headers.get("content-length")) > maxBytes)
    throw new Error("Request too large");
  if (!request.body) throw new Error("Empty request");
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxBytes) {
        await reader.cancel();
        throw new Error("Request too large");
      }
      chunks.push(value);
    }
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } finally {
    reader.releaseLock();
  }
}
