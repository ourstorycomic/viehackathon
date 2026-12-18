import assert from "node:assert/strict";
import { Euler, Vector3, PerspectiveCamera } from "three";
import { keepHandAboveTable, workbenchHandPose, keepVesselAboveTable, WORKBENCH_SURFACE_Y, HAND_GEOMETRY_RADIUS } from "../src/lib/handWorkbench";
import { chemistryCameraPreset } from "../src/lib/chemistryCamera";
import { SceneHealth } from "../src/lib/sceneHealth";
import { parsePhoneTestSession } from "../src/lib/phoneTestSession";
import {
  orientationQuaternion,
  relativePhoneAngles,
  phoneBottlePose,
  controlledVesselMouth,
  controlledPourGate,
  controlledTransferAmount,
  PhonePacketOrder,
  phoneMotionFresh,
  type PhoneMotion,
} from "../src/lib/phoneControl";
import { DeviceSensorManager } from "../src/lib/deviceSensors";
import { RemoteRoomManager } from "../src/lib/remoteRoomManager";
import { phoneControllerPacket, phoneHttpDue, phoneNetworkReady } from "../src/lib/phoneController";
import { simulatorRestHandPoints } from "../src/lib/simulatorHand";

let passed = 0;
const near = (a: number, b: number, e = 1e-6) =>
  assert.ok(Math.abs(a - b) < e, `${a} != ${b}`);
