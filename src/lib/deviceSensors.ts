"use client";

import type { Quaternion } from "three";
import { ShortMotionEstimate } from "./phoneTracking";
import {
  orientationQuaternion,
  relativePhoneAngles,
  PhonePacketOrder,
  phoneMotionFresh,
  type PhoneMotion,
} from "./phoneControl";

export interface SensorData {
  trackingMode?: PhoneMotion["trackingMode"];
  trackingEpoch?: string;
  orientationTracked?: boolean;
  linearMotionAvailable?: boolean;
  motionUpdatedAt?: number;
  positionX?: number;
  positionY?: number;
  isSupported: boolean;
  permissionGranted: boolean;
  permissionError: string;
  orientationAvailable: boolean;
  calibrated: boolean;
  source: "none" | "local" | "remote" | "simulated";
  pitch: number;
  roll: number;
  yaw: number;
  pourArmed: boolean;
  isPourTilted: boolean;
  pourIntensity: number;
  isShaking: boolean;
  motionMagnitude: number;
  touchX: number;
  touchY: number;
  lastUpdated: number;
}
export type SensorListener = (data: SensorData) => void;
export class DeviceSensorManager {
  private data: SensorData = {
    isSupported: false,
    permissionGranted: false,
    permissionError: "",
    orientationAvailable: false,
    calibrated: false,
    source: "none",
    pitch: 0,
    roll: 0,
    yaw: 0,
    pourArmed: false,
    isPourTilted: false,
    pourIntensity: 0,
    isShaking: false,
    motionMagnitude: 0,
    touchX: 0,
    touchY: 0,
    lastUpdated: 0,
  };
  private listeners = new Set<SensorListener>();
  private isListening = false;
  private baseline: Quaternion | null = null;
  private lastOrientation: Quaternion | null = null;
  private lastAngle = 0;
  private lastScreenAngle: number | null = null;
  private lastAcceleration: number[] | null = null;
  private lastShakeTime = 0;
  private shakeTimeout: ReturnType<typeof setTimeout> | null = null;
  private remoteOrder = new PhonePacketOrder();
  private motionEstimate = new ShortMotionEstimate();

