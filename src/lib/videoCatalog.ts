import { experimentVideos, experimentVideoTitle } from "./experimentVideos";

export const VIDEO_GROUPS = [
  "Tất cả",
  "Kết tủa & Độ tan",
  "Kim loại & Oxi hóa khử",
  "Cháy & Nhiệt",
  "Cân bằng & Tốc độ",
  "Đổi màu & Khác",
] as const;
export function videoGroup(video: (typeof experimentVideos)[number]): string {
  const topic = ({ precipitate: 1, redox: 2, flame: 3, heat: 3, "acid-base": 5, color: 5 } as Record<string, number>)[video.topic || ""];
  if (topic) return VIDEO_GROUPS[topic];
  const title = video.title.toLowerCase();
  if (
    /precipitation|solubility|argentometric|srážecí|vločkování|golden rain/.test(
      title,
    )
  )
    return VIDEO_GROUPS[1];
  if (/equilibrium|concentration|koncentrace|carbonation/.test(title))
    return VIDEO_GROUPS[4];
  if (
    /iron|copper sulfate|green.*vitriol|zinc|plating|alkorrosion|zelené|sodium and chlorine|alchemy/.test(
      title,
    )
  )
    return VIDEO_GROUPS[2];
  if (
    /flame|fire|thermit|aluminotherm|dehydrat|ignition|peroxide|permanganate|chlorate|perchlorate|jelly|alcohol|flammable/.test(
      title,
    )
  )
    return VIDEO_GROUPS[3];
  return VIDEO_GROUPS[5];
}
const normalize = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .toLowerCase();
export function searchExperimentVideos(
  query: string,
  group: string = "Tất cả",
) {
  const normalized = normalize(query.trim());
  return experimentVideos.filter(
    (video) =>
      (group === "Tất cả" || videoGroup(video) === group) &&
      normalize(
        `${video.title} ${experimentVideoTitle(video)} ${video.description}`,
      ).includes(normalized),
  );
}
