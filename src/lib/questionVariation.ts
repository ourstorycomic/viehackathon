/** Reproducible presentation variation, not a security boundary or an exam lock. */
export function variationHash(value: string): number {
  let state = 2166136261;
  for (let index = 0; index < value.length; index++)
    state = Math.imul(state ^ value.charCodeAt(index), 16777619);
  return state >>> 0;
}
export function shuffled<T>(items: readonly T[], seed: string): T[] {
  const result = [...items];
  let state = variationHash(seed) || 0x6d2b79f5;
  for (let index = result.length - 1; index > 0; index--) {
    state += 0x6d2b79f5;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    const other = Math.floor(
      (((value ^ (value >>> 14)) >>> 0) / 4294967296) * (index + 1),
    );
    [result[index], result[other]] = [result[other], result[index]];
  }
  return result;
}