async function test(name: string, run: () => unknown | Promise<unknown>) {
  await run();
  passed++;
  console.log(`PASS ${name}`);
}
async function main() {
  await test("phone samples use current time, survive release and reject stopped orientation even when acceleration continues", () => {
    const input = { mode: "sensor" as const, trackingMode: "touch" as const, trackingEpoch: "test",
      sensor: { calibrated: true, pitch: 0, roll: 45, lastUpdated: 100050, linearMotionAvailable: true, motionUpdatedAt: 100050 },
      touch: { x: .71, y: .55 }, manualRoll: 0, armed: true, networkReady: true, now: 100060 };
    assert.equal(phoneControllerPacket(input).pourArmed, true, "a sensor sample newer than the previous UI tick must remain valid");
    const released = phoneControllerPacket({ ...input, armed: false });
    assert.equal(released.pourArmed, false);
    assert.equal(released.calibrated, true, "releasing the pour button must not drop the apparatus onto the table");
    const stalled = phoneControllerPacket({ ...input, now: 101000, sensor: { ...input.sensor, motionUpdatedAt: 101000 } });
    assert.equal(stalled.calibrated, false);
    assert.equal(stalled.roll, 0);
    assert.equal(stalled.pourArmed, false);
    assert.equal(phoneControllerPacket({ ...input, mode: "setup" }).calibrated, false, "pairing alone is not control readiness");
    assert.equal(phoneControllerPacket({ ...input, networkReady: false }).pourArmed, false);
    assert.equal(phoneControllerPacket({ ...input, mode: "touch", sensor: { ...input.sensor, calibrated: false, lastUpdated: 0 } }).pourArmed, true, "touch works without motion sensor permission");
  });
  await test("position preset works with both touch and inertial tracking; real lift is added without an automatic approach path", () => {
    const rest: [number,number,number] = [-.32,-.0533,.36];
    for (const trackingMode of ["touch", "inertial"] as const) for (const roll of [30,45,65]) {
      const packet = { trackingMode, pitch: 0, roll, touchX: .71, touchY: .55, positionX: 0, positionY: 0 };
      const pose = phoneBottlePose(packet,rest);
      const gate = controlledPourGate({ armed: true, fresh: true, calibrated: true, shaking: false,
        position: pose.position, tilt: pose.tilt, pitch: pose.pitch, receiver: [.32,rest[1],.36],sourceFill:.65,targetFill:0 });
      assert.equal(gate.active,true, `${trackingMode}, ${roll} degrees must reach a usable pour pose`);
      const inactive = controlledPourGate({ armed: false, fresh: true, calibrated: true, shaking: false,
        position: pose.position, tilt: pose.tilt, pitch: pose.pitch, receiver: [.32,rest[1],.36],sourceFill:.65,targetFill:0 });
      assert.equal(inactive.stage,"ready");
      const raised = phoneBottlePose({...packet,positionY:.12},rest);
      near(raised.position[1]-pose.position[1],trackingMode === "inertial" ? .12 : 0);
      assert.deepEqual(phoneBottlePose({...packet,roll:-roll},rest).position,pose.position);
    }
  });
  await test("local transport samples at 20 Hz and stale network feedback cannot authorize a pour", () => {
    let last = -Infinity, sent = 0;
    for(let at=0;at<1000;at+=10) if(phoneHttpDue(at,last,false)){last=at;sent++;}
    assert.equal(sent,20);
    assert.equal(phoneHttpDue(200,0,true),false);
    assert.equal(phoneHttpDue(250,0,true),true);
    assert.equal(phoneNetworkReady(20,1000,1100),true);
    assert.equal(phoneNetworkReady(20,1000,2600),false);
    assert.equal(phoneNetworkReady(Infinity,1000,1100),false);
  });
  await test("idle simulator pose exists without camera landmarks and stays above the tabletop", () => {
    const points = simulatorRestHandPoints();
    assert.equal(points.length,21);
    points.forEach(point=>assert.ok(Number.isFinite(point.lengthSq()) && point.y-HAND_GEOMETRY_RADIUS >= WORKBENCH_SURFACE_Y + .0019));
  });
  await test("phone HTTPS metadata requires a live helper, matching room, HTTPS and a private test hostname", () => {
    const now = 100000, key = "a".repeat(48);
    const valid = { roomId: "123456", expires: now + 1800000, lastSeen: now, url: `https://test.app.lhr.life/remote?room=123456&transport=http&access=${key}` };
    assert.equal(parsePhoneTestSession(valid, now)?.roomId, "123456");
    for (const patch of [{ lastSeen: now - 10001 }, { lastSeen: undefined }, { expires: now - 1 }, { roomId: "999999" }, { url: valid.url.replace("https:", "http:") }, { url: valid.url.replace("test.app.lhr.life", "unrelated.example") }, { url: valid.url.replace("test.app.lhr.life", "admin.localhost.run") }]) assert.equal(parsePhoneTestSession({ ...valid, ...patch }, now), null);
  });
  await test("an empty mounted canvas never counts as a ready laboratory", () => {
    const health = new SceneHealth(0);
    health.observe(0, 0, 100);
    assert.equal(health.status(100), "loading");
    assert.equal(health.status(15001), "error");
  });
  await test("readiness requires a successful draw and detects a stopped render loop", () => {
    const health = new SceneHealth(0);
    health.observe(1, 20, 100);
    assert.equal(health.status(100), "ready");
    health.observe(1, 20, 5000);
    assert.equal(health.status(5200), "error");
    health.observe(2, 20, 5300);
    assert.equal(health.status(5300), "ready");
  });
  await test("background throttling does not become a false graphics failure", () => {
    const health = new SceneHealth(0);
    assert.equal(health.status(20000, false), "loading");
    assert.equal(health.status(20100), "loading");
    health.observe(1, 30, 20200);
    assert.equal(health.status(50000, false), "ready");
    assert.equal(health.status(50100), "ready");
  });
  await test("graphics context loss becomes a recoverable error immediately", () => {
    const health = new SceneHealth(0);
    health.observe(1, 30, 100);
    health.contextLost();
    assert.equal(health.status(101), "error");
  });
  await test("hand floor constraint keeps every joint and palm radius above the table without deforming the pose", () => {
    const points = [new Vector3(-.1,-.4,.36), new Vector3(.1,-.2,.36), new Vector3(0,-.15,.36)];
    const distance = points[0].distanceTo(points[1]);
    assert.ok(keepHandAboveTable(points) > 0);
    points.forEach(point => assert.ok(point.y - HAND_GEOMETRY_RADIUS >= WORKBENCH_SURFACE_Y + .0019));
    near(points[0].distanceTo(points[1]), distance);
    near(keepHandAboveTable(points), 0);
  });
  await test("a lowered and tilted vessel cannot push any edge below the working surface", () => {
    for (const tilt of [-1.3,-.8,0,.8,1.3]) for(const pitch of [-1,0,1]) for(const height of [.24,.28]) {
      const at = keepVesselAboveTable([.2,-.3,.36],tilt,pitch,height);
      for (const y of [-.1,height-.1]) for(let i=0;i<360;i++) {
        const a=i*Math.PI/180;
        const point=new Vector3(Math.cos(a)*.092,y,Math.sin(a)*.092).applyEuler(new Euler(pitch,0,tilt));
        assert.ok(at[1]+.1+point.y >= WORKBENCH_SURFACE_Y, "tilted vessel penetrated tabletop");
      }
    }
  });
  await test("rendered hand and grab controller share a room-aware pose on portrait and wide canvases", () => {
    const landmarks=Array.from({length:21},(_,i)=>({x:.5+(i%5-2)*.02,y:.5+Math.floor(i/5)*.03,z:0}));
    landmarks[0].y=.75;landmarks[9].y=.53;
    for(const width of [375,760,1529]) for(const view of ["closeup","pour"] as const) {
      const rect={left:0,top:150,width,height:440}, viewport={width,height:700};
      const preset=chemistryCameraPreset(view,width/440),camera=new PerspectiveCamera(preset.fov,width/440,.015,40);
      camera.position.set(...preset.position);camera.lookAt(...preset.target);camera.updateMatrixWorld();
      const pose=workbenchHandPose(landmarks,camera,rect,viewport);
      assert.ok(pose);
      pose.points.forEach(point=>assert.ok(point.y-HAND_GEOMETRY_RADIUS>=WORKBENCH_SURFACE_Y+.0019));
      const mean=[0,5,9,13,17].reduce((sum,id)=>sum.add(pose.points[id]),new Vector3()).multiplyScalar(.2);
      near(mean.x,pose.palm.x);near(mean.y,pose.palm.y);
      assert.equal(workbenchHandPose(landmarks.map(p=>({...p,y:.02})),camera,rect,viewport),null);
    }
  });
  await test("calibration preserves signed Android/iOS orientation and handles landscape and Euler wrap", () => {
    const initial = orientationQuaternion(17, 60, 0, 0);
    for (const roll of [-55, -30, 0, 30, 55]) {
      const result = relativePhoneAngles(
        initial,
        orientationQuaternion(17, 60, roll, 0),
      );
      near(result.roll, roll);
      near(result.pitch, 0);
    }
    const landscape = relativePhoneAngles(
      orientationQuaternion(0, 60, 0, 90),
      orientationQuaternion(0, 90, 0, 90),
    );
    near(landscape.roll, 30);
    near(landscape.pitch, 0);
    const wrapped = relativePhoneAngles(
      orientationQuaternion(0, 179, 0),
      orientationQuaternion(0, -179, 0),
    );
    near(wrapped.pitch, 2);
  });
  await test("phone rotation keeps left/right sign and never automatically translates toward the cup", () => {
    const left = phoneBottlePose(
      { pitch: 0, roll: -45 },
      [-0.32, -0.053, 0.36],
    );
    const right = phoneBottlePose(
      { pitch: 0, roll: 45 },
      [-0.32, -0.053, 0.36],
    );
    assert.deepEqual(left.position, right.position);
    near(left.tilt, Math.PI / 4);
    near(right.tilt, -Math.PI / 4);
  });
  await test("stream mouth matches the actual XYZ vessel rotation", () => {
    const at: [number, number, number] = [0.2, 0.3, 0.36];
    for (const pitch of [-0.7, 0, 0.4])
      for (const tilt of [-1.1, 0, 0.9]) {
        const real = new Vector3(0, 0.18, 0)
          .applyEuler(new Euler(pitch, 0, tilt))
          .add(new Vector3(at[0], at[1] + 0.1, at[2]));
        const mouth = controlledVesselMouth(at, tilt, pitch);
        real.toArray().forEach((v, i) => near(mouth[i], v));
      }
  });
  await test("pour requires held permission, fresh calibrated pose, signed direction and a mouth above the cup", () => {
    const pose = phoneBottlePose(
      { pitch: 0, roll: 45, touchX: 0.71, touchY: 0.55 },
      [-0.32, -0.053, 0.36],
    );
    const base = {
      armed: true,
      fresh: true,
      calibrated: true,
      shaking: false,
      position: pose.position,
      tilt: pose.tilt,
      pitch: pose.pitch,
      receiver: [0.32, -0.053, 0.36] as [number, number, number],
      sourceFill: 0.65,
      targetFill: 0,
    };
    assert.equal(controlledPourGate(base).active, true);
    for (const change of [
      { armed: false },
      { fresh: false },
      { calibrated: false },
      { shaking: true },
      { tilt: -pose.tilt },
      { pitch: -0.7 },
      { sourceFill: 0 },
      { targetFill: 0.9 },
      { position: [-0.32, 0.2, 0.36] as [number, number, number] },
      { position: [pose.position[0], -0.1, 0.36] as [number, number, number] },
    ]) {
      assert.equal(
        controlledPourGate({ ...base, ...change }).active,
        false,
        JSON.stringify(change),
      );
    }
  });
  await test("controlled flow conserves content, stops at empty/full and caps stalled frame time", () => {
    let source = 0.65,
      target = 0;
    for (let i = 0; i < 1200; i++) {
      const moved = controlledTransferAmount(source, target, 1 / 60, 1);
      source -= moved;
      target += moved;
      near(source + target, 0.65);
    }
    near(source, 0);
    near(target, 0.65);
    near(controlledTransferAmount(0.65, 0.89, 4, 1), 0.009);
    near(controlledTransferAmount(0.65, 0.9, 0.02, 1), 0);
    near(controlledTransferAmount(0.65, 0, -1, 1), 0);
  });
  await test("dual transport rejects duplicate, late and foreign-session packets after release", () => {
    const order = new PhonePacketOrder();
    assert.equal(
      order.accept({ pitch: 0, roll: 40, sessionId: "a", sequence: 10 }),
      true,
    );
    assert.equal(
      order.accept({ pitch: 0, roll: 0, sessionId: "a", sequence: 11 }),
      true,
    );
    assert.equal(
      order.accept({ pitch: 0, roll: 40, sessionId: "a", sequence: 10 }),
      false,
    );
    assert.equal(
      order.accept({ pitch: 0, roll: 40, sessionId: "b", sequence: 12 }),
      false,
    );
    assert.equal(
      order.accept({ pitch: 0, roll: 40, sessionId: "a", sequence: 11 }),
      false,
    );
    order.reset();
    assert.equal(
      order.accept({ pitch: 0, roll: 0, sessionId: "b", sequence: 0 }),
      true,
    );
    order.reset();
    assert.equal(order.accept({pitch:0,roll:0,sessionId:"c",sequence:0,sentAt:1000},5000),true);
    assert.equal(order.accept({pitch:0,roll:30,sessionId:"c",sequence:1,sentAt:1080},5080),true);
    assert.equal(order.accept({pitch:0,roll:45,sessionId:"c",sequence:2,sentAt:1160},7000),false);
  });
  await test("receiver fails closed on invalid, stale and reordered motion", () => {
    const manager = new DeviceSensorManager();
    const previous = Date.now;
    let now = 10000;
    Date.now = () => now;
    try {
      const packet: PhoneMotion = {
        sessionId: "test",
        sequence: 1,
        pitch: 0,
        roll: 45,
        pourArmed: true,
        calibrated: true,
      };
      assert.equal(manager.updateRemoteData(packet), true);
      assert.equal(manager.getData().pourArmed, true);
      manager.updateRemoteData({ ...packet, sequence: 2, pourArmed: false });
      manager.updateRemoteData({ ...packet, sequence: 1 });
      assert.equal(manager.getData().pourArmed, false);
      manager.updateRemoteData({ ...packet, sequence: 3, roll: NaN });
      assert.ok(Number.isFinite(manager.getData().roll));
      manager.updateRemoteData({ ...packet, sequence: 4 });
      now += 651;
      assert.equal(manager.getData().pourArmed, false);
      assert.equal(phoneMotionFresh(10000, now), false);
    } finally {
      Date.now = previous;
    }
  });
  await test("HTTP actions cannot revive a stale sensor; room rejects late stop/start ordering", () => {
    const manager = new RemoteRoomManager();
    const room = manager.createRoom();
    manager.connectPhone(room.roomId, "test", "s");
    manager.updateSensorData(room.roomId, {
      pitch: 0,
      roll: 45,
      pourArmed: true,
      sessionId: "s",
      sequence: 1,
    });
    const stamp = manager.getRoom(room.roomId)!.sensorData.lastUpdated;
    manager.updateSensorData(
      room.roomId,
      {},
      { type: "state", timestamp: Date.now(), origin: "laptop" },
    );
    assert.equal(manager.getRoom(room.roomId)!.sensorData.lastUpdated, stamp);
    manager.updateSensorData(room.roomId, {
      pitch: 0,
      roll: 0,
      pourArmed: false,
      sessionId: "s",
      sequence: 2,
    });
    manager.updateSensorData(room.roomId, {
      pitch: 0,
      roll: 45,
      pourArmed: true,
      sessionId: "s",
      sequence: 1,
    });
    assert.equal(manager.getRoom(room.roomId)!.sensorData.pourArmed, false);
  });
  await test("sensor permission requests both iOS APIs in the click gesture and rejects HTTP", async () => {
    const host = globalThis as unknown as { window?: unknown };
    const previous = host.window;
    const handlers = new Map<string, (e: any) => void>();
    const requests: string[] = [];
    host.window = {
      isSecureContext: true,
      DeviceOrientationEvent: {
        requestPermission: () => {
          requests.push("orientation");
          return Promise.resolve("granted");
        },
      },
      DeviceMotionEvent: {
        requestPermission: () => {
          requests.push("motion");
          return Promise.resolve("granted");
        },
      },
      screen: { orientation: { angle: 0 } },
      addEventListener: (type: string, cb: any) => handlers.set(type, cb),
      removeEventListener: () => {},
    };
    const manager = new DeviceSensorManager();
    try {
      const granted = manager.requestPermission();
      assert.deepEqual(requests, ["orientation", "motion"]);
      assert.equal(await granted, true);
      handlers.get("deviceorientation")!({ alpha: 0, beta: null, gamma: null });
      assert.equal(manager.getData().lastUpdated, 0);
      handlers.get("deviceorientation")!({ alpha: 0, beta: 60, gamma: 0 });
      assert.equal(manager.getData().calibrated, true);
      const stamp = manager.getData().lastUpdated;
      handlers.get("devicemotion")!({ acceleration: { x: 0, y: 0, z: 0 } });
      assert.equal(manager.getData().lastUpdated, stamp);
      assert.equal(manager.getData().isPourTilted, false);
      manager.stopListening();
      (host.window as any).isSecureContext = false;
      const insecure = new DeviceSensorManager();
      assert.equal(await insecure.requestPermission(), false);
      assert.match(insecure.getData().permissionError, /HTTPS/);
    } finally {
      manager.stopListening();
      host.window = previous;
    }
  });
  console.log(`\n${passed} device control regression checks passed.`);
}
main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
