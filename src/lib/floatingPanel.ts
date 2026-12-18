export function clampPanelPosition(
  position: { x: number; y: number },
  size: { width: number; height: number },
  viewport: { width: number; height: number },
) {
  const margin = 8,
    top = Math.min(
      76,
      Math.max(margin, viewport.height - size.height - margin),
    );
  return {
    x: Math.min(
      Math.max(margin, viewport.width - size.width - margin),
      Math.max(margin, position.x),
    ),
    y: Math.min(
      Math.max(top, viewport.height - size.height - margin),
      Math.max(top, position.y),
    ),
  };
}
