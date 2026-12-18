import assert from "node:assert/strict";

const base = new URL(process.argv[2] || "http://127.0.0.1:3000");
assert.ok(
  ["127.0.0.1", "localhost"].includes(base.hostname),
  "Run this disposable-room test only on localhost",
);
const post = async (path, body) => {
  const response = await fetch(new URL(path, base), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  assert.equal(response.status, 200, `${path}: ${response.status}`);
  return response.json();
};
const { room } = await post("/api/remote/room", { action: "create" });
const sessionId = `http-regression-${Date.now()}`;
await post("/api/remote/room", {
  action: "join",
  roomId: room.roomId,
  deviceName: "Local protocol regression",
  sessionId,
});
const abort = new AbortController();
const response = await fetch(
  new URL(`/api/remote/stream?roomId=${room.roomId}`, base),
  { signal: abort.signal },
);
assert.equal(response.status, 200);
assert.match(response.headers.get("content-type"), /text\/event-stream/);
let events = 0,
  latest;
const read = (async () => {
  let buffer = "";
  try {
    for await (const chunk of response.body) {
      buffer += new TextDecoder().decode(chunk);
      const messages = buffer.split("\n\n");
      buffer = messages.pop();
      for (const message of messages)
        if (message.startsWith("data: ")) {
          latest = JSON.parse(message.slice(6));
          events++;
        }
    }
  } catch (error) {
    if (!abort.signal.aborted) throw error;
  }
})();
const motion = async (sequence, roll, pourArmed, extras = {}) =>
  post("/api/remote/sync", {
    roomId: room.roomId,
    sensorData: {
      sessionId,
      sequence,
      sentAt: Date.now(),
      calibrated: true,
      pitch: 0,
      roll,
      pourArmed,
      touchX: 0.71,
      touchY: 0.55,
      ...extras,
    },
  });
const state = async () =>
  (
    await (
      await fetch(new URL(`/api/remote/room?roomId=${room.roomId}`, base))
    ).json()
  ).room;
try {
  await motion(1, -45, false);
  assert.equal((await state()).sensorData.roll, -45);
  await motion(2, 45, true);
  assert.equal((await state()).sensorData.pourArmed, true);
  await motion(3, 0, false);
  const stamp = (await state()).sensorData.lastUpdated;
  await motion(2, 45, true);
  assert.equal(
    (await state()).sensorData.pourArmed,
    false,
    "late start revived a released pour",
  );
  await post("/api/remote/sync", {
    roomId: room.roomId,
    action: {
      type: "state",
      timestamp: Date.now(),
      origin: "laptop",
      bottleFill: 0.6,
    },
  });
  assert.equal(
    (await state()).sensorData.lastUpdated,
    stamp,
    "laptop feedback refreshed the orientation timestamp",
  );
  await motion(4, 60, true, { sentAt: Date.now() - 5000 });
  assert.equal(
    (await state()).sensorData.pourArmed,
    false,
    "delayed data was accepted as fresh",
  );
  const ack = await motion(5, 20, false);
  assert.ok(
    ack.actions.some(
      (action) => action.origin === "laptop" && action.bottleFill === 0.6,
    ),
    "HTTP acknowledgement did not return laptop feedback when SSE is unavailable",
  );
  await new Promise((resolve) => setTimeout(resolve, 100));
  assert.ok(
    events >= 4 && latest.sensorData.sequence === 5,
    "SSE did not deliver the latest accepted packet",
  );
  await motion(6, 0, false, {
    trackingMode: "camera",
    trackingEpoch: "optical-test",
    orientationTracked: false,
    positionX: 0.12,
    positionY: 0.2,
  });
  const tracked = (await state()).sensorData;
  assert.equal(tracked.trackingMode, "camera");
  assert.equal(tracked.trackingEpoch, "optical-test");
  assert.equal(tracked.positionY, 0.2);
  console.log(
    `PASS local HTTP/SSE: create, join, signed pose, release, ordering, stale packets, feedback isolation (${events} events)`,
  );
} finally {
  abort.abort();
  await read;
}
