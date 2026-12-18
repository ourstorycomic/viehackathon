"use client";
import { useEffect } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";

/** Local HDR softboxes, without a second render portal or network assets. */
export default function StudioEnvironment() {
  const { scene } = useThree();
  useEffect(() => {
    const width = 256,
      height = 128;
    const pixels = new Uint16Array(width * height * 4);
    const boxes = [
      [0.16, 0.32, 0.065, 0.21, 9],
      [0.48, 0.18, 0.24, 0.035, 7],
      [0.78, 0.38, 0.035, 0.24, 12],
      [0.95, 0.29, 0.06, 0.15, 4],
    ];
    for (let y = 0; y < height; y++)
      for (let x = 0; x < width; x++) {
        const u = x / width,
          v = y / height;
        let value = v < 0.5 ? 0.28 : 0.12;
        for (const [cx, cy, sx, sy, strength] of boxes) {
          const dx = Math.min(Math.abs(u - cx), 1 - Math.abs(u - cx));
          value +=
            strength *
            0.18 *
            Math.exp(-Math.pow(dx / sx, 12) - Math.pow((v - cy) / sy, 12));
        }
        const i = (y * width + x) * 4;
        pixels[i] = THREE.DataUtils.toHalfFloat(value);
        pixels[i + 1] = THREE.DataUtils.toHalfFloat(value * 0.995);
        pixels[i + 2] = THREE.DataUtils.toHalfFloat(value * 0.97);
        pixels[i + 3] = THREE.DataUtils.toHalfFloat(1);
      }
    const texture = new THREE.DataTexture(
      pixels,
      width,
      height,
      THREE.RGBAFormat,
      THREE.HalfFloatType,
    );
    texture.mapping = THREE.EquirectangularReflectionMapping;
    texture.colorSpace = THREE.LinearSRGBColorSpace;
    texture.minFilter = THREE.LinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.needsUpdate = true;
    const previous = scene.environment;
    scene.environment = texture;
    return () => {
      if (scene.environment === texture) scene.environment = previous;
      texture.dispose();
    };
  }, [scene]);
  return null;
}
