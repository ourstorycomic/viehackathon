import { phoneMotionFresh, PHONE_SIGNAL_TIMEOUT, type PhoneMotion } from "./phoneControl";

// Sensor readings stay at native frequency in the store. UI and network sample them independently.
export const PHONE_SEND_INTERVAL = 50;
export const PHONE_UI_INTERVAL = 50;
export const PHONE_FEEDBACK_TIMEOUT = 1500;
export function phoneControllerPacket(input: {
  mode: "setup" | "sensor" | "touch";
  trackingMode: NonNullable<PhoneMotion["trackingMode"]>;
  trackingEpoch: string;
  sensor: PhoneMotion & { lastUpdated: number; linearMotionAvailable?: boolean; motionUpdatedAt?: number };
  touch: { x: number; y: number };
  manualRoll: number;
  armed: boolean;
  networkReady: boolean;
  now: number;
}) {
  const { sensor, mode, trackingMode, now } = input;
  const orientation = mode === "sensor" && sensor.calibrated === true && phoneMotionFresh(sensor.lastUpdated, now);
  const motion = orientation && sensor.linearMotionAvailable === true && phoneMotionFresh(sensor.motionUpdatedAt || 0, now);
  const ready = input.networkReady && mode !== "setup" &&
    (trackingMode === "camera" || mode === "touch" || (orientation && (trackingMode !== "inertial" || motion)));
  return {
    trackingMode, trackingEpoch: input.trackingEpoch, orientationTracked: orientation,
    positionX: motion ? sensor.positionX : 0, positionY: motion ? sensor.positionY : 0,
    pitch: orientation ? sensor.pitch : 0,
    roll: mode === "touch" ? input.manualRoll : orientation ? sensor.roll : 0,
    yaw: 0, touchX: input.touch.x, touchY: input.touch.y,
    calibrated: ready, pourArmed: ready && input.armed,
    isShaking: orientation && sensor.isShaking === true,
  } satisfies PhoneMotion;
}

// One pending HTTP request, no queue of obsolete poses. A healthy websocket only needs a slow fallback.
export function phoneHttpDue(now: number, lastSent: number, realtime: boolean) {
  return now - lastSent >= (realtime ? 250 : PHONE_SEND_INTERVAL);
}
export function phoneNetworkReady(latency: number | null, measuredAt: number, now: number) {
  return latency !== null && latency <= PHONE_SIGNAL_TIMEOUT && now - measuredAt < PHONE_FEEDBACK_TIMEOUT;
}
