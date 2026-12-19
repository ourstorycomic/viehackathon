let audioContext: AudioContext | null = null;
let output: GainNode | null = null;
const active = new Set<AudioScheduledSourceNode>();

export function stopLessonSound() {
  for (const source of active) {
    try {
      source.stop();
      source.disconnect();
    } catch {
      /* Already ended. */
    }
  }
  active.clear();
}

/** Illustrative pouring and bubble cues; solids do not receive an invented reaction sound. */
export function playLessonSound(gas: boolean) {
  stopLessonSound();
  if (typeof window === "undefined" || !window.AudioContext) return;
  audioContext ??= new window.AudioContext();
  const ctx = audioContext;
  if (!output) {
    output = ctx.createGain();
    output.gain.value = 0.65;
    output.connect(ctx.destination);
  }
  void ctx.resume().catch(() => undefined);
  const now = ctx.currentTime;
  const buffer = ctx.createBuffer(
    1,
    Math.ceil(ctx.sampleRate * 2.5),
    ctx.sampleRate,
  );
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++)
    samples[i] =
      (Math.random() * 2 - 1) *
      (0.8 + 0.2 * Math.sin((i / ctx.sampleRate) * 32));
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 1800;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0, now);
  gain.gain.linearRampToValueAtTime(0.19, now + 0.65);
  gain.gain.setValueAtTime(0.19, now + 1.65);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 2.35);
  source.connect(filter).connect(gain).connect(output);
  active.add(source);
  source.onended = () => {
    active.delete(source);
    source.disconnect();
    filter.disconnect();
    gain.disconnect();
  };
  source.start(now);
  source.stop(now + 2.5);
  const count = gas ? 20 : 8;
  for (let i = 0; i < count; i++) {
    const at = now + 0.52 + i * (gas ? 0.095 : 0.17);
    const tone = ctx.createOscillator();
    const envelope = ctx.createGain();
    tone.type = "sine";
    tone.frequency.setValueAtTime((gas ? 420 : 760) + (i % 4) * 90, at);
    tone.frequency.exponentialRampToValueAtTime(
      (gas ? 125 : 330) + (i % 3) * 30,
      at + 0.1,
    );
    envelope.gain.setValueAtTime(0.0001, at);
    envelope.gain.exponentialRampToValueAtTime(gas ? 0.055 : 0.025, at + 0.012);
    envelope.gain.exponentialRampToValueAtTime(0.0001, at + 0.14);
    tone.connect(envelope).connect(output);
    active.add(tone);
    tone.onended = () => {
      active.delete(tone);
      tone.disconnect();
      envelope.disconnect();
    };
    tone.start(at);
    tone.stop(at + 0.15);
  }
}
