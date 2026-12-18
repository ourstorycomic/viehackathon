import {
  evaluatePhysics,
  advanceSimulation,
  initialSimulation,
  type SimulationState,
  type Parameters,
  type PhysicsId,
  type Reading,
} from "./physicsStudio";
import { circuitMeasurements } from "./physics";
import { physics2DDefaults, type Physics2DId } from "./physics2dCatalog";

export interface Physics2DResult {
  readings: Reading[];
  pose: Record<string, number>;
  status: string;
  plot: number;
  plotLabel: string;
  plotUnit: string;
}
const r = (
  label: string,
  value: number,
  unit: string,
  digits = 2,
): Reading => ({ label, value, unit, digits });
const shared = new Set<Physics2DId>([
  "pendulum",
  "spring",
  "projectile",
  "incline",
  "collision",
  "optics",
  "refraction",
  "waves",
  "buoyancy",
  "network",
]);
const baseId = (id: Physics2DId) =>
  (id === "network" ? "circuit" : id) as PhysicsId;
const rad = Math.PI / 180;
export const INITIAL_PHYSICS_2D = (id: Physics2DId) =>
  initialSimulation(physics2DDefaults(id));

export function physics2DDuration(id: Physics2DId, p: Parameters) {
  switch (id) {
    case "projectile":
      return (2 * p.speed * Math.sin(p.angle * rad)) / p.gravity;
    case "freefall":
      return Math.sqrt((2 * p.height) / p.gravity);
    case "incline": {
      const a =
        Math.tan(p.angle * rad) > 1.2 * p.friction
          ? 9.81 *
            (Math.sin(p.angle * rad) - p.friction * Math.cos(p.angle * rad))
          : 0;
      return a > 0 ? Math.sqrt(6 / a) : 5;
    }
    case "newton": {
      const a = Math.max(0, (p.force - p.friction * p.mass * 9.81) / p.mass);
      return a > 0 ? Math.sqrt(10 / a) : 5;
    }
    case "collision":
      return 1.4 / p.speed + 2;
    case "rc":
      return 5 * p.resistance * p.capacitance * 1e-6;
    case "calorimetry":
      return (
        (5 * ((4180 * p.mass1 * p.mass2) / (p.mass1 + p.mass2))) / p.conductance
      );
    default:
      return 20;
  }
}
export function stepPhysics2D(
  id: Physics2DId,
  p: Parameters,
  s: SimulationState,
  dt: number,
): SimulationState {
  const duration = Math.min(0.25, Math.max(0, Number.isFinite(dt) ? dt : 0));
  if (id === "pendulum") {
    let next = s,
      left = duration;
    while (left > 1e-9) {
      const h = Math.min(0.05, left);
      next = advanceSimulation("pendulum", p, next, h);
      left -= h;
    }
    return next;
  }
  return { ...s, time: Math.min(physics2DDuration(id, p), s.time + duration) };
}
export function evaluatePhysics2D(
  id: Physics2DId,
  p: Parameters,
  s: SimulationState,
): Physics2DResult {
  if (shared.has(id)) {
    const result = evaluatePhysics(baseId(id), p, s);
    let extra = r("Thời gian hiển thị", s.time, "s");
    switch (id) {
      case "pendulum":
        extra = r("Góc lệch", s.angle / rad, "°");
        break;
      case "spring":
        extra = r("Vận tốc", result.pose.speed, "m/s", 3);
        break;
      case "projectile":
        extra = r(
          "Thời gian đã bay",
          Math.min(s.time, result.pose.flight),
          "s",
        );
        break;
      case "incline":
        extra = r("Tốc độ", result.pose.speed, "m/s");
        break;
      case "collision":
        extra = r("Động năng tổng", result.plot, "J", 3);
        break;
      case "network": {
        const R = p.parallel
          ? 1 / (1 / p.resistance1 + 1 / p.resistance2)
          : p.resistance1 + p.resistance2;
        const total = p.closed ? p.voltage / R : 0,
          i1 = p.parallel ? (p.closed ? p.voltage / p.resistance1 : 0) : total,
          i2 = p.parallel ? (p.closed ? p.voltage / p.resistance2 : 0) : total;
        return {
          ...result,
          readings: [
            r("R tương đương", R, "Ω"),
            r("Dòng tổng I", total, "A", 3),
            r("Dòng qua R₁", i1, "A", 3),
            r("Dòng qua R₂", i2, "A", 3),
          ],
          pose: { ...result.pose, i1, i2, R },
        };
      }
      case "optics":
        extra = r("Khoảng cách vật", p.distance, "cm");
        break;
      case "refraction":
        extra = r("Tỉ số n₁/n₂", p.n1 / p.n2, "", 3);
        break;
      case "waves":
        extra = r("Số bụng sóng", p.mode, "", 0);
        break;
      case "buoyancy":
        extra = r("Thể tích chìm", (p.volume * p.immersion) / 100, "cm³", 1);
        break;
    }
    return { ...result, readings: [...result.readings, extra] };
  }
  const t = Math.min(Math.max(0, s.time), physics2DDuration(id, p));
  switch (id) {
    case "circuit": {
      const a = circuitMeasurements(
        p.voltage,
        p.resistor,
        5,
        Boolean(p.closed),
      );
      return {
        readings: [
          r("Dòng điện", a.current, "A"),
          r("Điện áp đèn", a.bulbVoltage, "V"),
          r("Công suất đèn", a.bulbPower, "W"),
          r("Tổng điện trở", a.totalResistance, "Ω"),
        ],
        pose: { ...a },
        status: p.closed ? "Mạch kín" : "Mạch hở",
        plot: a.current,
        plotLabel: "Dòng điện",
        plotUnit: "A",
      };
    }
    case "freefall": {
      const fallen = 0.5 * p.gravity * t * t,
        h = Math.max(0, p.height - fallen),
        v = p.gravity * t;
      return {
        readings: [
          r("Độ cao còn lại", h, "m"),
          r("Vận tốc hướng xuống", v, "m/s"),
          r("Thời gian rơi", t, "s"),
          r("Cơ năng", p.mass * p.gravity * p.height, "J"),
        ],
        pose: {
          height: h,
          speed: v,
          fallen,
          kinetic: 0.5 * p.mass * v * v,
          potential: p.mass * p.gravity * h,
        },
        status:
          t >= physics2DDuration(id, p)
            ? "Kết thúc phép đo ngay trước va chạm đất"
            : "Rơi từ nghỉ, không có cản không khí",
        plot: h,
        plotLabel: "Độ cao",
        plotUnit: "m",
      };
    }
    case "newton": {
      const friction = Math.min(p.force, p.friction * p.mass * 9.81),
        acceleration = (p.force - friction) / p.mass,
        distance = 0.5 * acceleration * t * t,
        speed = acceleration * t;
      return {
        readings: [
          r("Lực tổng hợp", p.force - friction, "N"),
          r("Gia tốc", acceleration, "m/s²"),
          r("Tốc độ", speed, "m/s"),
          r("Quãng đường", distance, "m"),
        ],
        pose: { acceleration, distance, speed, friction },
        status:
          acceleration <= 0
            ? "Ma sát nghỉ cân bằng lực kéo"
            : distance >= 5 - 1e-8
              ? "Kết thúc đoạn đo 5 m — không mô phỏng va chạm"
              : "Xe chuyển động nhanh dần đều",
        plot: distance,
        plotLabel: "Quãng đường",
        plotUnit: "m",
      };
    }
    case "hooke": {
      const extension = p.force / p.stiffness,
        energy = 0.5 * p.stiffness * extension ** 2;
      return {
        readings: [
          r("Độ dãn", extension * 100, "cm"),
          r("Lực đàn hồi", p.force, "N"),
          r("Độ cứng k", p.stiffness, "N/m"),
          r("Thế năng đàn hồi", energy, "J", 3),
        ],
        pose: { extension, energy },
        status: "Cân bằng tĩnh trong miền Hooke lý tưởng",
        plot: extension,
        plotLabel: "Độ dãn",
        plotUnit: "m",
      };
    }
    case "rc": {
      const tau = p.resistance * p.capacitance * 1e-6,
        decay = Math.exp(-t / tau),
        u = p.voltage * (p.discharge ? decay : 1 - decay),
        i = (((p.discharge ? -1 : 1) * p.voltage) / p.resistance) * decay,
        C = p.capacitance * 1e-6;
      return {
        readings: [
          r("Điện áp tụ Uc", u, "V", 3),
          r("Dòng theo chiều nạp", i * 1000, "mA", 3),
          r("Điện tích tụ", C * u * 1000, "mC", 3),
          r("Hằng số thời gian τ", tau, "s", 3),
        ],
        pose: {
          voltage: u,
          current: i,
          tau,
          charge: C * u,
          energy: 0.5 * C * u * u,
        },
        status: p.discharge
          ? "Xả qua R; I âm so với chiều dòng nạp"
          : "Nạp từ 0 V; kết thúc đồ thị ở 5τ",
        plot: u,
        plotLabel: "Điện áp tụ",
        plotUnit: "V",
      };
    }
    case "interference": {
      const lambda = p.wavelength * 1e-9,
        a = p.separation * 1e-3,
        x = p.position * 1e-3,
        spacing = (lambda * p.screenDistance) / a,
        phase = (2 * Math.PI * a * x) / (lambda * p.screenDistance),
        intensity = Math.cos(phase / 2) ** 2;
      return {
        readings: [
          r("Khoảng vân", spacing * 1000, "mm", 3),
          r("Cường độ tương đối", intensity * 100, "%", 1),
          r("Hiệu quang trình", ((a * x) / p.screenDistance) * 1e9, "nm", 1),
          r("Vị trí đầu dò", p.position, "mm", 2),
        ],
        pose: { spacing: spacing * 1000, intensity, phase },
        status: "Hai khe hẹp kết hợp — chưa xét bao nhiễu xạ",
        plot: intensity * 100,
        plotLabel: "Cường độ tương đối",
        plotUnit: "%",
      };
    }
    case "gas": {
      const PV = p.moles * 8.314462618 * p.temperature,
        pressure = PV / (p.volume * 0.001);
      return {
        readings: [
          r("Áp suất tuyệt đối", pressure / 1000, "kPa"),
          r("Tích PV", PV, "J"),
          r("Nội năng khí", 1.5 * PV, "J"),
          r("Nhiệt độ", p.temperature - 273.15, "°C"),
        ],
        pose: { pressure, PV, energy: 1.5 * PV },
        status: "Khí lý tưởng đơn nguyên tử ở cân bằng; T dùng K",
        plot: pressure / 1000,
        plotLabel: "Áp suất",
        plotUnit: "kPa",
      };
    }
    case "calorimetry": {
      const C1 = p.mass1 * 4180,
        C2 = p.mass2 * 4180,
        equilibrium = (C1 * p.temp1 + C2 * p.temp2) / (C1 + C2),
        tau = (C1 * C2) / ((C1 + C2) * p.conductance),
        difference = (p.temp1 - p.temp2) * Math.exp(-t / tau),
        T1 = equilibrium + (C2 / (C1 + C2)) * difference,
        T2 = equilibrium - (C1 / (C1 + C2)) * difference,
        Q1 = C1 * (T1 - p.temp1),
        Q2 = C2 * (T2 - p.temp2);
      return {
        readings: [
          r("Nhiệt độ bình 1", T1, "°C"),
          r("Nhiệt độ bình 2", T2, "°C"),
          r("Nhiệt độ cân bằng", equilibrium, "°C"),
          r("Nhiệt bình 2 nhận (+)", Q2 / 1000, "kJ", 3),
        ],
        pose: {
          T1,
          T2,
          equilibrium,
          Q1,
          Q2,
          tau,
          heatFlow: p.conductance * (T1 - T2),
        },
        status:
          "Nhiệt lượng hai bình cộng lại bằng 0; có thể tua đến thời điểm cần đo",
        plot: T1,
        plotLabel: "Nhiệt độ bình 1",
        plotUnit: "°C",
      };
    }
    case "hydrostatics": {
      const gauge = p.density * 9.81 * p.depth,
        absolute = 101325 + gauge,
        force = gauge * p.area * 1e-4;
      return {
        readings: [
          r("Áp suất dư", gauge / 1000, "kPa"),
          r("Áp suất tuyệt đối", absolute / 1000, "kPa"),
          r("Lực dư lên đáy", force, "N"),
          r("Độ sâu", p.depth, "m"),
        ],
        pose: { gauge, absolute, force },
        status: "Đầu dò đo áp suất ở độ sâu h; lực dư tính trên diện tích S",
        plot: gauge / 1000,
        plotLabel: "Áp suất dư",
        plotUnit: "kPa",
      };
    }
    case "reflection":
      return {
        readings: [
          r("Góc tới i", p.angle, "°", 1),
          r("Góc phản xạ r", p.angle, "°", 1),
          r("Vật cách gương", p.distance, "cm", 1),
          r("Ảnh cách gương", p.distance, "cm", 1),
        ],
        pose: { angle: p.angle * rad, distance: p.distance },
        status: "Góc đo với pháp tuyến; ảnh ảo đối xứng qua mặt gương",
        plot: p.angle,
        plotLabel: "Góc phản xạ",
        plotUnit: "°",
      };
  }
  throw new Error(`Unknown 2D physics lesson: ${id}`);
}

