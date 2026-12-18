"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { clampPanelPosition } from "@/lib/floatingPanel";

export default function useFloatingPanel(open: boolean) {
  const cardRef = useRef<HTMLDivElement>(null),
    drag = useRef<{
      id: number;
      x: number;
      y: number;
      left: number;
      top: number;
    } | null>(null);
  const [position, setPosition] = useState<{ x: number; y: number } | null>(
      null,
    ),
    [moving, setMoving] = useState(false);
  const clamp = useCallback(
    (p: { x: number; y: number }) =>
      clampPanelPosition(
        p,
        {
          width: cardRef.current?.offsetWidth || 340,
          height: cardRef.current?.offsetHeight || 300,
        },
        { width: window.innerWidth, height: window.innerHeight },
      ),
    [],
  );
  useEffect(() => {
    const resize = () => setPosition((p) => (p ? clamp(p) : null));
    window.addEventListener("resize", resize);
    const observer = new ResizeObserver(resize);
    if (cardRef.current) observer.observe(cardRef.current);
    resize();
    return () => {
      window.removeEventListener("resize", resize);
      observer.disconnect();
    };
  }, [clamp, open]);
  const onPointerDown = (event: React.PointerEvent<HTMLElement>) => {
    if (event.button !== 0) return;
    event.preventDefault();
    event.currentTarget.focus({ preventScroll: true });
    const box = cardRef.current?.getBoundingClientRect();
    if (!box) return;
    drag.current = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      left: box.left,
      top: box.top,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
    setMoving(true);
  };
  const onPointerMove = (event: React.PointerEvent<HTMLElement>) => {
    const d = drag.current;
    if (!d || d.id !== event.pointerId) return;
    setPosition(
      clamp({
        x: d.left + event.clientX - d.x,
        y: d.top + event.clientY - d.y,
      }),
    );
  };
  const onPointerUp = (event: React.PointerEvent<HTMLElement>) => {
    drag.current = null;
    setMoving(false);
    if (event.currentTarget.hasPointerCapture(event.pointerId))
      event.currentTarget.releasePointerCapture(event.pointerId);
  };
  const onKeyDown = (event: React.KeyboardEvent<HTMLElement>) => {
    if (event.key === "Home") {
      event.preventDefault();
      setPosition(null);
      return;
    }
    const offsets: Record<string, [number, number]> = {
      ArrowLeft: [-16, 0],
      ArrowRight: [16, 0],
      ArrowUp: [0, -16],
      ArrowDown: [0, 16],
    };
    if (!offsets[event.key]) return;
    event.preventDefault();
    const box = cardRef.current?.getBoundingClientRect();
    if (!box) return;
    const [x, y] = offsets[event.key];
    setPosition(clamp({ x: box.left + x, y: box.top + y }));
  };
  return {
    cardRef,
    position,
    moving,
    handle: {
      onPointerDown,
      onPointerMove,
      onPointerUp,
      onPointerCancel: onPointerUp,
      onKeyDown,
    },
  };
}
