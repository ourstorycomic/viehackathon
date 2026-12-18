/** SI units throughout: m, s, kg, V and Ω. */
export function stepPendulum(
  angle: number,
  velocity: number,
  length: number,
  gravity: number,
  damping: number,
  dt: number,
): { angle: number; velocity: number } {
  if (
    !(length > 0) ||
    !(gravity >= 0) ||
    ![angle, velocity, damping, dt].every(Number.isFinite)
  )
    return { angle, velocity };
  const duration = Math.max(0, Math.min(dt, 0.05));
  const steps = Math.max(1, Math.ceil(duration / (1 / 240)));
  const h = duration / steps;
  const acceleration = (a: number, v: number) =>
    (-gravity / length) * Math.sin(a) - Math.max(0, damping) * v;
  for (let i = 0; i < steps; i++) {
    const k1a = velocity,
      k1v = acceleration(angle, velocity);
    const k2a = velocity + (h * k1v) / 2,
      k2v = acceleration(angle + (h * k1a) / 2, k2a);
    const k3a = velocity + (h * k2v) / 2,
      k3v = acceleration(angle + (h * k2a) / 2, k3a);
    const k4a = velocity + h * k3v,
      k4v = acceleration(angle + h * k3a, k4a);
    angle += (h / 6) * (k1a + 2 * k2a + 2 * k3a + k4a);
    velocity += (h / 6) * (k1v + 2 * k2v + 2 * k3v + k4v);
  }
  return { angle, velocity };
}
export function pendulumEnergy(
  angle: number,
  velocity: number,
  length: number,
  mass: number,
  gravity: number,
) {
  const kinetic = 0.5 * mass * (velocity * length) ** 2;
  const potential = mass * gravity * length * (1 - Math.cos(angle));
  return { kinetic, potential, total: kinetic + potential };
}
export function circuitMeasurements(
  voltage: number,
  resistance: number,
  bulbResistance: number,
  closed: boolean,
) {
  const totalResistance = resistance + bulbResistance;
  const current = closed && totalResistance > 0 ? voltage / totalResistance : 0;
  return {
    totalResistance,
    current,
    bulbVoltage: current * bulbResistance,
    bulbPower: current ** 2 * bulbResistance,
  };
}
export function lensImage(
  focalLength: number,
  objectDistance: number,
  objectHeight: number,
) {
  const atFocus = Math.abs(objectDistance - focalLength) < 1e-8;
  const distance = atFocus
    ? Infinity
    : (focalLength * objectDistance) / (objectDistance - focalLength);
  const magnification = -distance / objectDistance;
  return {
    atFocus,
    distance,
    height: magnification * objectHeight,
    magnification,
    virtual: distance < 0,
  };
}
