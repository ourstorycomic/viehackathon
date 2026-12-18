export const clamp01 = (value: number) => Math.max(0, Math.min(1, value));

export function showcaseBottlePose(progress: number) {
  const smooth = (value: number) => {
    const x = clamp01(value);
    return x * x * (3 - 2 * x);
  };
  const lifted = smooth(progress / 0.2) * (1 - smooth((progress - 0.8) / 0.2));
  return {
    x: -2.1 + 0.98 * lifted,
    y: 0.06 + 2.35 * lifted,
    tilt: -1.3 * lifted,
  };
}

/** A 20 mL CuSO4 sample added to 40 mL NaOH (1 M). Cu(OH)2: 97.56 g/mol. */
export function showcaseChemistry(progress: number, concentration: number) {
  const transferred = clamp01((progress - 0.22) / 0.56);
  const copperMoles = 0.02 * concentration * transferred;
  const precipitateMoles = Math.min(copperMoles, 0.04 / 2);
  return {
    transferred,
    volume: 40 + 20 * transferred,
    precipitateGrams: precipitateMoles * 97.56,
    pouring: progress > 0.22 && progress < 0.78,
  };
}
