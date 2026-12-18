import { lensImage, pendulumEnergy, stepPendulum } from "./physics";

export type PhysicsId =
  | "pendulum"
  | "spring"
  | "projectile"
  | "incline"
  | "collision"
  | "circuit"
  | "optics"
  | "refraction"
  | "waves"
  | "buoyancy";
export type Parameters = Record<string, number>;
export interface Variable {
  key: string;
  label: string;
  unit: string;
  min: number;
  max: number;
  step: number;
  value: number;
  options?: Array<{ value: number; label: string }>;
}
export interface PhysicsLesson {
  id: PhysicsId;
  title: string;
  category: string;
  summary: string;
  question: string;
  formula: string;
  assumptions: string;
  source: string;
  variables: Variable[];
}
const v = (
  key: string,
  label: string,
  unit: string,
  min: number,
  max: number,
  step: number,
  value: number,
): Variable => ({ key, label, unit, min, max, step, value });
const source = (book: number, page: string) =>
  `https://openstax.org/books/university-physics-volume-${book}/pages/${page}`;
export const PHYSICS_LESSONS: PhysicsLesson[] = [
  {
    id: "pendulum",
    title: "Con lắc đơn",
    category: "Dao động",
    summary: "Đo chu kỳ, theo dõi chuyển hóa cơ năng.",
    question: "Chiều dài dây ảnh hưởng đến chu kỳ như thế nào?",
    formula: "θ″ = −(g/l) sin θ;  T₀ = 2π√(l/g)",
    assumptions:
      "Dây không dãn, vật coi là chất điểm. Giải số RK4 cho góc hữu hạn; T₀ là giá trị lý thuyết góc nhỏ. Không có lực cản.",
    source: source(1, "15-4-pendulums"),
    variables: [
      v("length", "Chiều dài dây", "m", 0.4, 1.8, 0.05, 1.2),
      v("angle", "Góc thả ban đầu", "°", 5, 60, 1, 25),
      v("mass", "Khối lượng", "kg", 0.1, 1, 0.05, 0.3),
      v("gravity", "Gia tốc trọng trường", "m/s²", 1.62, 15, 0.01, 9.81),
    ],
  },
  {
    id: "spring",
    title: "Con lắc lò xo",
    category: "Dao động",
    summary: "Thay độ cứng và khối lượng, so sánh dao động.",
    question: "Tăng khối lượng gấp đôi có làm chu kỳ tăng gấp đôi?",
    formula: "x = A cos(√(k/m)t);  T = 2π√(m/k)",
    assumptions:
      "Lò xo nằm ngang, tuân theo Hooke, bỏ qua ma sát và khối lượng lò xo. Li độ đo từ vị trí cân bằng.",
    source: source(1, "15-2-simple-harmonic-motion"),
    variables: [
      v("mass", "Khối lượng", "kg", 0.1, 2, 0.1, 0.5),
      v("stiffness", "Độ cứng", "N/m", 5, 80, 1, 20),
      v("amplitude", "Biên độ", "m", 0.02, 0.3, 0.01, 0.15),
    ],
  },
  {
    id: "projectile",
    title: "Chuyển động ném xiên",
    category: "Cơ học",
    summary: "Đo tầm xa, độ cao và thời gian bay.",
    question: "Góc phóng nào cho tầm xa lớn nhất ở cùng vận tốc?",
    formula: "x = v₀ cos α · t;  y = v₀ sin α · t − gt²/2",
    assumptions:
      "Phóng và chạm đất ở cùng độ cao. Bỏ qua sức cản không khí; quỹ đạo hiển thị theo tỉ lệ thu nhỏ, số đo dùng mét.",
    source: source(1, "4-3-projectile-motion"),
    variables: [
      v("speed", "Vận tốc phóng", "m/s", 2, 15, 0.5, 8),
      v("angle", "Góc phóng", "°", 10, 80, 1, 45),
      v("gravity", "Gia tốc trọng trường", "m/s²", 1.62, 15, 0.01, 9.81),
    ],
  },
  {
    id: "incline",
    title: "Mặt phẳng nghiêng",
    category: "Cơ học",
    summary: "Đối chiếu lực kéo, ma sát và gia tốc.",
    question: "Vật bắt đầu trượt ở góc nghiêng nào?",
    formula: "a = g(sin α − μₖ cos α);  N = mg cos α",
    assumptions:
      "Vật bắt đầu từ nghỉ trên máng dài 3 m. Hệ số ma sát nghỉ bằng 1,2 lần hệ số ma sát trượt; mô hình dừng tại cuối máng.",
    source: source(1, "6-2-friction"),
    variables: [
      v("angle", "Góc nghiêng", "°", 5, 55, 1, 25),
      v("friction", "Hệ số ma sát trượt", "", 0, 0.6, 0.01, 0.15),
      v("mass", "Khối lượng", "kg", 0.2, 3, 0.1, 1),
    ],
  },
  {
    id: "collision",
    title: "Va chạm một chiều",
    category: "Cơ học",
    summary: "Khảo sát bảo toàn động lượng và độ đàn hồi.",
    question: "Động lượng có đổi khi va chạm không đàn hồi?",
    formula: "m₁u₁ + m₂u₂ = m₁v₁ + m₂v₂;  v₂ − v₁ = e(u₁ − u₂)",
    assumptions:
      "Va chạm một chiều, xe 2 ban đầu đứng yên. Bỏ qua ma sát; e = 1 đàn hồi, e = 0 hai xe cùng vận tốc sau va chạm.",
    source: source(1, "9-4-types-of-collisions"),
    variables: [
      v("mass1", "Khối lượng xe 1", "kg", 0.2, 2, 0.1, 0.5),
      v("mass2", "Khối lượng xe 2", "kg", 0.2, 2, 0.1, 0.5),
      v("speed", "Vận tốc xe 1", "m/s", 0.2, 2, 0.1, 0.8),
      v("restitution", "Hệ số đàn hồi e", "", 0, 1, 0.1, 1),
    ],
  },
  {
    id: "circuit",
    title: "Mạch điện một chiều",
    category: "Điện học",
    summary: "Đóng mạch, đo I và so sánh nối tiếp / song song.",
    question: "Hai điện trở mắc song song làm dòng tổng đổi ra sao?",
    formula: "I = U/R;  Rnt = R₁ + R₂;  1/Rss = 1/R₁ + 1/R₂",
    assumptions:
      "Nguồn và dây dẫn lý tưởng; điện trở thuần không đổi theo nhiệt độ. Dòng hiển thị là dòng tổng của nguồn.",
    source: source(2, "9-4-ohms-law"),
    variables: [
      v("voltage", "Điện áp nguồn", "V", 0, 24, 0.5, 6),
      v("resistance1", "Điện trở R₁", "Ω", 10, 200, 5, 40),
      v("resistance2", "Điện trở R₂", "Ω", 10, 200, 5, 60),
      {
        ...v("parallel", "Cách mắc điện trở", "", 0, 1, 1, 0),
        options: [
          { value: 0, label: "Nối tiếp" },
          { value: 1, label: "Song song" },
        ],
      },
      {
        ...v("closed", "Công tắc", "", 0, 1, 1, 1),
        options: [
          { value: 0, label: "Ngắt mạch" },
          { value: 1, label: "Đóng mạch" },
        ],
      },
    ],
  },
  {
    id: "optics",
    title: "Thấu kính hội tụ",
    category: "Quang học",
    summary: "Đặt vật, tìm ảnh thật / ảnh ảo và độ phóng đại.",
    question: "Ảnh thay đổi thế nào khi vật đi qua tiêu điểm?",
    formula: "1/f = 1/d + 1/d′;  k = −d′/d",
    assumptions:
      "Thấu kính mỏng, tia gần trục; đơn vị cm. Ảnh ảo cùng phía vật, không hứng được trên màn. Vật tại tiêu điểm cho ảnh ở vô cực.",
    source: source(3, "2-4-thin-lenses"),
    variables: [
      v("focal", "Tiêu cự", "cm", 5, 20, 1, 10),
      v("distance", "Khoảng cách vật", "cm", 5, 60, 1, 30),
    ],
  },
  {
    id: "refraction",
    title: "Khúc xạ & phản xạ toàn phần",
    category: "Quang học",
    summary: "Đổi môi trường, đo góc khúc xạ và góc giới hạn.",
    question: "Khi nào tia khúc xạ biến mất?",
    formula: "n₁ sin i = n₂ sin r;  sin i₍gh₎ = n₂/n₁ (n₁ > n₂)",
    assumptions:
      "Hai môi trường trong suốt đồng nhất, mặt phân cách phẳng. Góc đo với pháp tuyến; chỉ biểu diễn đường đi tia, không biểu diễn cường độ Fresnel.",
    source: source(3, "1-3-refraction"),
    variables: [
      v("angle", "Góc tới", "°", 0, 85, 1, 35),
      v("n1", "Chiết suất môi trường 1", "", 1, 2, 0.01, 1),
      v("n2", "Chiết suất môi trường 2", "", 1, 2, 0.01, 1.5),
    ],
  },
  {
    id: "waves",
    title: "Sóng dừng trên dây",
    category: "Sóng",
    summary: "Đổi lực căng và số bụng, tìm tần số cộng hưởng.",
    question: "Lực căng gấp bốn làm tần số riêng đổi bao nhiêu?",
    formula: "v = √(F/μ);  fₙ = nv/(2L);  λₙ = 2L/n",
    assumptions:
      "Dây đồng nhất, cố định hai đầu; mô hình ở đúng mode cộng hưởng đã chọn. Chuyển động được làm chậm 20 lần để quan sát.",
    source: source(1, "16-6-standing-waves-and-resonance"),
    variables: [
      v("length", "Chiều dài dây", "m", 0.5, 2, 0.1, 1.2),
      v("tension", "Lực căng", "N", 2, 30, 1, 10),
      v(
        "density",
        "Khối lượng trên đơn vị dài",
        "kg/m",
        0.005,
        0.05,
        0.005,
        0.01,
      ),
      v("mode", "Số bụng sóng n", "", 1, 5, 1, 2),
    ],
  },
  {
    id: "buoyancy",
    title: "Lực đẩy Archimedes",
    category: "Chất lưu",
    summary: "Nhúng vật và so sánh lực kế trước / sau.",
    question: "Lực đẩy phụ thuộc độ sâu hay thể tích chìm?",
    formula: "Fₐ = ρgVchìm;  P = ρvật gV;  Fkế = P − Fₐ",
    assumptions:
      "Vật treo trên lực kế, được nhúng theo phần thể tích chọn. Khối lượng riêng vật lớn hơn chất lỏng trong toàn bộ phạm vi; bỏ qua lực căng bề mặt.",
    source: source(1, "14-4-archimedes-principle-and-buoyancy"),
    variables: [
      v("volume", "Thể tích vật", "cm³", 50, 300, 10, 150),
      v("density", "Khối lượng riêng chất lỏng", "kg/m³", 700, 1200, 10, 1000),
      v(
        "objectDensity",
        "Khối lượng riêng vật",
        "kg/m³",
        1500,
        8000,
        100,
        2700,
      ),
      v("immersion", "Phần thể tích chìm", "%", 0, 100, 5, 60),
    ],
  },
];
export const defaultsFor = (id: PhysicsId): Parameters =>
  Object.fromEntries(
    PHYSICS_LESSONS.find((l) => l.id === id)!.variables.map((v) => [
      v.key,
      v.value,
    ]),
  );
