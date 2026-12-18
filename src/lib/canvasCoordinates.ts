/** Map a pointer to the painted bitmap, including object-fit: contain letterboxing. */
export function canvasCoordinates(
  clientX: number,
  clientY: number,
  rect: { left: number; top: number; width: number; height: number },
  width: number,
  height: number,
) {
  if (rect.width <= 0 || rect.height <= 0) return null;
  const scale = Math.min(rect.width / width, rect.height / height);
  return {
    x: (clientX - rect.left - (rect.width - width * scale) / 2) / scale,
    y: (clientY - rect.top - (rect.height - height * scale) / 2) / scale,
  };
}
