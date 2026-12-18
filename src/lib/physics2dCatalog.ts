import { PHYSICS_LESSONS, type Variable } from "./physicsStudio";

export const PHYSICS_2D_GROUPS = [
  "Cơ học",
  "Dao động & Sóng",
  "Điện học",
  "Quang học",
  "Nhiệt học",
  "Chất lưu",
] as const;
export type Physics2DGroup = (typeof PHYSICS_2D_GROUPS)[number];
export type Physics2DId =
  | "pendulum"
  | "circuit"
  | "optics"
  | "spring"
  | "projectile"
  | "incline"
  | "collision"
  | "refraction"
  | "waves"
  | "buoyancy"
  | "freefall"
  | "newton"
  | "hooke"
  | "network"
  | "rc"
  | "interference"
  | "gas"
  | "calorimetry"
  | "hydrostatics"
  | "reflection";
export interface Physics2DLesson {
  id: Physics2DId;
  title: string;
  category: Physics2DGroup;
  summary: string;
  question: string;
  formula: string;
  assumptions: string;
  source: string;
  variables: Variable[];
  steps: string[];
  check: {
    question: string;
    options: string[];
    correct: number;
    explanation: string;
  };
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
const source = (volume: number, chapter: string) =>
  `https://openstax.org/books/university-physics-volume-${volume}/pages/${chapter}`;
const check = (
  question: string,
  options: string[],
  correct: number,
  explanation: string,
) => ({ question, options, correct, explanation });
const investigations: Record<
  string,
  { steps: string[]; check: Physics2DLesson["check"] }
> = {
  pendulum: {
    steps: [
      "Giữ góc nhỏ, ghi chu kỳ ở ba chiều dài dây.",
      "Tăng khối lượng và đối chiếu chu kỳ.",
      "Đặt góc lớn; phân biệt chu kỳ thực và công thức góc nhỏ.",
    ],
    check: check(
      "Chiều dài tăng 4 lần thì chu kỳ góc nhỏ đổi thế nào?",
      ["Tăng 4 lần", "Tăng 2 lần", "Không đổi"],
      1,
      "T₀ tỉ lệ với √l, vì vậy √4 = 2.",
    ),
  },
  spring: {
    steps: [
      "Ghi chu kỳ với m = 0,5 kg và k = 20 N/m.",
      "Tăng khối lượng 4 lần, so sánh chu kỳ.",
      "Đổi biên độ và kiểm tra cơ năng thay đổi.",
    ],
    check: check(
      "Tăng khối lượng 4 lần, giữ k thì T…",
      ["Tăng 2 lần", "Tăng 4 lần", "Giảm 2 lần"],
      0,
      "T = 2π√(m/k), nên chu kỳ tăng √4 = 2 lần.",
    ),
  },
  projectile: {
    steps: [
      "Phóng ở góc 30° và ghi tầm xa.",
      "Giữ vận tốc, đổi góc sang 60° và so sánh.",
      "Thử góc 45° rồi đối chiếu độ cao cực đại.",
    ],
    check: check(
      "Ở cùng độ cao và bỏ qua cản không khí, góc nào cho tầm xa lớn nhất?",
      ["30°", "45°", "60°"],
      1,
      "R = v₀² sin(2α)/g đạt cực đại khi 2α = 90°.",
    ),
  },
  incline: {
    steps: [
      "Tăng dần góc nghiêng đến khi vật trượt.",
      "Giữ góc, tăng ma sát và ghi gia tốc.",
      "Đổi khối lượng: so sánh gia tốc và phản lực.",
    ],
    check: check(
      "Trên cùng máng và cùng hệ số ma sát, tăng khối lượng làm gia tốc trượt…",
      ["Tăng", "Giảm", "Không đổi"],
      2,
      "Trong mô hình này, khối lượng triệt tiêu trong a = g(sinα − μ cosα).",
    ),
  },
  collision: {
    steps: [
      "Cho hai xe cùng khối lượng, e = 1; chạy qua thời điểm chạm.",
      "Đổi e = 0 và ghi vận tốc sau va chạm.",
      "So sánh động lượng và động năng trước/sau.",
    ],
    check: check(
      "Với e = 0, hai xe sau va chạm có…",
      ["Cùng vận tốc", "Cùng động năng", "Vận tốc bằng 0"],
      0,
      "Va chạm mềm có v₁ = v₂. Động lượng được bảo toàn, động năng có thể giảm.",
    ),
  },
  circuit: {
    steps: [
      "Đóng công tắc, ghi U và I.",
      "Giữ R, tăng U gấp đôi; ghi số liệu.",
      "Giữ U, tăng R và quan sát công suất đèn.",
    ],
    check: check(
      "Giữ tổng điện trở, tăng U gấp đôi thì I…",
      ["Không đổi", "Tăng 2 lần", "Tăng 4 lần"],
      1,
      "Định luật Ohm: I = U/Rtổng.",
    ),
  },
  optics: {
    steps: [
      "Đặt vật ngoài 2f và ghi vị trí ảnh.",
      "Đưa vật vào khoảng f đến 2f.",
      "Đưa vật vào trong f, xác định chiều ảnh và khả năng hứng ảnh.",
    ],
    check: check(
      "Vật nằm trong tiêu cự thấu kính hội tụ cho…",
      ["Ảnh thật ngược chiều", "Không có ảnh", "Ảnh ảo cùng chiều"],
      2,
      "Với d < f, d′ âm; ảnh ảo cùng phía vật và cùng chiều.",
    ),
  },
  refraction: {
    steps: [
      "Cho n₁ = 1, n₂ = 1,5 và tăng góc tới.",
      "Đảo hai môi trường; xác định góc giới hạn.",
      "Tăng góc tới vượt giới hạn và quan sát tia khúc xạ.",
    ],
    check: check(
      "Phản xạ toàn phần có thể xảy ra khi…",
      ["n₁ > n₂ và i vượt góc giới hạn", "n₁ < n₂", "i = 0°"],
      0,
      "Ánh sáng phải truyền từ môi trường chiết quang hơn sang kém hơn và vượt góc giới hạn.",
    ),
  },
  waves: {
    steps: [
      "Chọn mode n = 1 và ghi tần số.",
      "Đổi n = 2, 3; đếm nút và bụng.",
      "Tăng lực căng 4 lần và so sánh tần số.",
    ],
    check: check(
      "Tăng lực căng 4 lần, giữ L và μ thì tần số riêng…",
      ["Tăng 4 lần", "Tăng 2 lần", "Không đổi"],
      1,
      "fₙ tỉ lệ với √F nên tăng √4 = 2 lần.",
    ),
  },
  buoyancy: {
    steps: [
      "Ghi số chỉ lực kế khi vật chưa chìm.",
      "Nhúng vật 50% rồi 100%, ghi lực đẩy.",
      "Giữ thể tích chìm, đổi khối lượng riêng chất lỏng.",
    ],
    check: check(
      "Giữ ρ và Vchìm, nhúng vật sâu thêm làm lực đẩy…",
      ["Tăng", "Giảm", "Không đổi"],
      2,
      "Fₐ = ρgVchìm không phụ thuộc độ sâu nếu chất lỏng không đổi mật độ.",
    ),
  },
};
const groups: Record<string, Physics2DGroup> = {
  pendulum: "Dao động & Sóng",
  spring: "Dao động & Sóng",
  projectile: "Cơ học",
  incline: "Cơ học",
  collision: "Cơ học",
  circuit: "Điện học",
  optics: "Quang học",
  refraction: "Quang học",
  waves: "Dao động & Sóng",
  buoyancy: "Chất lưu",
};
const inherited: Physics2DLesson[] = PHYSICS_LESSONS.map((lesson) => ({
  ...lesson,
  category: groups[lesson.id],
  ...investigations[lesson.id],
  ...(lesson.id === "spring"
    ? { source: source(1, "15-1-simple-harmonic-motion") }
    : {}),
  ...(lesson.id === "circuit"
    ? {
        title: "Mạch điện với bóng đèn",
        summary: "Đóng công tắc, khảo sát dòng điện và công suất bóng đèn.",
        formula: "I = U/(R + Rđ); Pđ = I²Rđ",
        assumptions:
          "Nguồn và dây lý tưởng; đèn có điện trở không đổi Rđ = 5 Ω, chưa xét sự tăng điện trở theo nhiệt độ.",
        variables: [
          v("voltage", "Điện áp nguồn", "V", 0, 24, 0.5, 12),
          v("resistor", "Điện trở", "Ω", 1, 100, 1, 10),
        ],
      }
    : {}),
}));
const network = PHYSICS_LESSONS.find((l) => l.id === "circuit")!;
export const PHYSICS_2D_LESSONS: Physics2DLesson[] = [
  ...inherited,
  {
    id: "freefall",
    title: "Rơi tự do",
    category: "Cơ học",
    summary: "Đo thời gian rơi, vận tốc và chuyển hóa năng lượng.",
    question: "Khối lượng có ảnh hưởng thời gian rơi trong chân không?",
    formula: "h = h₀ − gt²/2; v = gt; tᵣ = √(2h₀/g)",
    assumptions:
      "Thả từ nghỉ, g không đổi, không có lực cản. Kết thúc phép đo ngay trước va chạm đất; không mô phỏng nảy.",
    source: source(1, "3-5-free-fall"),
    variables: [
      v("height", "Độ cao thả", "m", 1, 80, 1, 20),
      v("gravity", "Trọng trường", "m/s²", 1.62, 15, 0.01, 9.81),
      v("mass", "Khối lượng", "kg", 0.1, 5, 0.1, 1),
    ],
    steps: [
      "Thả từ 20 m và ghi thời gian chạm đất.",
      "Tăng khối lượng, giữ độ cao; so sánh thời gian.",
      "Đổi trọng trường và đối chiếu cơ năng trước/sau.",
    ],
    check: check(
      "Trong chân không, hai vật khác khối lượng thả cùng độ cao…",
      ["Vật nặng rơi nhanh hơn", "Rơi cùng thời gian", "Vật nhẹ rơi nhanh hơn"],
      1,
      "Cả hai có cùng gia tốc g; tᵣ = √(2h₀/g) không chứa khối lượng.",
    ),
  },
  {
    id: "newton",
    title: "Định luật II Newton",
    category: "Cơ học",
    summary: "Kéo xe trên đoạn đo 5 m, so sánh lực, khối lượng và gia tốc.",
    question: "Giữ lực tổng hợp, tăng khối lượng làm gia tốc đổi ra sao?",
    formula: "Fhợp = ma; x = at²/2; v = at",
    assumptions:
      "Xe khởi hành từ nghỉ. Hệ số ma sát nghỉ và trượt lấy bằng nhau; lực kéo nằm ngang, không đổi. Kết thúc đo tại x = 5 m.",
    source: source(1, "5-3-newtons-second-law"),
    variables: [
      v("force", "Lực kéo", "N", 0, 20, 0.5, 5),
      v("mass", "Khối lượng xe", "kg", 0.2, 5, 0.1, 1),
      v("friction", "Hệ số ma sát", "", 0, 0.6, 0.01, 0.1),
    ],
    steps: [
      "Đặt ma sát bằng 0, tăng lực kéo và ghi gia tốc.",
      "Giữ lực, tăng khối lượng gấp đôi.",
      "Tăng ma sát đến khi xe không thể bắt đầu chuyển động.",
    ],
    check: check(
      "Cùng lực tổng hợp, khối lượng gấp đôi thì gia tốc…",
      ["Giảm một nửa", "Tăng gấp đôi", "Không đổi"],
      0,
      "a = Fhợp/m nên tỉ lệ nghịch với khối lượng.",
    ),
  },
  {
    id: "hooke",
    title: "Định luật Hooke",
    category: "Dao động & Sóng",
    summary: "Đo độ dãn theo lực kéo và xác định độ cứng lò xo.",
    question: "Đồ thị F theo Δl cho biết điều gì?",
    formula: "F = kΔl; Eđh = k(Δl)²/2",
    assumptions:
      "Lò xo lý tưởng trong miền đàn hồi tuyến tính; bỏ qua khối lượng và không mô phỏng phá hủy. Đây là phép đo cân bằng tĩnh.",
    source: source(1, "15-1-simple-harmonic-motion"),
    variables: [
      v("force", "Lực kéo", "N", 0, 10, 0.25, 3),
      v("stiffness", "Độ cứng", "N/m", 20, 200, 5, 50),
    ],
    steps: [
      "Giữ k, ghi độ dãn ở ba lực kéo.",
      "Mở đồ thị F–Δl và xác định hệ số góc.",
      "Tăng k gấp đôi, giữ F; so sánh độ dãn.",
    ],
    check: check(
      "Hệ số góc đồ thị F theo Δl là…",
      ["Khối lượng", "Độ cứng k", "Chu kỳ"],
      1,
      "F = kΔl là đường thẳng qua gốc, hệ số góc bằng k.",
    ),
  },
  {
    ...network,
    id: "network",
    category: "Điện học",
    title: "Điện trở nối tiếp & song song",
    steps: [
      "Ghi điện trở tương đương khi mắc nối tiếp.",
      "Giữ U, R₁, R₂ rồi chuyển sang song song.",
      "So sánh dòng mỗi nhánh và kiểm tra dòng tổng.",
    ],
    check: check(
      "Hai điện trở dương mắc song song có R tương đương…",
      ["Lớn hơn cả hai", "Bằng tổng hai điện trở", "Nhỏ hơn điện trở nhỏ nhất"],
      2,
      "1/R = 1/R₁ + 1/R₂ nên R nhỏ hơn mỗi điện trở nhánh.",
    ),
  },
  {
    id: "rc",
    title: "Nạp và xả tụ điện",
    category: "Điện học",
    summary: "Theo dõi điện áp, dòng điện và năng lượng của mạch RC.",
    question: "Sau một hằng số thời gian, tụ nạp được bao nhiêu?",
    formula: "τ = RC; Uc,nạp = U(1 − e⁻ᵗ/τ); Uc,xả = Ue⁻ᵗ/τ",
    assumptions:
      "Tụ và nguồn lý tưởng, không rò điện. Chọn Xả bắt đầu với tụ đã nạp đầy ở điện áp U; đổi thông số sẽ bắt đầu lại phép đo.",
    source: source(2, "10-5-rc-circuits"),
    variables: [
      v("voltage", "Điện áp ban đầu / nguồn", "V", 1, 24, 0.5, 6),
      v("resistance", "Điện trở", "Ω", 500, 10000, 100, 2000),
      v("capacitance", "Điện dung", "µF", 100, 2000, 100, 500),
      {
        ...v("discharge", "Quá trình", "", 0, 1, 1, 0),
        options: [
          { value: 0, label: "Nạp tụ từ 0 V" },
          { value: 1, label: "Xả tụ đã nạp đầy" },
        ],
      },
    ],
    steps: [
      "Chạy đến t = τ và ghi Uc/U.",
      "Tăng R gấp đôi, so sánh thời gian nạp.",
      "Chọn Xả và kiểm tra chiều dòng điện âm theo quy ước nạp.",
    ],
    check: check(
      "Khi nạp từ 0 V, tại t = τ thì Uc xấp xỉ…",
      ["37% U", "50% U", "63% U"],
      2,
      "1 − e⁻¹ ≈ 0,632; khi xả còn e⁻¹ ≈ 0,368.",
    ),
  },
  {
    id: "interference",
    title: "Giao thoa ánh sáng Young",
    category: "Quang học",
    summary: "Thay bước sóng và khoảng cách khe để đo khoảng vân.",
    question: "Tăng khoảng cách giữa hai khe làm khoảng vân đổi thế nào?",
    formula: "i = λD/a; I/Imax = cos²(πax/(λD))",
    assumptions:
      "Hai khe rất hẹp, cùng cường độ, kết hợp, góc nhỏ và màn xa. Chưa xét bao nhiễu xạ do độ rộng mỗi khe. Dải màu chỉ minh họa bước sóng.",
    source: source(3, "3-1-youngs-double-slit-interference"),
    variables: [
      v("wavelength", "Bước sóng", "nm", 400, 700, 10, 550),
      v("separation", "Khoảng cách hai khe", "mm", 0.1, 1, 0.05, 0.3),
      v("screenDistance", "Khoảng cách đến màn", "m", 0.5, 3, 0.1, 1.5),
      v("position", "Vị trí đầu dò trên màn", "mm", -5, 5, 0.01, 0),
    ],
    steps: [
      "Ghi khoảng vân khi λ = 550 nm.",
      "Giữ λ, D rồi tăng a gấp đôi.",
      "Di chuyển đầu dò qua vân sáng và vân tối; đối chiếu đồ thị cường độ.",
    ],
    check: check(
      "Giữ λ và D, tăng a gấp đôi thì khoảng vân…",
      ["Giảm một nửa", "Tăng gấp đôi", "Không đổi"],
      0,
      "i = λD/a tỉ lệ nghịch với a.",
    ),
  },
  {
    id: "gas",
    title: "Trạng thái khí lý tưởng",
    category: "Nhiệt học",
    summary: "Nén khí hoặc đổi nhiệt độ để khảo sát quan hệ P–V–T.",
    question: "Đẳng nhiệt, giảm thể tích một nửa thì áp suất đổi ra sao?",
    formula: "PV = nRT; U = 3nRT/2",
    assumptions:
      "Khí lý tưởng đơn nguyên tử ở cân bằng, áp suất tuyệt đối. Nhiệt độ tính bằng K; thể tích nhập bằng lít được đổi sang m³. Các chấm chỉ minh họa khí.",
    source: source(2, "2-1-molecular-model-of-an-ideal-gas"),
    variables: [
      v("moles", "Lượng khí", "mol", 0.02, 0.3, 0.01, 0.1),
      v("temperature", "Nhiệt độ tuyệt đối", "K", 250, 650, 10, 300),
      v("volume", "Thể tích", "L", 1, 10, 0.25, 5),
    ],
    steps: [
      "Giữ n và T, giảm V từ 5 L xuống 2,5 L.",
      "Giữ V, tăng T và ghi áp suất.",
      "Đối chiếu đồ thị P–V với tích PV.",
    ],
    check: check(
      "Đẳng nhiệt với cùng lượng khí, V giảm một nửa thì P…",
      ["Giảm một nửa", "Tăng gấp đôi", "Không đổi"],
      1,
      "PV = nRT không đổi trong quá trình đẳng nhiệt.",
    ),
  },
  {
    id: "calorimetry",
    title: "Trao đổi và cân bằng nhiệt",
    category: "Nhiệt học",
    summary:
      "Hai bình nước trao đổi nhiệt; kiểm tra nhiệt lượng và nhiệt độ cân bằng.",
    question: "Nhiệt độ cuối có luôn là trung bình cộng hai nhiệt độ?",
    formula: "Tc = (m₁T₁+m₂T₂)/(m₁+m₂); Q = mcΔT",
    assumptions:
      "Hai bình chỉ trao đổi nhiệt qua cầu dẫn H, không mất ra môi trường; c nước = 4180 J/(kg·K), bỏ qua nhiệt dung vỏ bình. Dòng nhiệt H(T₁−T₂), không trộn hai bình.",
    source: source(2, "1-4-heat-transfer-specific-heat-and-calorimetry"),
    variables: [
      v("mass1", "Khối lượng nước 1", "kg", 0.1, 1, 0.05, 0.25),
      v("temp1", "Nhiệt độ đầu bình 1", "°C", 10, 90, 1, 80),
      v("mass2", "Khối lượng nước 2", "kg", 0.1, 1, 0.05, 0.25),
      v("temp2", "Nhiệt độ đầu bình 2", "°C", 0, 90, 1, 20),
      v("conductance", "Độ dẫn nhiệt của cầu H", "W/K", 10, 200, 10, 100),
    ],
    steps: [
      "Giữ hai khối lượng bằng nhau; theo dõi nhiệt độ cuối.",
      "Tăng khối lượng bình lạnh và dự đoán Tc.",
      "So sánh nhiệt lượng mỗi bình; đổi H xem Tc có đổi không.",
    ],
    check: check(
      "Với cùng chất, nhiệt độ cân bằng là trung bình cộng khi…",
      [
        "Hai khối lượng bằng nhau",
        "Hai nhiệt độ bằng nhau mới được",
        "H lớn hơn 100 W/K",
      ],
      0,
      "Tc là trung bình có trọng số khối lượng; khi m₁ = m₂ thì hai trọng số bằng nhau.",
    ),
  },
  {
    id: "hydrostatics",
    title: "Áp suất chất lỏng",
    category: "Chất lưu",
    summary: "Đổi độ sâu và khối lượng riêng để đo áp suất, lực lên đáy.",
    question: "Áp suất dư thay đổi thế nào theo độ sâu?",
    formula: "p dư = ρgh; p tuyệt đối = p₀ + ρgh; F dư = p dư·S",
    assumptions:
      "Chất lỏng đứng yên, không nén, g = 9,81 m/s², p₀ = 101325 Pa. Lực dư là phần tăng do cột chất lỏng; diện tích nhập cm² được đổi sang m².",
    source: source(1, "14-1-fluids-density-and-pressure"),
    variables: [
      v("depth", "Độ sâu đầu dò", "m", 0, 3, 0.05, 1),
      v(
        "density",
        "Khối lượng riêng chất lỏng",
        "kg/m³",
        600,
        14000,
        100,
        1000,
      ),
      v("area", "Diện tích đáy", "cm²", 1, 100, 1, 20),
    ],
    steps: [
      "Giữ ρ, tăng độ sâu từ 0 lên 2 m.",
      "Đổi S; so sánh áp suất và lực dư lên đáy.",
      "Phân biệt áp suất dư và áp suất tuyệt đối.",
    ],
    check: check(
      "Giữ độ sâu, tăng diện tích đáy gấp đôi làm áp suất dư…",
      ["Tăng gấp đôi", "Giảm một nửa", "Không đổi"],
      2,
      "p dư = ρgh không chứa diện tích; lực dư F = pS mới tăng gấp đôi.",
    ),
  },
  {
    id: "reflection",
    title: "Phản xạ & ảnh qua gương phẳng",
    category: "Quang học",
    summary: "Đo góc phản xạ và so sánh khoảng cách vật, ảnh tới gương.",
    question: "Góc phản xạ được đo so với mặt gương hay pháp tuyến?",
    formula: "i = r; dảnh = dvật",
    assumptions:
      "Gương phẳng lý tưởng, bề mặt nhẵn. Góc đo với pháp tuyến; đường đứt sau gương là phần kéo dài của tia, ảnh là ảnh ảo.",
    source: source(3, "1-2-the-law-of-reflection"),
    variables: [
      v("angle", "Góc tới", "°", 5, 75, 1, 35),
      v("distance", "Khoảng cách vật đến gương", "cm", 10, 60, 1, 30),
    ],
    steps: [
      "Tăng i từ 10° lên 60° và đo r.",
      "Đổi khoảng cách vật, so sánh khoảng cách ảnh.",
      "Phân biệt tia thật với đường kéo dài sau gương.",
    ],
    check: check(
      "Góc tới và góc phản xạ đo với…",
      ["Mặt gương", "Pháp tuyến", "Phương ngang bất kỳ"],
      1,
      "Hai góc đều đo từ pháp tuyến tại điểm tới.",
    ),
  },
];

export const physics2DLesson = (id: string | null | undefined) =>
  PHYSICS_2D_LESSONS.find((l) => l.id === id);
export const physics2DDefaults = (id: Physics2DId): Record<string, number> =>
  Object.fromEntries(
    physics2DLesson(id)!.variables.map((v) => [v.key, v.value]),
  );
export const PHYSICS_2D_DYNAMIC = new Set<Physics2DId>([
  "spring",
  "projectile",
  "incline",
  "collision",
  "waves",
  "freefall",
  "newton",
  "rc",
  "calorimetry",
]);

export function normalizePhysics2DParameters(
  id: Physics2DId,
  values: Record<string, number>,
): Record<string, number> {
  return Object.fromEntries(
    physics2DLesson(id)!.variables.map((variable) => {
      const raw = Number.isFinite(values[variable.key])
        ? values[variable.key]
        : variable.value;
      const bounded = Math.min(variable.max, Math.max(variable.min, raw));
      const snapped =
        variable.min +
        Math.round((bounded - variable.min) / variable.step) * variable.step;
      return [
        variable.key,
        Number(
          Math.min(variable.max, Math.max(variable.min, snapped)).toFixed(8),
        ),
      ];
    }),
  );
}

const normalizeSearch = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/gi, "d")
    .toLowerCase()
    .trim()
    .replace(/[₀-₉]/g, (digit) => String("₀₁₂₃₄₅₆₇₈₉".indexOf(digit)))
    .replace(/ρ/g, "rho")
    .replace(/λ/g, "lambda")
    .replace(/τ/g, "tau");
export function searchPhysics2DLessons(
  query: string,
  category = "Tất cả",
): Physics2DLesson[] {
  const q = normalizeSearch(query),
    compact = q.replace(/\s/g, ""),
    terms = q.split(/\s+/).filter(Boolean);
  return PHYSICS_2D_LESSONS.map((lesson, index) => {
    if (category !== "Tất cả" && category !== lesson.category)
      return { lesson, index, score: 0 };
    if (!q) return { lesson, index, score: 1 };
    const title = normalizeSearch(lesson.title),
      haystack = normalizeSearch(
        `${lesson.title} ${lesson.summary} ${lesson.question} ${lesson.id} ${lesson.category} ${lesson.formula}`,
      );
    const matched =
      terms.every((term) => haystack.includes(term)) ||
      haystack.replace(/\s/g, "").includes(compact);
    return {
      lesson,
      index,
      score: !matched
        ? 0
        : normalizeSearch(lesson.id) === compact
          ? 1000
          : title === q
            ? 900
            : title.includes(q)
              ? 700
              : 100,
    };
  })
    .filter((row) => row.score > 0)
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .map((row) => row.lesson);
}
