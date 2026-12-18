type ReactionSound = "bubbles" | "crackle" | "hiss" | "explosion";

let bubbles: HTMLAudioElement | null = null;
let placed: HTMLAudioElement | null = null;
let picked: HTMLAudioElement | null = null;
let bubbleTimer = 0;

function sample(src: string, volume: number) {
  const audio = new Audio(src);
  audio.volume = volume;
  return audio;
}

function context() {
  const Ctor = window.AudioContext;
  if (!Ctor) return null;
  const ctx = new Ctor();
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

export function stopLabSound() {
  window.clearTimeout(bubbleTimer);
  if (!bubbles) return;
  bubbles.pause();
  bubbles.currentTime = 0;
}

export function playPour(solid: boolean) {
  const audio = solid
    ? (picked ??= sample("/sounds/pickItem.wav", 0.45))
    : (placed ??= sample("/sounds/itemPlaced.wav", 0.45));
  audio.currentTime = 0;
  void audio.play().catch(() => undefined);
}

export function playReactionSound(kind: ReactionSound, durationMs: number) {
  stopLabSound();
  if (kind === "bubbles") {
    const audio = (bubbles ??= sample("/sounds/bubbles.wav", 0.4));
    audio.loop = true;
    audio.currentTime = 0;
    void audio.play().catch(() => undefined);
    bubbleTimer = window.setTimeout(stopLabSound, Math.min(6000, Math.max(1200, durationMs)));
    return;
  }
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  if (kind === "explosion") {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.setValueAtTime(90, now);
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.36);
    return;
  }
  const seconds = kind === "hiss" ? 1.1 : 1.4;
  const length = Math.floor(ctx.sampleRate * seconds);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let index = 0; index < data.length; index += 1) data[index] = Math.random() * 2 - 1;
  const noise = ctx.createBufferSource();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();
  noise.buffer = buffer;
  filter.type = kind === "hiss" ? "highpass" : "bandpass";
  filter.frequency.value = kind === "hiss" ? 2600 : 900;
  gain.gain.setValueAtTime(0.08, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + seconds);
  noise.connect(filter).connect(gain).connect(ctx.destination);
  noise.start(now);
}
