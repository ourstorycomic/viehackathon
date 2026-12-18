import { readFileSync } from "node:fs";
import path from "node:path";

/** Optional local QA session, written only by the explicitly started HTTPS helper. */
export function phoneTestSession(now = Date.now()) {
  try {
    return parsePhoneTestSession(JSON.parse(readFileSync(path.join(process.cwd(), "scratch/phone-test-session.json"), "utf8")), now);
  } catch { return null; }
}

export function parsePhoneTestSession(value: any, now = Date.now()) {
  try {
    const url = new URL(value.url);
    if (!/^\d{6}$/.test(value.roomId) || !Number.isFinite(value.expires) || value.expires <= now || value.expires > now + 31 * 60_000 || !Number.isFinite(value.lastSeen) || now - value.lastSeen > 10000 || value.lastSeen > now + 3000) return null;
    const testHost = [".trycloudflare.com", ".lhr.life", ".localhost.run"].some(suffix => url.hostname.endsWith(suffix));
    if (url.protocol !== "https:" || !testHost || ["admin.localhost.run", "www.localhost.run"].includes(url.hostname) || url.username || url.password || url.pathname !== "/remote" || url.searchParams.get("room") !== value.roomId || !/^[a-f0-9]{48}$/.test(url.searchParams.get("access") || "")) return null;
    return { roomId: value.roomId as string, url: url.href, expires: value.expires as number };
  } catch { return null; }
}
