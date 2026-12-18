import type { ReactionEffect, ReactionResult } from "./reactions";

/** One observation model for both renderers. A flash is light, never evidence of a blast. */
export type VisualKind = "bubbles" | "plume" | "flame" | "sparks" | "flash" | "burst" | "precipitate" | "mix" | "dissolve";
export interface VisualChannel {
  kind: VisualKind;
  color: string;
  intensity: ReactionEffect["intensity"];
  durationMs: number;
  delayMs: number;
  label: string;
}
export interface ReactionPresentation {
  channels: VisualChannel[];
  durationMs: number;
  gasLabel: string | null;
  gasIsColorless: boolean;
  liquidColor: string | null;
  sedimentColor: string | null;
  sound: "bubbles" | "crackle" | "hiss" | "explosion" | null;
}

const GASES: Record<string, { label: string; color?: string }> = {
  h2: { label: "H₂ · khí không màu" },
  co2: { label: "CO₂ · khí không màu" },
  o2: { label: "O₂ · khí không màu" },
  so2: { label: "SO₂ · khí không màu" },
  no: { label: "NO · không màu, hóa nâu khi gặp không khí" },
  no2: { label: "NO₂ · khí nâu đỏ", color: "#a34f27" },
  nh3: { label: "NH₃ · khí không màu" },
  h2s: { label: "H₂S · khí không màu" },
  c2h2: { label: "C₂H₂ · khí không màu" },
  cl2: { label: "Cl₂ · khí vàng lục", color: "#a6b83b" },
};

export function reactionPresentation(reaction: ReactionResult | null): ReactionPresentation {
  const empty: ReactionPresentation = { channels: [], durationMs: 0, gasLabel: null, gasIsColorless: false, liquidColor: null, sedimentColor: null, sound: null };
  if (!reaction || reaction.type === "none" || reaction.pendingConditions || reaction.unverified) return empty;
  const gases = reaction.products.map((id) => GASES[id]).filter(Boolean);
  const coloredGas = gases.find((gas) => gas.color);
  const gasIsColorless = gases.length > 0 && !coloredGas;
  const isDryCombustion = reaction.type === "combustion";
  const inductionMs = /KMnO[₄4]/.test(reaction.equation) && /C[₃3]H[₈8]|glixerol/i.test(reaction.equation + reaction.description) ? 1500 : 0;
  const channels: VisualChannel[] = [];
  for (const effect of reaction.effects) {
    const channel: VisualChannel = {
      kind: "mix", color: effect.targetColor || "#ffffff", intensity: effect.intensity,
      durationMs: effect.duration, delayMs: effect.delayMs ?? 0, label: "Trộn dung dịch",
    };
    switch (effect.type) {
      case "bubbles":
        // Dry combustion does not create bubbles in an imaginary liquid.
        if (isDryCombustion) continue;
        channel.kind = "bubbles"; channel.color = "#d6ecf0"; channel.label = "Bọt khí thoát khỏi chất lỏng"; break;
      case "smoke":
        // SO₂, H₂, CO₂, O₂, NH₃ are invisible. Never paint them as white smoke.
        if (gasIsColorless && !reaction.products.some((id) => ["nh4cl", "mgo", "p2o5", "fecl3", "cucl2", "c"].includes(id))) continue;
        channel.kind = "plume"; channel.color = coloredGas?.color || effect.targetColor || "#d6dadd";
        channel.label = coloredGas ? coloredGas.label : "Hạt khói lơ lửng"; break;
      case "flame":
        channel.kind = "flame";
        channel.color = /MgO/.test(reaction.equation) ? "#f6f8ff" : /C₂H₅OH|C2H5OH|2H₂ \+ O₂/.test(reaction.equation) ? "#51a7ff" : effect.targetColor || (/\bNa\b/.test(reaction.equation) ? "#ffce42" : "#ff9c42");
        channel.label = "Ngọn lửa tại vùng phản ứng"; channel.delayMs += inductionMs; break;
      case "sparkle":
        // Old data also used sparkle to decorate indicators and metal crystals.
        // Those are not incandescent sparks.
        if (!reaction.effects.some((item) => item.type === "flame")) continue;
        channel.kind = "sparks"; channel.color = "#ffc36a"; channel.label = "Tia lửa"; channel.delayMs += inductionMs; break;
      case "flash":
        if (!reaction.effects.some((item) => item.type === "flame" || item.type === "burst")) continue;
        channel.kind = "flash"; channel.label = "Ánh sáng bùng lên"; channel.durationMs = Math.min(effect.duration, 450); channel.delayMs += inductionMs; break;
      case "burst": channel.kind = "burst"; channel.label = "Xung áp suất cục bộ"; channel.durationMs = Math.min(effect.duration, 650); break;
      case "precipitate": channel.kind = "precipitate"; channel.label = "Kết tủa hình thành rồi lắng"; break;
      case "color_change": channel.kind = "mix"; channel.label = "Màu dung dịch thay đổi"; break;
      case "dissolve": channel.kind = "dissolve"; channel.label = "Chất rắn tan dần"; break;
    }
    channels.push(channel);
  }
  if (coloredGas && !channels.some((channel) => channel.kind === "plume")) channels.push({ kind: "plume", color: coloredGas.color!, label: coloredGas.label, intensity: "medium", durationMs: 5000, delayMs: 0 });
  // Magnesium produces a white MgO aerosol, distinct from a pressure explosion.
  if (reaction.products.includes("mgo") && channels.some((channel) => channel.kind === "flame") && !channels.some((channel) => channel.kind === "plume")) channels.push({ kind: "plume", color: "#dce0e5", label: "Khói trắng MgO", intensity: "medium", durationMs: 5000, delayMs: 400 });
  const has = (kind: VisualKind) => channels.some((channel) => channel.kind === kind);
  return {
    channels, durationMs: Math.max(0, ...channels.map((channel) => channel.delayMs + channel.durationMs)),
    gasLabel: gases.map((gas) => gas.label).join(" · ") || null, gasIsColorless,
    liquidColor: channels.find((channel) => channel.kind === "mix")?.color || null,
    sedimentColor: channels.find((channel) => channel.kind === "precipitate")?.color || null,
    sound: has("burst") ? "explosion" : has("flame") || has("sparks") ? "crackle" : has("bubbles") ? "bubbles" : has("plume") ? "hiss" : null,
  };
}

/** Finite, shared envelope so emissions stop in both 2D and 3D. */
export function channelActivity(channel: VisualChannel, elapsedMs: number) {
  const age = elapsedMs - channel.delayMs;
  if (age < 0 || age >= channel.durationMs) return 0;
  const fadeIn = Math.min(1, age / 220);
  const fadeOut = Math.min(1, (channel.durationMs - age) / 650);
  return Math.max(0, fadeIn * fadeOut);
}
