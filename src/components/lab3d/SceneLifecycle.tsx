"use client";
import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { SceneHealth, type SceneStatus } from "@/lib/sceneHealth";

export default function SceneLifecycle({ onStatus }: { onStatus: (status: SceneStatus) => void }) {
  const { gl } = useThree();
  const health = useRef<SceneHealth | null>(null);
  const published = useRef<SceneStatus>("loading");
  if (!health.current) health.current = new SceneHealth(performance.now());
  const report = () => {
    const status = health.current!.status(performance.now(), !document.hidden);
    if (status !== published.current) { published.current = status; onStatus(status); }
  };
  useFrame(() => {
    health.current!.observe(gl.info.render.frame, gl.info.render.calls, performance.now());
    report();
  });
  useEffect(() => {
    const lost = (event: Event) => { event.preventDefault(); health.current!.contextLost(); onStatus("error"); };
    gl.domElement.addEventListener("webglcontextlost", lost);
    const timer = setInterval(() => {
      const status = health.current!.status(performance.now(), !document.hidden);
      if (status !== published.current) { published.current = status; onStatus(status); }
    }, 750);
    return () => { clearInterval(timer); gl.domElement.removeEventListener("webglcontextlost", lost); };
  }, [gl, onStatus]);
  return null;
}
