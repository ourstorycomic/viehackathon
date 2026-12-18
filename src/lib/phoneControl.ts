import { Euler, MathUtils, Quaternion, Vector3 } from "three";

export type Position3 = [number, number, number];
export const PHONE_SIGNAL_TIMEOUT = 650;
export interface PhoneMotion {
  trackingMode?: "touch" | "camera" | "inertial";
  trackingEpoch?: string;
  orientationTracked?: boolean;
  positionX?: number;
  positionY?: number;
  positionZ?: number;
  pitch: number;
  roll: number;
  yaw?: number;
  touchX?: number;
  touchY?: number;
  pourArmed?: boolean;
  calibrated?: boolean;
  isShaking?: boolean;
  sessionId?: string;
  sequence?: number;
  sentAt?: number;
}
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/** DeviceOrientation uses intrinsic Z-X'-Y'' rotation. Align with screen axes. */
export function orientationQuaternion(
  alpha: number,
  beta: number,
  gamma: number,
  screenAngle = 0,
) {
  return new Quaternion()
    .setFromEuler(
      new Euler(
        MathUtils.degToRad(beta),
        MathUtils.degToRad(gamma),
        MathUtils.degToRad(alpha),
        "ZXY",
      ),
    )
    .multiply(
      new Quaternion().setFromAxisAngle(
        new Vector3(0, 0, 1),
        -MathUtils.degToRad(screenAngle),
      ),
    );
}
export function relativePhoneAngles(baseline: Quaternion, current: Quaternion) {
  const relative = baseline.clone().invert().multiply(current);
  const e = new Euler().setFromQuaternion(relative, "YXZ");
  return {
    pitch: MathUtils.radToDeg(e.x),
    roll: MathUtils.radToDeg(e.y),
    yaw: MathUtils.radToDeg(e.z),
  };
}
export function phoneMotionFresh(updatedAt: number, now: number) {
  return (
    updatedAt > 0 && now >= updatedAt && now - updatedAt <= PHONE_SIGNAL_TIMEOUT
  );
}
export function controlledTransferAmount(
  sourceFill: number,
  targetFill: number,
  delta: number,
  intensity: number,
) {
  return Math.max(
    0,
    Math.min(
      sourceFill,
      0.9 - targetFill,
      clamp(delta, 0, 0.05) * 0.18 * clamp(intensity, 0, 1),
    ),
  );
}
/** Pose follows signed angles; no automatic path toward a receiving vessel. */
export function phoneBottlePose(motion: PhoneMotion, rest: Position3) {
  const roll = clamp(Number.isFinite(motion.roll) ? motion.roll : 0, -75, 75);
  const pitch = clamp(
    Number.isFinite(motion.pitch) ? motion.pitch : 0,
    -60,
    60,
  );
  return {
    position: [
      rest[0] +
        clamp(motion.touchX || 0, -1, 1) * 0.72 +
        (motion.trackingMode === "inertial"
          ? clamp(motion.positionX || 0, -0.4, 0.4)
          : 0),
      rest[1] +
        0.04 +
        clamp(motion.touchY || 0, 0, 1) * 0.42 +
        (motion.trackingMode === "inertial"
          ? clamp(motion.positionY || 0, -0.2, 0.55)
          : 0),
      rest[2],
    ] as Position3,
    tilt: -MathUtils.degToRad(roll),
    pitch: MathUtils.degToRad(pitch),
  };
}
/** Matches the rendered vessel's XYZ rotation about its grip at y = 0.1. */
export function controlledVesselMouth(
  position: Position3,
  tilt: number,
  pitch: number,
  height = 0.28,
): Position3 {
  const r = height - 0.1;
  return [
    position[0] - Math.sin(tilt) * r,
    position[1] + 0.1 + Math.cos(pitch) * Math.cos(tilt) * r,
    position[2] + Math.sin(pitch) * Math.cos(tilt) * r,
  ];
}
/** Qualitative flow only: signed tilt must point toward the cup and mouth must clear its rim. */
export function controlledPourGate(input: {
  armed: boolean;
  fresh: boolean;
  calibrated: boolean;
  shaking: boolean;
  position: Position3;
  tilt: number;
  pitch: number;
  receiver: Position3;
  sourceFill: number;
  targetFill: number;
  sourceHeight?: number;
  targetHeight?: number;
}) {
  const mouth = controlledVesselMouth(
    input.position,
    input.tilt,
    input.pitch,
    input.sourceHeight,
  );
  const rimY = input.receiver[1] + (input.targetHeight ?? 0.24);
  const rightward = input.receiver[0] - input.position[0];
  const directed =
    Math.abs(rightward) < 0.025 || -Math.sin(input.tilt) * rightward > 0;
  const aligned =
    Math.hypot(mouth[0] - input.receiver[0], mouth[2] - input.receiver[2]) <
    0.068;
  const angle = Math.abs(input.tilt);
  const stage = !input.fresh ? "offline"
    : !input.calibrated ? "calibrate"
    : input.sourceFill <= 0.001 ? "empty"
    : input.targetFill >= 0.9 ? "full"
    : input.shaking ? "shaking"
    : mouth[1] <= rimY + 0.025 ? "raise"
    : Math.abs(input.pitch) >= MathUtils.degToRad(28) ? "pitch"
    : !directed || angle <= MathUtils.degToRad(28) ? "tilt"
    : !aligned ? "align"
    : !input.armed ? "ready" : "pouring";
  const hints = {
    offline: "Mất tín hiệu · đã dừng rót",
    calibrate: "Chưa có tư thế chuẩn · bật cảm biến và cân bằng 0° hoặc chọn bảng chạm",
    empty: "Lọ đã hết · chọn hóa chất để nạp lại",
    full: "Cốc đã đầy · làm sạch bàn trước lượt tiếp theo",
    shaking: "Đang lắc · giữ điện thoại ổn định để tiếp tục",
    raise: "Nâng lọ cao hơn miệng cốc · dùng nút Đưa lọ tới vị trí rót nếu cần",
    pitch: "Giảm độ ngả trước/sau xuống dưới 28°",
    tilt: "Nghiêng điện thoại về phía cốc khoảng 30–65°",
    align: "Dịch lọ để miệng lọ nằm trên cốc",
    ready: "Đã đúng vị trí và góc · giữ nút Cho phép rót",
    pouring: "Đang rót · thả nút để dừng",
  };
  const active = stage === "pouring";
  return {
    active,
    stage,
    mouth,
    intensity: active
      ? clamp((angle - MathUtils.degToRad(25)) / MathUtils.degToRad(40), 0, 1)
      : 0,
    hint: hints[stage],
  };
}

/** Realtime and HTTP can deliver the same packet twice or out of order. */
export class PhonePacketOrder {
  private session: string | null = null;
  private sequence = -1;
  private fastestTransit = Infinity;
  reset() {
    this.session = null;
    this.sequence = -1;
    this.fastestTransit = Infinity;
  }
  accept(packet: PhoneMotion, receivedAt = Date.now()) {
    if (
      !packet.sessionId ||
      !Number.isSafeInteger(packet.sequence) ||
      packet.sequence! < 0
    )
      return false;
    if (this.session && this.session !== packet.sessionId) return false;
    if (packet.sequence! <= this.sequence) return false;
    if (Number.isFinite(packet.sentAt)) {
      const transit = receivedAt - packet.sentAt!;
      this.fastestTransit = Math.min(this.fastestTransit, transit);
      if (transit - this.fastestTransit > PHONE_SIGNAL_TIMEOUT) return false;
    }
    this.session = packet.sessionId;
    this.sequence = packet.sequence!;
    return true;
  }
}
