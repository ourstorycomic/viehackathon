"use client";
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";

/** Canvas labels use locally available fonts; no remote font request inside WebGL. */
export function Text({
  children,
  position,
  rotation,
  fontSize = 0.04,
  color = "#31553d",
  anchorX = "center",
  anchorY = "middle",
}: {
  children: React.ReactNode;
  position?: [number, number, number];
  rotation?: [number, number, number];
  fontSize?: number;
  color?: string;
  anchorX?: string;
  anchorY?: string;
  [key: string]: unknown;
}) {
  const value = React.Children.toArray(children).join("");
  const { texture, width } = useMemo(() => {
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d")!;
    ctx.font = "500 48px Arial";
    const contentWidth = Math.max(30, ctx.measureText(value).width);
    canvas.width = Math.ceil(contentWidth) + 8;
    canvas.height = 66;
    ctx.font = "500 48px Arial";
    ctx.textBaseline = "middle";
    ctx.fillStyle = color;
    ctx.fillText(value, 4, 34);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return { texture, width: (canvas.width / 48) * fontSize };
  }, [value, fontSize, color]);
  useEffect(() => () => texture.dispose(), [texture]);
  return (
    <group position={position} rotation={rotation}>
      <mesh
        position={[
          anchorX === "left" ? width / 2 : anchorX === "right" ? -width / 2 : 0,
          anchorY === "top"
            ? -fontSize / 2
            : anchorY === "bottom"
              ? fontSize / 2
              : 0,
          0,
        ]}
      >
        <planeGeometry args={[width, fontSize * 1.375]} />
        <meshBasicMaterial
          map={texture}
          transparent
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
}
