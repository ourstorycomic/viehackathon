import videos from "@/data/experiment-videos.json";
import type { ReactionResult, RealVideoDemo } from "./reactions";

export interface ExperimentVideo {
  id: string; title: string; url: string; sourcePage: string;
  author: string; license: string; licenseUrl?: string; description: string;
  bytes: number; sha1: string; modified: boolean;
  displayTitle?: string; topic?: string;
}
export const experimentVideos: ExperimentVideo[] = videos;
const vietnameseTitles: Record<string, string> = {
  "12. Реакција на диспропорционирање": "Sự phân hủy amoni đicromat",
  "Alcohol gun": "Thí nghiệm sự cháy của ancol",
  Alkorrosion: "Ăn mòn nhôm có xúc tác thủy ngân",
  "Chemical reaction between iodophor and apple (Remove audio)":
    "Dung dịch iot và mẫu táo",
  "Chip Pan Fire": "Sự cháy của dầu ăn",
  "Coffee whitening flames": "Sự cháy của bột phân tán",
  "Copper catalyst in propanone": "Đồng làm xúc tác với propanon",
  "Dichromate-oxide-chromate": "Đicromat, crom oxit và cromat",
  "Dissolution reaction of dimethyl carbonate and foam board":
    "Đimetyl cacbonat hòa tan xốp",
  "Dukaz-uhliku-a-vodiku": "Nhận biết cacbon và hiđro trong hiđrocacbon",
  "Fire Writing": "Chữ viết bằng phản ứng cháy",
  "Flammable Ice": "Minh họa băng cháy",
  "Giant Mirror": "Thí nghiệm tráng gương",
  "Glowing Fireflies": "Minh họa phát quang hóa học",
  "Ignition of Ammonium Coumpounds with Water":
    "Hỗn hợp muối amoni và kẽm được kích hoạt bằng nước",
  "Magic Writing": "Chữ viết và biến đổi hóa học",
  "Oxodiperoxochromium-complex": "Tạo phức oxođiperoxo của crom",
  "Potassium chlorate and gummi bear experiment":
    "Kali clorat và mẫu kẹo đường",
  "Potassium perchlorate and sugar": "Hỗn hợp chất oxi hóa và đường",
  "Potassium perchlorate and sugar with copper salt":
    "Hỗn hợp cháy có muối đồng",
  "Příprava zelené skalice": "Sắt và axit sunfuric, điều chế sắt(II) sunfat",
  "Reacción-del-bicarbonato-con-vinagre":
    "Giấm và muối hiđrocacbonat · hoạt hình minh họa",
  "Reakce oxidu vanadičného s hydroxidem draselným":
    "Vanadi oxit và kali hiđroxit",
  "Red, White, Blue": "Thí nghiệm đổi màu đỏ, trắng và xanh",
  "Red, White, Blue (Set up)": "Chuẩn bị thí nghiệm đổi màu đỏ, trắng và xanh",
  "Screaming Jelly Baby": "Chất oxi hóa và kẹo đường",
  "Srážecí reakce chloridu železnatého s hydroxidem draselným za vzniku hydroxidu železitého":
    "Muối sắt và kali hiđroxit tạo kết tủa",
  "Srážecí reakce síranu železnatého s peroxidem":
    "Oxi hóa muối sắt(II) bằng peroxit",
  "The hydrogen peroxide genie": "Phân hủy hiđro peroxit",
  "Transmutation from the Alchemy set": "Thí nghiệm biến đổi màu kim loại",
  "Vliv.koncentrace.na.rychlost.chemicke.reakce":
    "Ảnh hưởng nồng độ đến tốc độ phản ứng",
  Vločkování: "Kết tủa sắt(III) hiđroxit",
  "Wine to Water": "Thí nghiệm đổi màu dung dịch",
  'Zinc-plating and the formation of brass - turning Copper into "Silver" and "Gold"':
    "Mạ kẽm lên đồng và tạo đồng thau",
  "Reaction of copper sulfate with iron": "Sắt và dung dịch đồng(II) sunfat",
  "Golden rain demonstration": "Kết tủa và tinh thể mưa vàng",
  "Calcium carbide and water": "Canxi cacbua và nước",
  "About 1 gram of metallic calcium reacts with warm water":
    "Canxi phản ứng với nước ấm",
  "Catalytic decomposition of hydrogen peroxide":
    "Phân hủy hiđro peroxit có xúc tác",
  "Reaction between potassium permanganate and glycerol":
    "Thuốc tím và glixerol",
  "Dehydration of Copper Sulfate pentahydrate":
    "Sự mất nước của tinh thể đồng sunfat",
  "Dehydration of Sugar": "Axit đặc và sự mất nước của đường",
  "Thermit Reaction": "Phản ứng nhiệt nhôm",
  "Copper oxide aluminothermic reaction": "Nhiệt nhôm với đồng oxit",
  "Precipitation of Ag2CrO4 and AgCl":
    "So sánh kết tủa bạc cromat và bạc clorua",
  "Solubility of AgCl in ammonia solution":
    "Bạc clorua trong dung dịch amoniac",
  "Solubility of silver halides": "Độ tan của các bạc halogenua",
  "Argentometric titration": "Chuẩn độ kết tủa với bạc",
  "Blue bottle (chemical reaction)": "Thí nghiệm chai xanh",
  "Blue-bottle reaction (Oscillating reaction)": "Chai xanh và sự đổi màu",
  "Iodine clock reaction": "Phản ứng đồng hồ iot",
  "Concentration Effect on Chemical Equilibrium (chromate and dichromate)":
    "Cân bằng cromat–đicromat theo nồng độ",
  "Temperature Effect on Chemical Equilibrium (NO and NO2)":
    "Ảnh hưởng nhiệt độ đến cân bằng khí nitơ oxit",
  "Pressure Effect on Chemical Equilibrium (NO and NO2)":
    "Ảnh hưởng áp suất đến cân bằng khí nitơ oxit",
  "Crushing can": "Áp suất và hiện tượng lon bị bẹp",
  "Egg In A Flask": "Khảo sát áp suất với trứng và bình",
  "Carbonation vs. Temperature": "Độ hòa tan khí và nhiệt độ",
  "Reaction between Sodium and Chlorine": "Natri phản ứng với clo",
  "Green Flame of Trimethyl Borate": "Ngọn lửa xanh của hợp chất bo",
};
export function experimentVideoTitle(video: ExperimentVideo) {
  return video.displayTitle || vietnameseTitles[video.title] || video.title;
}
const pairVideos: { pairs: string[][]; title: string; note: string }[] = [
  {
    pairs: [["fe", "h2so4"]],
    title: "Příprava zelené skalice",
    note: "Video điều chế muối sắt(II) sunfat bằng thép và axit sunfuric; mẫu thép có tạp chất nên màu quan sát có thể khác sắt tinh khiết.",
  },
  {
    pairs: [["fecl3", "koh"]],
    title: "Vločkování",
    note: "Dung dịch sắt(III) clorua và kali hiđroxit tạo kết tủa sắt(III) hiđroxit.",
  },
  {
    pairs: [["fe", "cuso4"]],
    title: "Reaction of copper sulfate with iron",
    note: "Sắt đẩy đồng khỏi dung dịch muối đồng; quan sát đồng bám và thay đổi màu dung dịch.",
  },
  {
    pairs: [
      ["ca", "water"],
      ["ca", "h2o"],
    ],
    title: "About 1 gram of metallic calcium reacts with warm water",
    note: "Video dùng nước ấm; tốc độ phụ thuộc nhiệt độ và bề mặt kim loại.",
  },
  {
    pairs: [
      ["cac2", "water"],
      ["cac2", "h2o"],
    ],
    title: "Calcium carbide and water",
    note: "Quan sát khí và hỗn hợp canxi hiđroxit; không đồng nhất sinh khí với cháy.",
  },
  {
    pairs: [["kmno4", "glycerol"]],
    title: "Reaction between potassium permanganate and glycerol",
    note: "Phản ứng có giai đoạn cảm ứng trước khi bốc cháy.",
  },
  {
    pairs: [
      ["pb_no32", "ki"],
      ["pbno32", "ki"],
    ],
    title: "Golden rain demonstration",
    note: "Mưa vàng còn có bước hòa tan nóng và làm nguội; không chỉ là trộn hai dung dịch.",
  },
  {
    pairs: [
      ["agno3", "nacl"],
      ["agno3", "kcl"],
      ["agno3", "k2cro4"],
    ],
    title: "Precipitation of Ag2CrO4 and AgCl",
    note: "Video so sánh hai kết tủa bạc khác nhau; màu phụ thuộc anion.",
  },
  {
    pairs: [["agcl", "nh3"]],
    title: "Solubility of AgCl in ammonia solution",
    note: "AgCl tan nhờ tạo phức trong dung dịch amoniac phù hợp.",
  },
  {
    pairs: [["h2o2", "mno2"]],
    title: "Catalytic decomposition of hydrogen peroxide",
    note: "Minh họa sự phân hủy có xúc tác; tốc độ phụ thuộc nồng độ và chất xúc tác.",
  },
  {
    pairs: [
      ["sucrose", "h2so4"],
      ["sugar", "h2so4"],
    ],
    title: "Dehydration of Sugar",
    note: "Cần axit sunfuric đặc; không áp dụng hiện tượng này cho dung dịch loãng.",
  },
  {
    pairs: [
      ["k2cro4", "h2so4"],
      ["k2cr2o7", "naoh"],
      ["k2cr2o7", "koh"],
    ],
    title:
      "Concentration Effect on Chemical Equilibrium (chromate and dichromate)",
    note: "Màu cân bằng thay đổi theo môi trường axit/bazơ.",
  },
  {
    pairs: [["al", "fe2o3"]],
    title: "Thermit Reaction",
    note: "Video có bước mồi phản ứng; trộn bột ở nhiệt độ phòng chưa tự cháy.",
  },
  {
    pairs: [["al", "cuo"]],
    title: "Copper oxide aluminothermic reaction",
    note: "Phản ứng nhiệt nhôm cần năng lượng kích hoạt; video dùng điều kiện riêng.",
  },
];
export function videoDemo(
  video: ExperimentVideo,
  note?: string,
): RealVideoDemo {
  return {
    url: video.url,
    title: experimentVideoTitle(video),
    description: note || video.description,
    sourceName: "Wikimedia Commons",
    sourceUrl: video.sourcePage,
    author: video.author,
    license: video.license,
    licenseUrl: video.licenseUrl,
    match: "exact",
  };
}

