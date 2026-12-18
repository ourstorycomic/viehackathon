import assert from "node:assert/strict";
import http from "node:http";
import { createPhoneGateway } from "./phone-test-gateway.mjs";

let forwarded = 0;
const mock = http.createServer((req, res) => { forwarded++; res.setHeader("Content-Type", "application/json"); res.end(JSON.stringify({ path: req.url })); });
await new Promise(resolve => mock.listen(0, "127.0.0.1", resolve));
const gateway = createPhoneGateway({ target: `http://127.0.0.1:${mock.address().port}`, room: "123456" });
await new Promise(resolve => gateway.server.listen(0, "127.0.0.1", resolve));
const base = `http://127.0.0.1:${gateway.server.address().port}`;
const cookie = `simlab_phone_test=${gateway.secret}`;
try {
  assert.equal((await fetch(base + "/remote")).status, 403);
  const entry = await fetch(base + gateway.controllerPath, { redirect: "manual" });
  assert.equal(entry.status, 303); assert.match(entry.headers.get("set-cookie"), /HttpOnly; Secure; SameSite=Lax/);
  assert.equal(entry.headers.get("location"), "/remote?room=123456&transport=http");
  const get = path => fetch(base + path, { headers: { cookie } });
  assert.equal((await get("/remote")).status, 200);
  assert.equal((await get("/_next/static/chunks/app/remote/page.js")).status, 200);
  assert.equal((await get("/api/remote/room?roomId=123456")).status, 200);
  const before = forwarded;
  for (const path of ["/", "/dashboard/teacher", "/api/classes", "/.env", "/api/remote/stream?roomId=123456", "/api/remote/room?roomId=999999", "/fonts/%2e%2e%2fapi/classes"]) assert.ok([403, 404].includes((await get(path)).status), path);
  const post = body => fetch(base + "/api/remote/room", { method: "POST", headers: { cookie, "Content-Type": "application/json" }, body: JSON.stringify(body) });
  assert.equal((await post({ action: "create" })).status, 403);
  assert.equal((await post({ action: "join", roomId: "999999" })).status, 403);
  assert.equal(forwarded, before, "unrelated application data was forwarded");
  assert.equal((await post({ action: "join", roomId: "123456" })).status, 200);
  const controlAction = action => fetch(base + "/api/remote/sync", { method: "POST", headers: { cookie, "Content-Type": "application/json" }, body: JSON.stringify({roomId:"123456",action}) });
  assert.equal((await controlAction({type:"take_control",origin:"phone",timestamp:Date.now()})).status,200);
  assert.equal((await controlAction({type:"take_control",origin:"laptop",timestamp:Date.now()})).status,403);
  const csrf = await fetch(base + "/api/remote/sync", { method: "POST", headers: { cookie, origin: "https://unrelated.example" }, body: '{}' });
  assert.equal(csrf.status, 403);
  console.log("PASS phone test gateway: private entry, secure cookie, single room, room creation blocked, classroom/API/files blocked, cross-origin writes blocked");
} finally {
  gateway.server.closeAllConnections(); mock.closeAllConnections();
  await Promise.all([new Promise(resolve => gateway.server.close(resolve)), new Promise(resolve => mock.close(resolve))]);
}
