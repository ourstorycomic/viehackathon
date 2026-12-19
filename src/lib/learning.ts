import { getReaction } from "./reactions";

export type Locale = "en" | "vi";
export type Text = { en: string; vi: string };
export const text = (en: string, vi: string): Text => ({ en, vi });
export type Topic = "precipitation" | "reactivity" | "gases";
export interface Mission {
  id: string;
  title: Text;
  subtitle: Text;
  topic: Topic;
  number: string;
  minutes: number;
  reagents: [string, string];
  formulas: [string, string];
  color: string;
  kind: "solid" | "gas" | "none" | "deposit";
  question: Text;
  options: Text[];
  answer: number;
  misconception: Text;
  observation: Text;
  explanation: Text;
  hint: Text;
  reflect: Text;
  transfer: {
    question: Text;
    options: Text[];
    answer: number;
    explanation: Text;
  };
}

export const missions: Mission[] = [
  {
    id: "blue-mystery",
    number: "01",
    title: text("A blue precipitate", "Kết tủa màu xanh"),
    subtitle: text(
      "Copper(II) sulfate and sodium hydroxide.",
      "Đồng(II) sunfat và natri hiđroxit.",
    ),
    topic: "precipitation",
    minutes: 6,
    reagents: ["cuso4", "naoh"],
    formulas: ["CuSO₄", "NaOH"],
    color: "#79b5cf",
    kind: "solid",
    question: text(
      "You mix copper(II) sulfate solution with sodium hydroxide solution at room temperature. What do you predict?",
      "Trộn dung dịch đồng(II) sunfat với dung dịch natri hiđroxit ở nhiệt độ phòng. Bạn dự đoán điều gì?",
    ),
    options: [
      text("A blue solid appears", "Xuất hiện chất rắn màu xanh"),
      text(
        "Both solutions stay clear, with no solid",
        "Không có chất rắn, dung dịch vẫn trong",
      ),
      text("A gas bubbles out", "Có khí thoát ra"),
      text("The mixture bursts into flame", "Hỗn hợp bốc cháy"),
    ],
    answer: 0,
    misconception: text(
      "Two dissolved substances always stay dissolved when mixed.",
      "Hai chất đã tan thì khi trộn luôn tiếp tục tan.",
    ),
    observation: text(
      "A blue copper(II) hydroxide precipitate forms. No gas is produced in this modeled reaction.",
      "Xuất hiện kết tủa đồng(II) hiđroxit màu xanh. Phản ứng mô phỏng này không sinh khí.",
    ),
    explanation: text(
      "Copper(II) ions and hydroxide ions combine to form copper(II) hydroxide, which is poorly soluble in water. The blue solid is a new substance; sodium and sulfate ions remain in solution.",
      "Ion đồng(II) kết hợp với ion hiđroxit tạo đồng(II) hiđroxit ít tan trong nước. Chất rắn xanh là chất mới; ion natri và sunfat vẫn ở trong dung dịch.",
    ),
    hint: text(
      "Focus on the new solid. Which ions could have combined to form a substance that does not stay dissolved?",
      "Chú ý chất rắn mới. Những ion nào có thể kết hợp thành một chất không còn tan trong nước?",
    ),
    reflect: text(
      "Where did the blue solid come from, if both starting substances were dissolved?",
      "Chất rắn xanh từ đâu ra khi ban đầu cả hai chất đều ở dạng dung dịch?",
    ),
    transfer: {
      question: text(
        "Now you mix silver nitrate and sodium chloride solutions. A white solid forms. What does this tell you?",
        "Trộn dung dịch bạc nitrat và natri clorua, thấy chất rắn trắng. Bạn kết luận gì?",
      ),
      options: [
        text(
          "Every reaction between solutions produces a gas",
          "Mọi phản ứng giữa dung dịch đều sinh khí",
        ),
        text(
          "Some ions combined into an insoluble product",
          "Một số ion kết hợp thành sản phẩm không tan",
        ),
        text("The water changed into a solid", "Nước đã biến thành chất rắn"),
        text(
          "A white solid means no reaction occurred",
          "Chất rắn trắng nghĩa là không có phản ứng",
        ),
      ],
      answer: 1,
      explanation: text(
        "Silver ions and chloride ions form insoluble silver chloride. A precipitate can form even when both reactants were dissolved.",
        "Ion bạc kết hợp ion clorua tạo bạc clorua không tan. Kết tủa có thể hình thành dù cả hai chất đầu đều đã tan.",
      ),
    },
  },
  {
    id: "invisible-gas",
    number: "02",
    title: text("Zinc and dilute acid", "Kẽm và axit loãng"),
    subtitle: text(
      "Zinc with dilute hydrochloric acid.",
      "Kẽm trong dung dịch axit clohiđric loãng.",
    ),
    topic: "gases",
    minutes: 5,
    reagents: ["zn", "hcl"],
    formulas: ["Zn", "HCl"],
    color: "#a5baa8",
    kind: "gas",
    question: text(
      "Zinc meets dilute hydrochloric acid. What would you expect to observe?",
      "Cho kẽm tiếp xúc axit clohiđric loãng. Bạn dự đoán hiện tượng gì?",
    ),
    options: [
      text("A blue precipitate", "Kết tủa màu xanh"),
      text(
        "No change under any conditions",
        "Không thay đổi trong mọi điều kiện",
      ),
      text("Bubbles form as zinc is consumed", "Có bọt khí và kẽm tan dần"),
      text("The zinc grows larger", "Miếng kẽm lớn dần"),
    ],
    answer: 2,
    misconception: text(
      "If a metal disappears, matter has been destroyed.",
      "Kim loại tan đi có nghĩa là vật chất bị mất đi.",
    ),
    observation: text(
      "Hydrogen gas is produced as zinc is consumed. Zinc chloride remains in solution.",
      "Khí hiđro sinh ra khi kẽm tan dần. Kẽm clorua ở trong dung dịch.",
    ),
    explanation: text(
      "Zinc reacts with hydrogen ions in dilute acid. Zinc becomes dissolved zinc ions, while hydrogen ions gain electrons to form hydrogen gas. The atoms are rearranged, not destroyed.",
      "Kẽm phản ứng với ion hiđro trong axit loãng. Kẽm trở thành ion kẽm hòa tan; ion hiđro nhận electron tạo khí hiđro. Các nguyên tử chuyển sang dạng mới, không biến mất.",
    ),
    hint: text(
      "Track the atoms rather than the shape of the metal. Where might the zinc atoms be after the bubbles appear?",
      "Hãy theo dõi nguyên tử thay vì hình dạng miếng kim loại. Sau khi có bọt khí, nguyên tử kẽm có thể ở đâu?",
    ),
    reflect: text(
      "The zinc gets smaller. Explain why this does not mean its atoms have disappeared.",
      "Kẽm nhỏ dần. Vì sao điều đó không có nghĩa các nguyên tử kẽm biến mất?",
    ),
    transfer: {
      question: text(
        "Magnesium also reacts with dilute HCl and produces hydrogen. Where does the hydrogen gas come from?",
        "Magie cũng phản ứng với HCl loãng tạo hiđro. Khí hiđro đến từ đâu?",
      ),
      options: [
        text("Hydrogen ions in the acid", "Ion hiđro trong axit"),
        text(
          "Magnesium atoms turn into hydrogen atoms",
          "Nguyên tử magie biến thành hiđro",
        ),
        text("Air trapped inside the metal", "Không khí bị giữ trong kim loại"),
        text("Atoms are created from heat", "Nhiệt tạo ra nguyên tử mới"),
      ],
      answer: 0,
      explanation: text(
        "Hydrogen ions from the acid gain electrons to form hydrogen molecules. Magnesium supplies electrons; it does not turn into a different element.",
        "Ion hiđro của axit nhận electron tạo phân tử hiđro. Magie cho electron, không biến thành nguyên tố khác.",
      ),
    },
  },
  {
    id: "copper-exception",
    number: "03",
    title: text("Copper and dilute acid", "Đồng và axit loãng"),
    subtitle: text(
      "Compare copper and zinc under the same conditions.",
      "So sánh đồng và kẽm trong cùng điều kiện.",
    ),
    topic: "reactivity",
    minutes: 6,
    reagents: ["cu", "hcl"],
    formulas: ["Cu", "HCl"],
    color: "#c69275",
    kind: "none",
    question: text(
      "Zinc reacts with dilute HCl. You replace zinc with copper under the same conditions. What happens?",
      "Kẽm phản ứng với HCl loãng. Thay kẽm bằng đồng trong cùng điều kiện. Điều gì xảy ra?",
    ),
    options: [
      text("Hydrogen forms faster", "Hiđro thoát ra nhanh hơn"),
      text("Copper turns into zinc", "Đồng biến thành kẽm"),
      text("A blue hydroxide solid forms", "Xuất hiện chất rắn hiđroxit xanh"),
      text(
        "No visible reaction is recorded",
        "Không có phản ứng nhìn thấy được ghi nhận",
      ),
    ],
    answer: 3,
    misconception: text(
      "Every metal reacts with every acid to produce hydrogen.",
      "Mọi kim loại đều phản ứng với mọi axit tạo hiđro.",
    ),
    observation: text(
      "No visible reaction is recorded for copper with dilute hydrochloric acid at room temperature.",
      "Không ghi nhận phản ứng nhìn thấy giữa đồng và HCl loãng ở nhiệt độ phòng.",
    ),
    explanation: text(
      "Copper is below hydrogen in the reactivity series and does not displace hydrogen from dilute non-oxidizing acids such as HCl. Zinc is above hydrogen. The identity of the metal and the acid matters.",
      "Đồng đứng sau hiđro trong dãy hoạt động và không đẩy được hiđro khỏi axit không có tính oxi hóa mạnh như HCl loãng. Kẽm đứng trước hiđro. Cần xét cả kim loại lẫn loại axit.",
    ),
    hint: text(
      "Would the rule ‘all metals behave like zinc’ predict too much? Compare the metals to hydrogen in the reactivity series.",
      "Quy tắc ‘mọi kim loại đều như kẽm’ có quá rộng không? Hãy so sánh vị trí kim loại với hiđro trong dãy hoạt động.",
    ),
    reflect: text(
      "Why is the absence of bubbles useful evidence rather than a failed experiment?",
      "Vì sao không thấy bọt khí vẫn là bằng chứng hữu ích, thay vì một thí nghiệm thất bại?",
    ),
    transfer: {
      question: text(
        "A classmate says copper cannot react with any acid because it did not react with HCl. Is that conclusion justified?",
        "Bạn học kết luận đồng không phản ứng với bất kỳ axit nào vì không phản ứng với HCl. Kết luận đó hợp lý không?",
      ),
      options: [
        text("Yes, all acids behave identically", "Có, mọi axit đều như nhau"),
        text(
          "No; oxidizing acids can react differently",
          "Không; axit có tính oxi hóa có thể phản ứng khác",
        ),
        text("Yes, copper is not a metal", "Có, đồng không phải kim loại"),
        text(
          "No; adding more HCl always makes hydrogen",
          "Không; thêm nhiều HCl luôn tạo hiđro",
        ),
      ],
      answer: 1,
      explanation: text(
        "One observation supports a conclusion only for the tested conditions. Copper can react with oxidizing acids, so the HCl result cannot be generalized to every acid.",
        "Kết quả chỉ hỗ trợ kết luận trong điều kiện đã xét. Đồng có thể phản ứng với axit có tính oxi hóa, nên không thể suy rộng kết quả HCl cho mọi axit.",
      ),
    },
  },
  {
    id: "chalk-detective",
    number: "04",
    title: text("Carbonates and acid", "Cacbonat và axit"),
    subtitle: text(
      "Carbon dioxide from calcium carbonate.",
      "Cacbon đioxit sinh ra từ canxi cacbonat.",
    ),
    topic: "gases",
    minutes: 5,
    reagents: ["caco3", "hcl"],
    formulas: ["CaCO₃", "HCl"],
    color: "#cabf99",
    kind: "gas",
    question: text(
      "Calcium carbonate meets dilute hydrochloric acid. Which gas do you predict?",
      "Canxi cacbonat gặp axit clohiđric loãng. Bạn dự đoán khí nào sinh ra?",
    ),
    options: [
      text("Oxygen", "Oxi"),
      text("Hydrogen, just like a metal", "Hiđro, giống phản ứng của kim loại"),
      text("Carbon dioxide", "Cacbon đioxit"),
      text("No gas", "Không có khí"),
    ],
    answer: 2,
    misconception: text(
      "Bubbles with an acid always mean hydrogen.",
      "Cứ có bọt khí với axit là hiđro.",
    ),
    observation: text(
      "Carbon dioxide gas is produced as calcium carbonate is consumed. Water and dissolved calcium chloride also form.",
      "Khí cacbon đioxit sinh ra khi canxi cacbonat tan dần. Đồng thời tạo nước và canxi clorua hòa tan.",
    ),
    explanation: text(
      "Acids react with carbonates to release carbon dioxide. The carbonate group supplies carbon and oxygen; hydrogen from the acid contributes to water. Bubbles alone do not identify a gas.",
      "Axit phản ứng với muối cacbonat giải phóng cacbon đioxit. Nhóm cacbonat cung cấp cacbon và oxi; hiđro của axit tham gia tạo nước. Chỉ nhìn bọt khí không xác định được loại khí.",
    ),
    hint: text(
      "Compare the atoms available in zinc with those in calcium carbonate. Does the carbonate group suggest a different gas?",
      "So sánh thành phần nguyên tử của kẽm và canxi cacbonat. Nhóm cacbonat gợi ý khí nào khác?",
    ),
    reflect: text(
      "Why can’t you identify a gas just by seeing bubbles? Use the reactants as evidence.",
      "Vì sao chỉ thấy bọt khí chưa thể xác định loại khí? Hãy dùng chất đầu làm bằng chứng.",
    ),
    transfer: {
      question: text(
        "A carbonate-based antacid meets stomach acid. What is the best explanation for the gas?",
        "Thuốc kháng axit chứa cacbonat gặp axit dạ dày. Giải thích nào phù hợp nhất về khí sinh ra?",
      ),
      options: [
        text(
          "Acid and carbonate can release carbon dioxide",
          "Axit và cacbonat có thể giải phóng cacbon đioxit",
        ),
        text("All bubbles are hydrogen", "Mọi bọt khí đều là hiđro"),
        text("Calcium atoms become oxygen", "Nguyên tử canxi biến thành oxi"),
        text(
          "Acids create atoms from nothing",
          "Axit tạo nguyên tử từ hư không",
        ),
      ],
      answer: 0,
      explanation: text(
        "The acid–carbonate pattern transfers to this new context. This is a chemistry model, not medical or dosing advice.",
        "Quy luật axit–cacbonat áp dụng được cho bối cảnh mới. Đây là mô hình hóa học, không phải hướng dẫn y tế hay liều dùng.",
      ),
    },
  },
  {
    id: "silver-lining",
    number: "05",
    title: text("Silver chloride", "Bạc clorua"),
    subtitle: text(
      "Silver nitrate and sodium chloride solutions.",
      "Dung dịch bạc nitrat và natri clorua.",
    ),
    topic: "precipitation",
    minutes: 5,
    reagents: ["agno3", "nacl"],
    formulas: ["AgNO₃", "NaCl"],
    color: "#b3b7c9",
    kind: "solid",
    question: text(
      "Silver nitrate solution meets sodium chloride solution. What do you predict?",
      "Dung dịch bạc nitrat gặp dung dịch natri clorua. Bạn dự đoán điều gì?",
    ),
    options: [
      text("A white precipitate forms", "Xuất hiện kết tủa trắng"),
      text("Metallic sodium forms", "Sinh ra kim loại natri"),
      text("Hydrogen bubbles form", "Có bọt khí hiđro"),
      text("All ions disappear", "Mọi ion biến mất"),
    ],
    answer: 0,
    misconception: text(
      "Every ion in a mixture must be part of the new solid.",
      "Mọi ion trong hỗn hợp đều phải tham gia vào chất rắn mới.",
    ),
    observation: text(
      "A white silver chloride precipitate forms. Sodium and nitrate ions remain dissolved.",
      "Xuất hiện kết tủa bạc clorua trắng. Ion natri và nitrat vẫn hòa tan.",
    ),
    explanation: text(
      "Silver ions combine with chloride ions to form poorly soluble silver chloride. Sodium and nitrate are spectator ions: they remain in solution rather than becoming the precipitate.",
      "Ion bạc kết hợp ion clorua tạo bạc clorua ít tan. Ion natri và nitrat là ion không tham gia tạo kết tủa và vẫn ở trong dung dịch.",
    ),
    hint: text(
      "The name ‘silver chloride’ identifies two participating ions. Which ions are left over in solution?",
      "Tên ‘bạc clorua’ chỉ ra hai ion tham gia. Những ion nào còn lại trong dung dịch?",
    ),
    reflect: text(
      "Which ions make the solid, and what happens to the other ions?",
      "Những ion nào tạo chất rắn, và các ion còn lại đi đâu?",
    ),
    transfer: {
      question: text(
        "In the blue CuSO₄ + NaOH experiment, which ions stay in solution as spectators?",
        "Trong thí nghiệm CuSO₄ + NaOH tạo kết tủa xanh, ion nào vẫn ở trong dung dịch?",
      ),
      options: [
        text("Copper and hydroxide ions", "Ion đồng và hiđroxit"),
        text("Only copper ions", "Chỉ ion đồng"),
        text("All ions enter the precipitate", "Mọi ion đều đi vào kết tủa"),
        text("Sodium and sulfate ions", "Ion natri và sunfat"),
      ],
      answer: 3,
      explanation: text(
        "Copper and hydroxide form the precipitate. Sodium and sulfate remain in solution, just as sodium and nitrate did in the silver chloride experiment.",
        "Đồng và hiđroxit tạo kết tủa. Natri và sunfat vẫn hòa tan, tương tự natri và nitrat trong thí nghiệm bạc clorua.",
      ),
    },
  },
  {
    id: "metal-swap",
    number: "06",
    title: text("Iron and copper sulfate", "Sắt và đồng sunfat"),
    subtitle: text(
      "A metal displacement reaction.",
      "Phản ứng thế giữa kim loại và muối.",
    ),
    topic: "reactivity",
    minutes: 6,
    reagents: ["fe", "cuso4"],
    formulas: ["Fe", "CuSO₄"],
    color: "#b88565",
    kind: "deposit",
    question: text(
      "You place iron in copper(II) sulfate solution. What do you predict?",
      "Cho sắt vào dung dịch đồng(II) sunfat. Bạn dự đoán điều gì?",
    ),
    options: [
      text("Hydrogen gas is the only product", "Chỉ tạo khí hiđro"),
      text(
        "Copper deposits as iron enters solution",
        "Đồng bám ra khi sắt đi vào dung dịch",
      ),
      text(
        "Iron atoms become copper atoms",
        "Nguyên tử sắt biến thành nguyên tử đồng",
      ),
      text("No change is possible", "Không thể có thay đổi"),
    ],
    answer: 1,
    misconception: text(
      "Displacement means one element turns into another.",
      "Phản ứng thế nghĩa là nguyên tố này biến thành nguyên tố khác.",
    ),
    observation: text(
      "Copper is deposited as iron is consumed. The blue solution changes as copper(II) ions are replaced by iron(II) ions.",
      "Đồng bám ra khi sắt bị tiêu thụ. Màu xanh dung dịch thay đổi khi ion đồng(II) được thay bằng ion sắt(II).",
    ),
    explanation: text(
      "Iron is more reactive than copper. Iron atoms lose electrons and enter solution as iron(II) ions; copper(II) ions gain electrons and become copper metal. No element changes its atomic identity.",
      "Sắt hoạt động mạnh hơn đồng. Nguyên tử sắt nhường electron và đi vào dung dịch dạng ion sắt(II); ion đồng(II) nhận electron thành kim loại đồng. Không có nguyên tố nào biến thành nguyên tố khác.",
    ),
    hint: text(
      "Track iron atoms and copper atoms separately. Which starts as a metal, and which starts as dissolved ions?",
      "Theo dõi riêng nguyên tử sắt và đồng. Chất nào ban đầu là kim loại, chất nào là ion hòa tan?",
    ),
    reflect: text(
      "Explain the copper coating without saying that iron turns into copper.",
      "Giải thích lớp đồng bám mà không nói rằng sắt biến thành đồng.",
    ),
    transfer: {
      question: text(
        "Would copper metal displace iron from iron(II) sulfate under comparable conditions?",
        "Trong điều kiện tương tự, đồng kim loại có đẩy sắt khỏi dung dịch sắt(II) sunfat không?",
      ),
      options: [
        text(
          "Yes, displacement always works in both directions",
          "Có, phản ứng thế luôn xảy ra hai chiều",
        ),
        text("Yes, because copper is heavier", "Có, vì đồng nặng hơn"),
        text(
          "No, copper is less reactive than iron",
          "Không, đồng hoạt động yếu hơn sắt",
        ),
        text("Only if the solution is blue", "Chỉ khi dung dịch có màu xanh"),
      ],
      answer: 2,
      explanation: text(
        "The direction depends on relative reactivity. A less reactive metal does not displace a more reactive metal from its salt solution under these conditions.",
        "Chiều phản ứng phụ thuộc độ hoạt động tương đối. Trong điều kiện này, kim loại yếu hơn không đẩy được kim loại mạnh hơn khỏi dung dịch muối.",
      ),
    },
  },
];

