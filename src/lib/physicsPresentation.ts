import { lensImage } from "./physics";

export function opticsViewport(f: number, d: number, h: number) {
  const image = lensImage(f, d, h);
  const finite =
    Number.isFinite(image.distance) && Number.isFinite(image.height);
  const limit = Math.max(d, 2 * f) * 3;
  const imageVisible =
    finite &&
    Math.abs(image.distance) <= limit &&
    Math.abs(image.height) <= Math.max(h * 5, 150);
  const left =
    Math.max(d, f * 1.5, imageVisible && image.virtual ? -image.distance : 0) *
    1.15;
  const right =
    Math.max(
      f * 1.5,
      imageVisible && !image.virtual ? image.distance : 0,
      d * 0.5,
    ) * 1.15;
  const scale = Math.min(
    760 / (left + right),
    160 / Math.max(h, imageVisible ? Math.abs(image.height) : 0),
  );
  return { lensX: 70 + left * scale, axisY: 250, scale, imageVisible };
}