const supplementalPairs: { number?: number; title?: string; pairs: string[][]; note: string }[] = [
  { title: "Reaction of Sodium and Water", pairs: [["na", "water"]], note: "Video của NCSSM: natri với nước. Mức độ cháy phụ thuộc lượng chất, bề mặt và điều kiện; không mặc định mọi lần trộn đều nổ." },
  { title: "Potassium metal in water", pairs: [["k", "water"]], note: "Quan sát kali phản ứng mạnh với nước và màu ngọn lửa. Video là một điều kiện thí nghiệm cụ thể." },
  { number: 8, pairs: [["nh3", "hcl"]], note: "Video dùng hơi NH₃ và HCl từ dung dịch đậm đặc tạo aerosol NH₄Cl trắng; dung dịch loãng trộn trực tiếp không cho cùng đám khói." },
  { number: 9, pairs: [["cao", "water"]], note: "CaO tác dụng với nước tạo Ca(OH)₂, tỏa nhiệt; phần trắng nhìn thấy là hệ phân tán và giọt nước ngưng tụ, không phải khí H₂." },
  { number: 15, pairs: [["etanol", "o2"]], note: "Video đốt hơi etanol trong không khí sau khi mồi; không đồng nhất với một cốc etanol tự cháy khi chưa được mồi." },
  { number: 19, pairs: [["h2", "o2"]], note: "Video dùng hỗn hợp H₂ và không khí, có mồi và điều kiện bình riêng. Tỉ lệ khí và mức độ kín ảnh hưởng sự bùng áp; không phải mọi ngọn lửa hiđro đều nổ." },
  { number: 24, pairs: [["caco3", "hcl"], ["co2", "caoh2"]], note: "Video có hai phần: CaCO₃ và HCl sinh CO₂; sau đó CO₂ làm đục nước vôi trong. CO₂ dư có thể làm kết tủa tan trở lại." },
  { number: 27, pairs: [["hcl", "naoh"]], note: "Video có thêm phenolphtalein để nhìn điểm chuyển màu; HCl và NaOH riêng không có chất chỉ thị vẫn không màu." },
  { number: 64, pairs: [["mg", "hcl"], ["zn", "hcl"], ["fe", "hcl"], ["cu", "hcl"]], note: "Video so sánh bốn kim loại với HCl. Chọn đúng đoạn có nhãn kim loại; Cu không đẩy H₂ khỏi HCl loãng." },
  { number: 92, pairs: [["fecl3", "kscn"]], note: "Tạo phức sắt(III)–thiocyanat màu đỏ; màu thay đổi theo nồng độ và cân bằng tạo phức." },
  { number: 103, pairs: [["fe", "o2"]], note: "Sắt dạng bùi nhùi đã mồi cháy trong oxi; khác khối sắt ở nhiệt độ phòng." },
  { number: 104, pairs: [["s", "o2"]], note: "Lưu huỳnh được mồi cháy trong oxi cho ngọn lửa xanh. SO₂ là khí không màu; phần sương nhìn thấy ở điều kiện riêng không phải màu của khí SO₂ tinh khiết." },
  { number: 105, pairs: [["p", "o2"]], note: "Photpho đỏ đã mồi cháy tạo hạt oxit photpho trắng. Ánh sáng mạnh không đồng nghĩa với một vụ nổ." },
  { number: 106, pairs: [["c", "o2"]], note: "Than chì được nung đỏ trước khi đưa vào oxi. Quan sát sự phát sáng của chất rắn." },
  { number: 108, pairs: [["mg", "o2"]], note: "Magie được mồi cháy trong oxi, phát sáng trắng mạnh và tạo khói/bột MgO trắng." },
  { number: 113, pairs: [["i2", "tinh_bot"]], note: "Iot tạo phức màu xanh tím với tinh bột phù hợp; không phải mọi polisaccarit đều cho phép thử dương tính." },
  { number: 116, pairs: [["glucose", "cuoh2"]], note: "Video dùng thuốc thử Fehling trong môi trường kiềm và đun nóng; có chất tạo phức bổ sung, khác việc chỉ trộn hai chất lạnh." },
  { number: 119, pairs: [["protein", "cuso4"]], note: "Phép thử biure cần môi trường kiềm. Video bổ sung điều kiện mà cặp protein–CuSO₄ riêng lẻ chưa đáp ứng." },
  { title: "Giant Mirror", pairs: [["agno3", "glucose"]], note: "Tráng bạc dùng thuốc thử Tollens trong môi trường amoniac và điều kiện gia nhiệt phù hợp. Video có thêm thuốc thử; chỉ hai chất được chọn chưa mô tả toàn bộ quy trình." },
];
function numberedVideo(number: number) {
  return experimentVideos.find((video) => video.title.startsWith(String(number).padStart(2, "0") + "."));
}
export function videoForReaction(a: string, b: string) {
  const supplement = supplementalPairs.find((entry) => entry.pairs.some((pair) => pair.includes(a) && pair.includes(b) && a !== b));
  if (supplement) {
    const video = supplement.number ? numberedVideo(supplement.number) : experimentVideos.find((video) => video.title === supplement.title);
    if (video) return {
      ...videoDemo(video, supplement.note),
      match: ([8, 15, 19, 27, 116, 119].includes(supplement.number || 0) || supplement.title === "Giant Mirror") ? "different-conditions" as const : "exact" as const,
    };
  }
  const match = pairVideos.find((entry) =>
    entry.pairs.some((pair) => pair.includes(a) && pair.includes(b) && a !== b),
  );
  const video = match && videos.find((video) => video.title === match.title);
  return video ? videoDemo(video, match!.note) : undefined;
}
export function videoForHeating(id: string) {
  const number = ({ mg: 108, fe: 103, s: 104, p: 105, c: 106, etanol: 15, caco3: 45, cuso4: 61 } as Record<string, number>)[id];
  const supplemental = number && numberedVideo(number);
  if (supplemental) return videoDemo(supplemental, "Video có điều kiện gia nhiệt/mồi và môi trường khí riêng. Đối chiếu phần giải thích và chất ban đầu, không suy ra mọi mức gia nhiệt đều cho cùng hiện tượng.");
  const title =
    id === "cuso4" ? "Dehydration of Copper Sulfate pentahydrate" : undefined;
  const video = videos.find((v) => v.title === title);
  return video
    ? videoDemo(
        video,
        "Tinh thể CuSO₄·5H₂O mất nước khi đun nóng; khác với chỉ gia nhiệt dung dịch CuSO₄.",
      )
    : undefined;
}