export interface SimulationState {
  time: number;
  angle: number;
  angularVelocity: number;
}
export const initialSimulation = (p: Parameters): SimulationState => ({
  time: 0,
  angle: ((p.angle || 0) * Math.PI) / 180,
  angularVelocity: 0,
});
export function advanceSimulation(
  id: PhysicsId,
  p: Parameters,
  s: SimulationState,
  dt: number,
): SimulationState {
  const duration = Math.min(0.05, Math.max(0, Number.isFinite(dt) ? dt : 0));
  if (id === "pendulum") {
    const next = stepPendulum(
      s.angle,
      s.angularVelocity,
      p.length,
      p.gravity,
      0,
      duration,
    );
    return {
      time: s.time + duration,
      angle: next.angle,
      angularVelocity: next.velocity,
    };
  }
  return { ...s, time: s.time + duration };
}
export interface Reading {
  label: string;
  value: number;
  unit: string;
  digits?: number;
}
export interface PhysicsResult {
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
export function evaluatePhysics(
  id: PhysicsId,
  p: Parameters,
  s: SimulationState,
): PhysicsResult {
  const t = s.time,
    rad = Math.PI / 180;
  switch (id) {
    case "pendulum": {
      const e = pendulumEnergy(
        s.angle,
        s.angularVelocity,
        p.length,
        p.mass,
        p.gravity,
      );
      return {
        readings: [
          r(
            "Chu kỳ góc nhỏ T₀",
            2 * Math.PI * Math.sqrt(p.length / p.gravity),
            "s",
          ),
          r("Tốc độ", Math.abs(s.angularVelocity * p.length), "m/s"),
          r("Cơ năng", e.total, "J", 3),
        ],
        pose: { angle: s.angle, length: p.length },
        status: "Dao động không lực cản",
        plot: s.angle / rad,
        plotLabel: "Góc lệch",
        plotUnit: "°",
      };
    }
    case "spring": {
      const w = Math.sqrt(p.stiffness / p.mass),
        x = p.amplitude * Math.cos(w * t),
        speed = -p.amplitude * w * Math.sin(w * t);
      return {
        readings: [
          r("Chu kỳ", (2 * Math.PI) / w, "s"),
          r("Li độ", x, "m", 3),
          r("Cơ năng", 0.5 * p.stiffness * p.amplitude ** 2, "J", 3),
        ],
        pose: { x, speed },
        status: "Li độ tính từ vị trí cân bằng",
        plot: x,
        plotLabel: "Li độ",
        plotUnit: "m",
      };
    }
    case "projectile": {
      const a = p.angle * rad,
        flight = (2 * p.speed * Math.sin(a)) / p.gravity,
        tt = Math.min(t, flight),
        x = p.speed * Math.cos(a) * tt,
        y = Math.max(0, p.speed * Math.sin(a) * tt - 0.5 * p.gravity * tt * tt);
      return {
        readings: [
          r("Tầm xa", (p.speed ** 2 * Math.sin(2 * a)) / p.gravity, "m"),
          r(
            "Độ cao cực đại",
            (p.speed * Math.sin(a)) ** 2 / (2 * p.gravity),
            "m",
          ),
          r("Thời gian bay", flight, "s"),
        ],
        pose: {
          x,
          y,
          range: (p.speed ** 2 * Math.sin(2 * a)) / p.gravity,
          flight,
        },
        status: t >= flight ? "Đã chạm mặt đất" : "Bỏ qua sức cản không khí",
        plot: y,
        plotLabel: "Độ cao",
        plotUnit: "m",
      };
    }
    case "incline": {
      const a = p.angle * rad,
        g = 9.81,
        normal = p.mass * g * Math.cos(a),
        moves = Math.tan(a) > 1.2 * p.friction,
        acc = moves ? g * (Math.sin(a) - p.friction * Math.cos(a)) : 0,
        end = acc > 0 ? Math.sqrt(6 / acc) : Infinity,
        tt = Math.min(t, end),
        distance = 0.5 * acc * tt * tt;
      return {
        readings: [
          r("Gia tốc", acc, "m/s²"),
          r("Phản lực", normal, "N"),
          r(
            "Lực ma sát",
            moves ? p.friction * normal : p.mass * g * Math.sin(a),
            "N",
          ),
        ],
        pose: { distance, angle: a, speed: acc * tt },
        status: !moves
          ? "Ma sát nghỉ giữ vật đứng yên"
          : t >= end
            ? "Vật đã đến cuối máng 3 m"
            : "Vật đang trượt xuống máng",
        plot: distance,
        plotLabel: "Quãng đường",
        plotUnit: "m",
      };
    }
    case "collision": {
      const m = p.mass1,
        n = p.mass2,
        u = p.speed,
        e = p.restitution,
        hit = 1.4 / u,
        v1 = ((m - e * n) * u) / (m + n),
        v2 = ((1 + e) * m * u) / (m + n),
        after = t >= hit,
        tt = Math.min(t, hit),
        ta = Math.max(0, t - hit);
      return {
        readings: [
          r("Động lượng tổng", m * u, "kg·m/s", 3),
          r("Vận tốc xe 1", after ? v1 : u, "m/s"),
          r("Vận tốc xe 2", after ? v2 : 0, "m/s"),
        ],
        pose: {
          x1: -1.7 + u * tt + v1 * ta,
          x2: 0.3 + v2 * ta,
          after: after ? 1 : 0,
        },
        status: after
          ? "Đã va chạm — so sánh vận tốc hai xe"
          : "Xe 2 ban đầu đứng yên",
        plot: after ? 0.5 * m * v1 * v1 + 0.5 * n * v2 * v2 : 0.5 * m * u * u,
        plotLabel: "Động năng tổng",
        plotUnit: "J",
      };
    }
    case "circuit": {
      const R = p.parallel
          ? 1 / (1 / p.resistance1 + 1 / p.resistance2)
          : p.resistance1 + p.resistance2,
        I = p.closed ? p.voltage / R : 0;
      return {
        readings: [
          r("Điện trở tương đương", R, "Ω"),
          r("Dòng tổng", I, "A", 3),
          r("Công suất nguồn", p.voltage * I, "W", 3),
        ],
        pose: { current: I, parallel: p.parallel, closed: p.closed },
        status: p.closed
          ? p.parallel
            ? "Hai nhánh song song"
            : "Hai điện trở nối tiếp"
          : "Công tắc đang ngắt",
        plot: I,
        plotLabel: "Cường độ dòng",
        plotUnit: "A",
      };
    }
    case "optics": {
      const lens = lensImage(p.focal, p.distance, 5);
      return {
        readings: [
          r("Khoảng cách ảnh", lens.distance, "cm"),
          r("Độ phóng đại", lens.magnification, "lần"),
          r("Tiêu cự", p.focal, "cm"),
        ],
        pose: {
          image: lens.distance,
          object: p.distance,
          focal: p.focal,
          height: lens.height,
          virtual: lens.virtual ? 1 : 0,
        },
        status: lens.atFocus
          ? "Vật tại tiêu điểm — ảnh ở vô cực"
          : lens.virtual
            ? "Ảnh ảo, cùng chiều — không hứng trên màn"
            : "Ảnh thật, ngược chiều — hứng được trên màn",
        plot: Number.isFinite(lens.distance) ? lens.distance : 0,
        plotLabel: "Khoảng cách ảnh (0 tại vô cực)",
        plotUnit: "cm",
      };
    }
    case "refraction": {
      const a = p.angle * rad,
        ratio = (p.n1 * Math.sin(a)) / p.n2,
        tir = ratio > 1 + 1e-12,
        b = tir ? NaN : Math.asin(Math.min(1, ratio)),
        critical = p.n1 > p.n2 ? Math.asin(p.n2 / p.n1) / rad : NaN;
      return {
        readings: [
          r("Góc khúc xạ", b / rad, "°"),
          r("Góc giới hạn", critical, "°"),
          r("Góc phản xạ", p.angle, "°"),
        ],
        pose: { incidence: a, refraction: b, tir: tir ? 1 : 0 },
        status: tir
          ? "Phản xạ toàn phần"
          : p.n1 <= p.n2
            ? "Không có góc giới hạn theo chiều truyền này"
            : "Có tia khúc xạ và tia phản xạ",
        plot: tir ? 0 : b / rad,
        plotLabel: "Góc khúc xạ (0 khi toàn phần)",
        plotUnit: "°",
      };
    }
    case "waves": {
      const speed = Math.sqrt(p.tension / p.density),
        f = (p.mode * speed) / (2 * p.length);
      return {
        readings: [
          r("Tần số riêng", f, "Hz"),
          r("Bước sóng", (2 * p.length) / p.mode, "m"),
          r("Tốc độ truyền sóng", speed, "m/s"),
        ],
        pose: { phase: (2 * Math.PI * f * t) / 20, mode: p.mode },
        status: "Chuyển động chậm 20×; số đo là giá trị thực",
        plot: 0.08 * Math.cos((2 * Math.PI * f * t) / 20),
        plotLabel: "Li độ tại một bụng",
        plotUnit: "m",
      };
    }
    case "buoyancy": {
      const V = p.volume * 1e-6,
        B = (p.density * 9.81 * V * p.immersion) / 100,
        W = p.objectDensity * 9.81 * V;
      return {
        readings: [
          r("Lực đẩy Archimedes", B, "N", 3),
          r("Trọng lượng trong khí", W, "N", 3),
          r("Số chỉ lực kế", W - B, "N", 3),
        ],
        pose: { immersion: p.immersion / 100 },
        status: "Vật được giữ bằng lực kế; thay đổi phần thể tích chìm",
        plot: B,
        plotLabel: "Lực đẩy",
        plotUnit: "N",
      };
    }
  }
}
/** Stable exponential damping cannot overshoot, even after a long loading frame. */
export function dampCabinetAngle(current: number, target: number, dt: number) {
  return (
    target +
    (current - target) *
      Math.exp(-7 * Math.max(0, Number.isFinite(dt) ? dt : 0))
  );
}
export function formatReading(value: number, digits = 2) {
  return Number.isNaN(value)
    ? "—"
    : !Number.isFinite(value)
      ? value < 0
        ? "−∞"
        : "∞"
      : value.toLocaleString("vi-VN", {
          minimumFractionDigits: digits,
          maximumFractionDigits: digits,
        });
}
