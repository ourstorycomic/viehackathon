import type { ReactionConditions } from "./reactions";

export const CONDITION_MODES = [
  ["room", "Nhiệt độ phòng"], ["heated", "Đun nóng"],
  ["concentrated", "Axit đặc"], ["concentrated-heated", "Đặc + đun nóng"],
  ["ignited", "Có mồi phản ứng"],
] as const;
export type ConditionMode = typeof CONDITION_MODES[number][0];

export function conditionsForMode(mode: ConditionMode): ReactionConditions {
  return {
    heated: mode === "heated" || mode === "concentrated-heated",
    concentrated: mode === "concentrated" || mode === "concentrated-heated",
    ignited: mode === "ignited",
  };
}