export interface Physics2DPlot {
  min: number;
  max: number;
  marker: number;
  xLabel: string;
  xUnit: string;
  yLabel: string;
  yUnit: string;
  sample: (x: number) => number;
  second?: (x: number) => number;
  secondLabel?: string;
}
export function physics2DPlot(
  id: Physics2DId,
  p: Parameters,
  s: SimulationState,
): Physics2DPlot {
  const now = evaluatePhysics2D(id, p, s),
    evaluate = (x: number) => evaluatePhysics2D(id, p, { ...s, time: x });
  const result: Physics2DPlot = {
    min: 0,
    max: physics2DDuration(id, p),
    marker: s.time,
    xLabel: id === "waves" ? "Thời gian hiển thị (chậm 20×)" : "Thời gian",
    xUnit: "s",
    yLabel: now.plotLabel,
    yUnit: now.plotUnit,
    sample: (x) => evaluate(x).plot,
  };
  const sweep = (
    key: string,
    min: number,
    max: number,
    label: string,
    unit: string,
    marker = p[key],
  ) => ({
    ...result,
    min,
    max,
    marker,
    xLabel: label,
    xUnit: unit,
    sample: (x: number) => evaluatePhysics2D(id, { ...p, [key]: x }, s).plot,
  });
  switch (id) {
    case "hooke":
      return {
        ...result,
        min: 0,
        max: 10 / p.stiffness,
        marker: p.force / p.stiffness,
        xLabel: "Độ dãn Δl",
        xUnit: "m",
        yLabel: "Lực F",
        yUnit: "N",
        sample: (x) => p.stiffness * x,
      };
    case "network":
    case "circuit":
      return sweep("voltage", 0, 24, "Điện áp nguồn", "V");
    case "refraction":
      return sweep("angle", 0, 85, "Góc tới", "°");
    case "buoyancy":
      return sweep("immersion", 0, 100, "Phần thể tích chìm", "%");
    case "interference":
      return sweep("position", -5, 5, "Vị trí trên màn", "mm");
    case "gas":
      return sweep("volume", 1, 10, "Thể tích (giữ n, T)", "L");
    case "hydrostatics":
      return sweep("depth", 0, 3, "Độ sâu", "m");
    case "reflection":
      return sweep("angle", 0, 75, "Góc tới", "°");
    case "calorimetry":
      return {
        ...result,
        second: (x) => evaluate(x).pose.T2,
        secondLabel: "Bình 2",
      };
    case "spring":
    case "waves": {
      const period =
        id === "spring"
          ? 2 * Math.PI * Math.sqrt(p.mass / p.stiffness)
          : 20 / ((p.mode * Math.sqrt(p.tension / p.density)) / (2 * p.length));
      const span = Math.min(result.max, 4 * period),
        min = Math.min(Math.max(0, s.time - 0.8 * span), result.max - span);
      return { ...result, min, max: min + span };
    }
    default:
      return result;
  }
}
