"use client";

import { useEffect, useState, useCallback } from "react";
import { deviceSensors, SensorData } from "@/lib/deviceSensors";

export function useDeviceSensors(updateInterval = 0) {
  const [sensorData, setSensorData] = useState<SensorData>(() =>
    deviceSensors.getData()
  );
  const [isMobileDevice, setIsMobileDevice] = useState<boolean>(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const isMobile =
        /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
          navigator.userAgent
        ) ||
        (window.matchMedia && window.matchMedia("(max-width: 768px)").matches) ||
        ("ontouchstart" in window && navigator.maxTouchPoints > 0);

      setIsMobileDevice(isMobile);
    }

    let lastUpdate = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const publish = () => {
      timer = undefined;
      lastUpdate = performance.now();
      setSensorData(deviceSensors.getData());
    };
    const unsubscribe = deviceSensors.subscribe(() => {
      const remaining = updateInterval - (performance.now() - lastUpdate);
      if (remaining <= 0) { if (timer) clearTimeout(timer); publish(); }
      else if (!timer) timer = setTimeout(publish, remaining);
    });

    return () => {
      unsubscribe();
      if (timer) clearTimeout(timer);
    };
  }, [updateInterval]);

  const requestPermission = useCallback(async () => {
    return await deviceSensors.requestPermission();
  }, []);

  const triggerHaptic = useCallback((pattern: number | number[] = 40) => {
    deviceSensors.triggerHaptic(pattern);
  }, []);

  const simulateShake = useCallback(() => {
    deviceSensors.simulateShake();
  }, []);

  const simulatePour = useCallback((intensity: number = 0.8) => {
    deviceSensors.simulatePour(intensity);
  }, []);

  const calibrateZero = useCallback(() => {
    deviceSensors.calibrateZero();
  }, []);

  return {
    ...sensorData,
    isMobileDevice,
    requestPermission,
    calibrateZero,
    triggerHaptic,
    simulateShake,
    simulatePour,
  };
}

