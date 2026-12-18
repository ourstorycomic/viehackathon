import { spawn } from "node:child_process";
import { existsSync, mkdirSync, writeFileSync, readFileSync, unlinkSync, appendFileSync } from "node:fs";
import path from "node:path";
import QRCode from "qrcode";
import { createPhoneGateway } from "./phone-test-gateway.mjs";

// Run explicitly for a phone test. Does not install software or modify system trust/firewall.
const binary = path.resolve("scratch/tools/cloudflared.exe");
const ssh = process.argv.includes("--ssh");
const sessionFile = "scratch/phone-test-session.json";
if (!ssh && !existsSync(binary)) throw new Error("Verified portable cloudflared must be prepared in scratch/tools first. See docs/PHONE_TESTING.md.");
if (ssh && !existsSync("scratch/phone-ssh-known-hosts")) throw new Error("Verify the localhost.run ED25519 host key against its official documentation before using SSH. See docs/PHONE_TESTING.md.");
const response = await fetch("http://127.0.0.1:3000/api/remote/room", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "create" }) });
if (!response.ok) throw new Error("Start the local production server on port 3000 first.");
const { room } = await response.json();
const gateway = createPhoneGateway({ room: room.roomId });
await new Promise((resolve, reject) => { gateway.server.once("error", reject); gateway.server.listen(3001, "127.0.0.1", resolve); });
try { unlinkSync(sessionFile); } catch { /* Clear metadata from an interrupted previous test. */ }
mkdirSync("scratch", { recursive: true });
writeFileSync("scratch/phone-tunnel.yml", "{}\n");
const command = ssh ? "C:\\Windows\\System32\\OpenSSH\\ssh.exe" : binary;
const args = ssh ? ["-T", "-F", "none", "-o", "IdentityFile=none", "-o", "IdentitiesOnly=yes", "-o", "PubkeyAuthentication=no", "-o", "PreferredAuthentications=none", "-o", `UserKnownHostsFile=${path.resolve("scratch/phone-ssh-known-hosts")}`, "-o", "GlobalKnownHostsFile=NUL", "-o", "StrictHostKeyChecking=yes", "-o", "ExitOnForwardFailure=yes", "-o", "ConnectTimeout=15", "-o", "ServerAliveInterval=15", "-o", "ServerAliveCountMax=3", "-R", "80:127.0.0.1:3001", "nokey@localhost.run"] : ["tunnel", "--config", path.resolve("scratch/phone-tunnel.yml"), "--url", "http://127.0.0.1:3001", "--protocol", "http2", "--no-autoupdate"];
const child = spawn(command, args, { windowsHide: true, stdio: ["ignore", "pipe", "pipe"] });
let origin = "", registered = false, announced = false, stopping = false;
let heartbeat;
const shutdown = () => {
  if (stopping) return;
  stopping = true;
  clearTimeout(timeout); clearTimeout(expiry);
  clearInterval(heartbeat);
  try { if (JSON.parse(readFileSync(sessionFile, "utf8")).roomId === room.roomId) unlinkSync(sessionFile); } catch { /* no active metadata */ }
  child.kill();
  gateway.server.closeAllConnections();
  gateway.server.close(() => process.exit(0));
};
async function announce() {
  if (!origin || !registered || announced) return;
  announced = true;
  const url = origin + gateway.controllerPath;
  // Registration can precede public DNS. Avoid publishing unusable QR links or
  // immediately caching NXDOMAIN on the machine/phone's resolver.
  console.log("Tunnel registered; waiting for trusted HTTPS and DNS before publishing its QR...");
  await new Promise(resolve => setTimeout(resolve, ssh ? 2000 : 20000));
  let reachable = false;
  for (let attempt = 0; attempt < 8 && !stopping; attempt++) {
    try {
      const began = performance.now();
      const probe = await fetch(url, { redirect: "manual", signal: AbortSignal.timeout(5000) });
      if (probe.status === 303 && probe.headers.get("location") === `/remote?room=${room.roomId}&transport=http` && probe.headers.get("set-cookie")?.includes("simlab_phone_test=")) {
        if (performance.now() - began > 650) { console.error("The HTTPS relay is reachable but too slow for motion control (>650ms). No HTTPS QR was published. Use Wi-Fi touch controls or a stable HTTPS deployment."); shutdown(); return; }
        reachable = true; break;
      }
    } catch { /* DNS or the edge is not ready yet. */ }
    await new Promise(resolve => setTimeout(resolve, 8000));
  }
  if (stopping) return;
  if (!reachable) { console.error("Public HTTPS did not become reachable. No HTTPS pairing metadata or QR was published. Wi-Fi touch controls remain available."); shutdown(); return; }
  clearTimeout(timeout);
  await QRCode.toFile("scratch/phone-test-qr.png", url, { width: 480, margin: 3, errorCorrectionLevel: "M" });
  const publish = () => writeFileSync(sessionFile, JSON.stringify({ roomId: room.roomId, url, expires: gateway.expires, lastSeen: Date.now() }));
  publish(); heartbeat = setInterval(publish, 3000);
  console.log(JSON.stringify({ ready: true, roomId: room.roomId, url, expires: new Date(gateway.expires).toISOString(), qr: "scratch/phone-test-qr.png", laptop: "http://127.0.0.1:3000/lab/3d?subject=chemistry&experiment=chemistry-free" }));
  console.log("On the laptop, refresh the lab and open Phone > Pair phone. Its QR automatically uses this private HTTPS controller. Stop this process after testing.");
}
function log(chunk) {
  const text = chunk.toString();
  appendFileSync("scratch/phone-tunnel.log", text);
  const match = ssh
    ? (text.includes("tunneled with tls termination") ? text.match(/https:\/\/(?:[a-z0-9-]+\.)+(?:lhr\.life|localhost\.run)/) : null)
    : text.match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com/);
  if (match) origin = match[0];
  if (text.includes("Registered tunnel connection") || ssh && match) registered = true;
  if (/ERR|error/i.test(text)) process.stderr.write(text);
  void announce().catch(error => { console.error(error.message); shutdown(); });
}
child.stdout.on("data", log); child.stderr.on("data", log);
child.on("error", error => { console.error(error.message); shutdown(); });
child.on("exit", () => { if (!stopping) { console.error("HTTPS tunnel stopped."); shutdown(); } });
const timeout = setTimeout(() => { console.error("HTTPS tunnel did not become reachable within 120 seconds. No HTTPS QR was published."); shutdown(); }, 120000);
const expiry = setTimeout(shutdown, 30 * 60_000);
process.on("SIGINT", shutdown); process.on("SIGTERM", shutdown);
