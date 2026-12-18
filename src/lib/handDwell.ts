export const HAND_DWELL_MS = 1200;
/** Continuous, observed pointing only. A stalled/background frame cannot finish a selection. */
export class HandDwell<T> {
  private target: T | null = null;
  private elapsed = 0;
  private last = 0;
  private fired = false;
  reset() { this.target=null; this.elapsed=0; this.last=0; this.fired=false; }
  update(target: T | null, now: number) {
    if (target === null) { this.reset(); return {progress:0,confirmed:false}; }
    if (target !== this.target) {
      this.target=target;this.elapsed=0;this.last=now;this.fired=false;
      return {progress:0,confirmed:false};
    }
    if(now-this.last>200||now<this.last){this.elapsed=0;this.last=now;return {progress:this.fired?1:0,confirmed:false};}
    if(this.fired){this.last=now;return {progress:1,confirmed:false};}
    this.elapsed += Math.min(100,Math.max(0,now-this.last));this.last=now;
    const progress=Math.min(1,this.elapsed/HAND_DWELL_MS);
    const confirmed=progress===1&&!this.fired;
    if(confirmed)this.fired=true;
    return {progress,confirmed};
  }
}
