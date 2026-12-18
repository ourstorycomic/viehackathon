export type SceneStatus = "loading" | "ready" | "error";

/** A canvas exists before the scene has produced a draw. Track successful draws, not mount alone. */
export class SceneHealth {
  private started: number;
  private lastDraw: number;
  private frame = -1;
  private hasDrawn = false;
  private lost = false;
  constructor(now: number) { this.started = now; this.lastDraw = now; }
  observe(frame: number, calls: number, now: number) {
    if (Number.isFinite(frame) && frame !== this.frame && calls > 0) {
      this.frame = frame; this.lastDraw = now; this.hasDrawn = true;
    }
  }
  contextLost() { this.lost = true; }
  status(now: number, visible = true): SceneStatus {
    if (this.lost) return "error";
    if (!visible) {
      this.lastDraw = now;
      if (!this.hasDrawn) this.started = now;
      return this.hasDrawn ? "ready" : "loading";
    }
    if ((!this.hasDrawn && now - this.started > 15000) || (this.hasDrawn && now - this.lastDraw > 5000)) return "error";
    return this.hasDrawn ? "ready" : "loading";
  }
}