  public async requestPermission(): Promise<boolean> {
    if (typeof window === "undefined") return false;
    this.data.permissionError = "";
    this.data.isSupported = "DeviceOrientationEvent" in window;
    if (!window.isSecureContext) {
      this.data.permissionError =
        "Cảm biến cần HTTPS. Đường dẫn HTTP qua Wi-Fi chỉ dùng được bảng chạm; hãy mở bản HTTPS để nghiêng điện thoại.";
      this.notify();
      return false;
    }
    if (!this.data.isSupported) {
      this.data.permissionError =
        "Trình duyệt chưa hỗ trợ cảm biến nghiêng. Bạn vẫn có thể dùng bảng chạm.";
      this.notify();
      return false;
    }
    try {
      // Invoke both requests within this same user gesture, before awaiting either one (iOS).
      const orientation = window.DeviceOrientationEvent as unknown as {
        requestPermission?: () => Promise<string>;
      };
      const motion = window.DeviceMotionEvent as unknown as {
        requestPermission?: () => Promise<string>;
      };
      const requests = [
        orientation?.requestPermission?.() ?? Promise.resolve("granted"),
        motion?.requestPermission?.() ?? Promise.resolve("granted"),
      ];
      const [orientationResult] = await Promise.allSettled(requests);
      if (
        orientationResult.status !== "fulfilled" ||
        orientationResult.value !== "granted"
      ) {
        throw new Error(
          "Chưa được cấp quyền chuyển động. Cho phép trong trình duyệt hoặc dùng bảng chạm.",
        );
      }
      this.data.permissionGranted = true;
      this.startListening();
      this.notify();
      return true;
    } catch (error) {
      this.data.permissionGranted = false;
      this.data.permissionError =
        error instanceof Error
          ? error.message
          : "Không mở được cảm biến. Hãy dùng bảng chạm hoặc thử lại.";
      this.notify();
      return false;
    }
  }
  public startListening() {
    if (this.isListening || typeof window === "undefined") return;
    this.baseline = null;
    this.lastOrientation = null;
    this.lastAngle = 0;
    this.data.calibrated = false;
    this.data.orientationAvailable = false;
    window.addEventListener("deviceorientation", this.handleOrientation, true);
    window.addEventListener("devicemotion", this.handleMotion, true);
    this.isListening = true;
  }
  public stopListening() {
    if (typeof window !== "undefined" && this.isListening) {
      window.removeEventListener(
        "deviceorientation",
        this.handleOrientation,
        true,
      );
      window.removeEventListener("devicemotion", this.handleMotion, true);
    }
    this.isListening = false;
    if (this.shakeTimeout) clearTimeout(this.shakeTimeout);
    this.lastAcceleration = null;
    this.data.pourArmed = this.data.isPourTilted = this.data.isShaking = false;
    this.data.pourIntensity = 0;
    if (this.data.source === "local") {
      this.data.lastUpdated = 0;
      this.data.calibrated = false;
    }
  }
  public calibrateZero() {
    this.motionEstimate.reset();
    this.data.positionX = 0;
    this.data.positionY = 0;
    this.baseline = this.lastOrientation?.clone() ?? null;
    this.data.calibrated = Boolean(this.baseline);
    this.data.pitch = this.data.roll = this.data.yaw = 0;
    this.data.pourArmed = this.data.isPourTilted = false;
    this.data.pourIntensity = 0;
    this.lastAngle = 0;
    this.notify();
  }
  private handleOrientation = (event: DeviceOrientationEvent) => {
    if (
      !Number.isFinite(event.beta) ||
      !Number.isFinite(event.gamma) ||
      event.beta === null ||
      event.gamma === null
    )
      return;
    const angle =
      window.screen?.orientation?.angle ??
      (window as unknown as { orientation?: number }).orientation ??
      0;
    const current = orientationQuaternion(
      event.alpha ?? 0,
      event.beta,
      event.gamma,
      angle,
    );
    this.lastOrientation = current;
    if (!this.baseline || angle !== this.lastScreenAngle) {
      this.baseline = current.clone();
      this.data.pitch = this.data.roll = this.data.yaw = 0;
      this.data.pourArmed = false;
    }
    const next = relativePhoneAngles(this.baseline, current);
    const now = Date.now(),
      dt = this.lastAngle ? Math.min(0.1, (now - this.lastAngle) / 1000) : 0.1;
    const blend = 1 - Math.exp(-22 * dt);
    for (const axis of ["pitch", "roll", "yaw"] as const) {
      const value = Math.abs(next[axis]) < 1.2 ? 0 : next[axis];
      this.data[axis] += (value - this.data[axis]) * blend;
    }
    this.lastAngle = now;
    this.lastScreenAngle = angle;
    this.data.source = "local";
    this.data.calibrated = true;
    this.data.orientationAvailable = true;
    this.data.lastUpdated = now;
    // Orientation is a pose signal; it never independently authorizes a pour.
    this.data.isPourTilted = false;
    this.data.pourIntensity = 0;
    this.notify();
  };
  private handleMotion = (event: DeviceMotionEvent) => {
    const linear = event.acceleration;
    if (
      linear &&
      [linear.x, linear.y, linear.z].every(
        (v) => typeof v === "number" && Number.isFinite(v),
      ) &&
      this.lastOrientation &&
      this.baseline
    ) {
      const position = this.motionEstimate.update(
        { x: linear.x!, y: linear.y!, z: linear.z! },
        this.lastOrientation,
        this.baseline,
        Math.min(0.1, (event.interval || 16) / 1000),
      );
      this.data.positionX = position.x;
      this.data.positionY = position.y;
      this.data.linearMotionAvailable = true;
      this.data.motionUpdatedAt = Date.now();
    }
    const acc =
      linear &&
      [linear.x, linear.y, linear.z].every(
        (v) => typeof v === "number" && Number.isFinite(v),
      )
        ? linear
        : event.accelerationIncludingGravity;
    if (
      !acc ||
      ![acc.x, acc.y, acc.z].every(
        (v) => typeof v === "number" && Number.isFinite(v),
      )
    )
      return;
    const values = [acc.x!, acc.y!, acc.z!];
    this.data.motionMagnitude = Math.hypot(...values);
    const delta = this.lastAcceleration
      ? values.reduce(
          (sum, v, i) => sum + Math.abs(v - this.lastAcceleration![i]),
          0,
        )
      : 0;
    this.lastAcceleration = values;
    if (delta > 16 && Date.now() - this.lastShakeTime > 500) {
      this.lastShakeTime = Date.now();
      this.simulateShake();
    }
    // Motion packets must not refresh a stalled orientation stream.
  };
  public triggerHaptic(pattern: number | number[] = 40) {
    if (typeof navigator !== "undefined" && "vibrate" in navigator) {
      try {
        navigator.vibrate(pattern);
      } catch {
        /* unsupported */
      }
    }
  }
  public simulateShake() {
    this.data.isShaking = true;
    this.notify();
    if (this.shakeTimeout) clearTimeout(this.shakeTimeout);
    this.shakeTimeout = setTimeout(() => {
      this.data.isShaking = false;
      this.notify();
    }, 500);
  }
  public simulatePour(intensity = 0.8) {
    this.data.source = "simulated";
    this.data.pourArmed = this.data.isPourTilted = intensity > 0;
    this.data.pourIntensity = Math.max(0, Math.min(1, intensity));
    this.data.pitch = intensity > 0 ? -30 : 0;
    this.data.lastUpdated = Date.now();
    this.notify();
  }
  public resetRemoteSession() {
    this.remoteOrder.reset();
    this.data.lastUpdated = 0;
    this.data.pourArmed = this.data.isPourTilted = false;
    this.data.pourIntensity = 0;
    this.notify();
  }
  public updateRemoteData(remote: PhoneMotion) {
    if (
      !Number.isFinite(remote.pitch) ||
      !Number.isFinite(remote.roll) ||
      !this.remoteOrder.accept(remote)
    )
      return false;
    this.data.source = "remote";
    this.data.trackingMode = ["camera", "inertial", "touch"].includes(
      remote.trackingMode || "",
    )
      ? remote.trackingMode
      : "touch";
    this.data.trackingEpoch =
      typeof remote.trackingEpoch === "string"
        ? remote.trackingEpoch.slice(0, 100)
        : "default";
    this.data.orientationTracked = Boolean(remote.orientationTracked);
    this.data.positionX = Number.isFinite(remote.positionX)
      ? Math.max(-0.4, Math.min(0.4, remote.positionX!))
      : 0;
    this.data.positionY = Number.isFinite(remote.positionY)
      ? Math.max(-0.2, Math.min(0.55, remote.positionY!))
      : 0;
    this.data.pitch = Math.max(-90, Math.min(90, remote.pitch));
    this.data.roll = Math.max(-90, Math.min(90, remote.roll));
    this.data.yaw = Number.isFinite(remote.yaw) ? remote.yaw! : 0;
    this.data.touchX = Math.max(
      -1,
      Math.min(1, Number.isFinite(remote.touchX) ? remote.touchX! : 0),
    );
    this.data.touchY = Math.max(
      0,
      Math.min(1, Number.isFinite(remote.touchY) ? remote.touchY! : 0),
    );
    this.data.calibrated = remote.calibrated === true;
    this.data.pourArmed = remote.pourArmed === true && this.data.calibrated;
    this.data.isPourTilted = false;
    this.data.pourIntensity = 0;
    this.data.isShaking = remote.isShaking === true;
    this.data.lastUpdated = Date.now();
    this.notify();
    return true;
  }
  public subscribe(listener: SensorListener) {
    this.listeners.add(listener);
    listener(this.getData());
    return () => {
      this.listeners.delete(listener);
      if (!this.listeners.size) this.stopListening();
    };
  }
  private notify() {
    this.listeners.forEach((listener) => listener(this.getData()));
  }
  public getData(): SensorData {
    if (
      this.data.source === "remote" &&
      !phoneMotionFresh(this.data.lastUpdated, Date.now())
    )
      return {
        ...this.data,
        pourArmed: false,
        isPourTilted: false,
        pourIntensity: 0,
        isShaking: false,
      };
    return { ...this.data };
  }
}
export const deviceSensors = new DeviceSensorManager();