export const topicLabels: Record<Topic, Text> = {
  precipitation: text("Precipitation", "Kết tủa"),
  reactivity: text("Reactivity", "Độ hoạt động"),
  gases: text("Gas evolution", "Sự sinh khí"),
};
export function getMission(id: string) {
  return missions.find((mission) => mission.id === id);
}
export function missionReaction(mission: Mission) {
  return getReaction(...mission.reagents, "room");
}
export interface AttemptInput {
  id: string;
  missionId: string;
  prediction: number;
  confidence: number;
  transfer: number;
  transferConfidence: number;
  explanation: string;
  locale: Locale;
}
export interface Attempt extends AttemptInput {
  createdAt: string;
  predictionCorrect: boolean;
  transferCorrect: boolean;
  calibration: number;
  insight: "reconsider" | "growing" | "apply" | "revisit";
}

export function isAttemptInput(value: unknown): value is AttemptInput {
  if (!value || typeof value !== "object") return false;
  const data = value as Record<string, unknown>;
  return (
    typeof data.id === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      data.id,
    ) &&
    typeof data.missionId === "string" &&
    !!getMission(data.missionId) &&
    [data.prediction, data.transfer].every(
      (n) => Number.isInteger(n) && (n as number) >= 0 && (n as number) <= 3,
    ) &&
    [data.confidence, data.transferConfidence].every(
      (n) => Number.isInteger(n) && (n as number) >= 25 && (n as number) <= 100,
    ) &&
    typeof data.explanation === "string" &&
    data.explanation.trim().length >= 12 &&
    data.explanation.length <= 2000 &&
    (data.locale === "en" || data.locale === "vi")
  );
}