/** Related clips are deliberately kept out of realVideo; a shared phenomenon is not an exact pair. */
export function relatedVideosForReaction(reaction: ReactionResult): RealVideoDemo[] {
  if (reaction.unverified) return [];
  let titles: (string | number)[];
  if (reaction.effects.some((effect) => effect.type === "flame")) {
    titles = /Mg/.test(reaction.equation) ? [108, 104, 15] : [104, 15, 108];
  } else if (reaction.type === "metal_acid") titles = [64, "Příprava zelené skalice", "Reaction of copper sulfate with iron"];
  else if (reaction.type === "precipitation") titles = ["Precipitation of Ag2CrO4 and AgCl", "Golden rain demonstration", "Vločkování"];
  else if (reaction.type === "gas_evolution") titles = [24, "Calcium carbide and water", "Catalytic decomposition of hydrogen peroxide"];
  else if (reaction.type === "acid_base") titles = [27, 9, 24];
  else if (reaction.type === "complex") titles = [92, "Solubility of AgCl in ammonia solution", 119];
  else if (reaction.type === "redox") titles = ["Reaction of copper sulfate with iron", 64, "Concentration Effect on Chemical Equilibrium (chromate and dichromate)"];
  else titles = [27, 92, 113];
  return titles.map((title) => typeof title === "number" ? numberedVideo(title) : experimentVideos.find((video) => video.title === title))
    .filter((video): video is ExperimentVideo => Boolean(video && video.url !== reaction.realVideo?.url))
    .slice(0, 2).map((video) => ({ ...videoDemo(video), match: "related" as const }));
}
