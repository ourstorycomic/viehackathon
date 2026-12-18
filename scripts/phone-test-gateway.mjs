import http from "node:http";
import { randomBytes, timingSafeEqual } from "node:crypto";
import { pathToFileURL } from "node:url";

/** A temporary tunnel may reach one controller room, never the application or classroom APIs. */
export function createPhoneGateway({ target = "http://127.0.0.1:3000", room, secret = randomBytes(24).toString("hex"), lifetime = 30 * 60_000 } = {}) {
  if (!/^\d{6}$/.test(room || "")) throw new Error("Provide the six-digit room visible in the lab.");
  const upstream = new URL(target);
  if (!['localhost', '127.0.0.1'].includes(upstream.hostname) || upstream.protocol !== 'http:') throw new Error("The gateway may only forward to a local HTTP server.");
  const expires = Date.now() + lifetime;
  const equal = value => {
    const actual = Buffer.from(value || ""), expected = Buffer.from(secret);
    return actual.length === expected.length && timingSafeEqual(actual, expected);
  };
  const server = http.createServer(async (request, response) => {
    response.setHeader("Cache-Control", "no-store");
    response.setHeader("Referrer-Policy", "no-referrer");
    response.setHeader("X-Content-Type-Options", "nosniff");
    const reject = (code, message) => { response.writeHead(code, { "Content-Type": "text/plain; charset=utf-8" }); response.end(message); };
    if (Date.now() > expires) return reject(410, "Phiên thử đã kết thúc. Tạo lại kết nối trên máy tính.");
    let url;
    try { url = new URL(request.url, "http://gateway.local"); } catch { return reject(400, "Invalid URL"); }
    const cookie = /(?:^|;\s*)simlab_phone_test=([^;]+)/.exec(request.headers.cookie || "")?.[1];
    if (url.pathname === "/remote" && request.method === "GET" && equal(url.searchParams.get("access"))) {
      // Lax permits the initial Camera/QR top-level navigation and redirect.
      // Cross-origin POSTs are rejected independently below.
      response.setHeader("Set-Cookie", `simlab_phone_test=${secret}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${Math.ceil(lifetime / 1000)}`);
      response.writeHead(303, { Location: `/remote?room=${room}&transport=http` }); response.end(); return;
    }
    if (!equal(cookie)) return reject(403, "Mở liên kết ghép nối riêng từ máy tính để bắt đầu.");
    const method = request.method;
    let decodedPath;
    try { decodedPath = decodeURIComponent(url.pathname); } catch { return reject(400, "Invalid path"); }
    if (decodedPath.includes("..") || decodedPath.includes("\\") || decodedPath.includes("%")) return reject(404, "Not found");
    const staticAsset = /^(\/_next\/static\/|\/fonts\/)/.test(decodedPath) || decodedPath === "/markers/phone-37.svg";
    const page = decodedPath === "/remote";
    const api = ["/api/remote/room", "/api/remote/sync"].includes(decodedPath);
    if (!((method === "GET" || method === "HEAD") && (staticAsset || page || (api && decodedPath.endsWith("/room"))) || method === "POST" && api)) return reject(404, "Not found");
    let body;
    if (method === "POST") {
      if (request.headers.origin) {
        let origin;
        try { origin = new URL(request.headers.origin); } catch { return reject(403, "Invalid origin"); }
        if (origin.host !== request.headers.host) return reject(403, "Invalid origin");
      }
      try {
        const chunks = []; let size = 0;
        for await (const chunk of request) {
          size += chunk.length;
          if (size > 32768) return reject(413, "Request too large");
          chunks.push(chunk);
        }
        body = JSON.parse(Buffer.concat(chunks).toString());
      } catch { return reject(400, "Invalid body"); }
      if (body.roomId !== room || decodedPath.endsWith("/room") && body.action !== "join") return reject(403, "Only the paired room is available");
      if (body.action && decodedPath.endsWith("/sync") && (body.action.origin !== "phone" || !["clean", "select_chemical", "shake", "take_control"].includes(body.action.type))) return reject(403, "Only phone actions are available");
    } else if (api) {
      if (url.searchParams.get("roomId") !== room) return reject(403, "Only the paired room is available");
    }
    const forwarded = new URL(url.pathname + url.search, upstream);
    if (page) { forwarded.searchParams.set("room", room); forwarded.searchParams.set("transport", "http"); forwarded.searchParams.delete("access"); }
    const proxy = http.request(forwarded, { method, headers: body ? { "Content-Type": "application/json" } : {}, timeout: 10000 }, incoming => {
      response.statusCode = incoming.statusCode || 502;
      for (const name of ["content-type", "content-encoding", "content-length"]) if (incoming.headers[name]) response.setHeader(name, incoming.headers[name]);
      incoming.pipe(response);
    });
    proxy.on("timeout", () => proxy.destroy(new Error("Upstream timeout")));
    proxy.on("error", () => { if (!response.headersSent) reject(502, "Không kết nối được lab. Giữ máy tính và phòng lab đang mở."); else response.destroy(); });
    response.on("close", () => proxy.destroy());
    proxy.end(body ? JSON.stringify(body) : undefined);
  });
  return { server, secret, expires, controllerPath: `/remote?room=${room}&transport=http&access=${secret}` };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const room = process.argv[2];
  const gateway = createPhoneGateway({ room });
  gateway.server.listen(3001, "127.0.0.1", () => {
    console.log(`Phone-only gateway: http://127.0.0.1:3001${gateway.controllerPath}`);
    console.log("Expires after 30 minutes. Only /remote, its static files and this room's control API are forwarded.");
    console.log("To use a trusted HTTPS tunnel, point cloudflared at http://127.0.0.1:3001 and replace that origin in the private link above with the generated HTTPS origin.");
  });
  const shutdown = () => gateway.server.close(() => process.exit(0));
  process.on("SIGINT", shutdown); process.on("SIGTERM", shutdown);
  setTimeout(shutdown, 30 * 60_000).unref();
}