/** Objective checks are deterministic; the model never assigns these results. */
export function assessAttempt(input: AttemptInput, now = new Date()): Attempt {
  const mission = getMission(input.missionId);
  if (!mission || !isAttemptInput(input))
    throw new Error("Invalid learning evidence");
  const predictionCorrect = input.prediction === mission.answer;
  const transferCorrect = input.transfer === mission.transfer.answer;
  const calibration = Math.round(
    100 -
      (Math.abs(input.confidence - (predictionCorrect ? 100 : 0)) +
        Math.abs(input.transferConfidence - (transferCorrect ? 100 : 0))) /
        2,
  );
  return {
    ...input,
    explanation: input.explanation.trim(),
    createdAt: now.toISOString(),
    predictionCorrect,
    transferCorrect,
    calibration,
    insight: transferCorrect
      ? predictionCorrect
        ? "apply"
        : "growing"
      : input.confidence >= 75 && !predictionCorrect
        ? "reconsider"
        : "revisit",
  };
}

/** Latest evidence drives the next step; a retake cannot inflate completed missions. */
export function learningSummary(attempts: Attempt[]) {
  const sorted = [...attempts].sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt),
  );
  const latest = new Map<string, Attempt>();
  sorted.forEach((a) => {
    if (!latest.has(a.missionId)) latest.set(a.missionId, a);
  });
  const evidence = [...latest.values()];
  const needsPractice = evidence.find((a) => !a.transferCorrect);
  const focus = needsPractice && getMission(needsPractice.missionId);
  const next =
    (focus &&
      missions.find((m) => m.topic === focus.topic && !latest.has(m.id))) ||
    missions.find((m) => !latest.has(m.id)) ||
    focus ||
    missions[0];
  return {
    completed: latest.size,
    applied: evidence.filter((a) => a.transferCorrect).length,
    calibration: evidence.length
      ? Math.round(
          evidence.reduce((sum, a) => sum + a.calibration, 0) / evidence.length,
        )
      : null,
    next,
    latest,
    focus,
  };
}
