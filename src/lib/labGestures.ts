import type { SingleHandData, HandState } from "./handTracking";

export type LabSign = "pinky" | "point" | "victory" | "palm" | "neutral";
export function labSign(
  hand: Pick<
    SingleHandData,
    | "detected"
    | "isIndexExtended"
    | "isMiddleExtended"
    | "isRingExtended"
    | "isPinkyExtended"
  >,
): LabSign {
  if (!hand?.detected) return "neutral";
  const {
    isIndexExtended: i,
    isMiddleExtended: m,
    isRingExtended: r,
    isPinkyExtended: p,
  } = hand;
  if (p && !i && !m && !r) return "pinky";
  if (i && !m && !r && !p) return "point";
  if (i && m && !r && !p) return "victory";
  if (i && m && r && p) return "palm";
  return "neutral";
}
export function labCommandSign(state: HandState): LabSign {
  const signs = [state.rightHand, state.leftHand, state]
    .filter(Boolean)
    .map(labSign);
  return (
    (["pinky", "victory", "palm", "point"] as LabSign[]).find((sign) =>
      signs.includes(sign),
    ) || "neutral"
  );
}

/** One command per held sign. A neutral interval re-arms it; tracking loss never repeats it. */
export class SignLatch {
  private sign: LabSign = "neutral";
  private since = 0;
  private fired = false;
  update(sign: LabSign, now: number, detected = true): LabSign | null {
    if (!detected) {
      this.since = now;
      return null;
    }
    if (sign !== this.sign) {
      this.sign = sign;
      this.since = now;
      this.fired = false;
      return null;
    }
    if (
      sign === "neutral" ||
      sign === "point" ||
      this.fired ||
      now - this.since < 700
    )
      return null;
    this.fired = true;
    return sign;
  }
}
