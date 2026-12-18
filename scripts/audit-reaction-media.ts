import { mkdirSync, writeFileSync } from "node:fs";
import { labChemicals } from "../src/lib/chemicals";
import { getHeatingReaction, getReaction, type ReactionConditions } from "../src/lib/reactions";
import { experimentVideos } from "../src/lib/experimentVideos";
const contexts: { label: string; value: ReactionConditions }[] = [
  { label: "Nhiệt độ phòng", value: {} },
  { label: "Đun nóng", value: { heated: true } },
  { label: "Axit đặc", value: { concentrated: true } },
  { label: "Đặc + đun nóng", value: { heated: true, concentrated: true } },
  { label: "Có mồi", value: { ignited: true } },
];
const pairs = [];
for (let i = 0; i < labChemicals.length; i++) for (let j = i + 1; j < labChemicals.length; j++) {
  const a = labChemicals[i], b = labChemicals[j];
  const cases = contexts.map(({label,value}) => ({label,result:getReaction(a,b,value)}));
  const live = cases.find((entry)=>entry.result && entry.result.type !== "none");
  if (!live?.result) continue;
  const withVideo = cases.find((entry)=>entry.result?.realVideo)?.result?.realVideo;
  pairs.push({ id:[a.id,b.id].sort().join("+"), chemicals:`${a.formula} + ${b.formula}`, names:`${a.name} + ${b.name}`, equation:live.result.equation,
    mediaStatus:withVideo ? "same-pair" : "missing", videoTitle:withVideo?.title || null, videoUrl:withVideo?.url || null, sourceUrl:withVideo?.sourceUrl || null,
    note:withVideo?.description || null, conditions:cases.filter((entry)=>entry.result?.type !== "none" && entry.result).map((entry)=>entry.label),
  });
}
const heating=labChemicals.map((chemical)=>({chemical,result:getHeatingReaction(chemical)})).filter((entry)=>entry.result).map(({chemical,result})=>({id:chemical.id,chemical:chemical.formula,equation:result!.equation,videoUrl:result!.realVideo?.url||null}));
const summary={localVideos:experimentVideos.length,supportedPairs:pairs.length,pairsWithVideo:pairs.filter((pair)=>pair.videoUrl).length,pairsMissingVideo:pairs.filter((pair)=>!pair.videoUrl).length,heatingCases:heating.length,heatingWithVideo:heating.filter((row)=>row.videoUrl).length};
const report={summary,scope:"Các cặp đã được bộ quy tắc mô tả; không bao gồm cặp chưa có dữ liệu. Cùng cặp chất vẫn cần đối chiếu nồng độ, trạng thái và thuốc thử bổ sung trong ghi chú video.",pairs,heating};
writeFileSync("src/data/reaction-media-coverage.json",JSON.stringify(report,null,2)+"\n");
mkdirSync("docs",{recursive:true});
writeFileSync("docs/REACTION_MEDIA_COVERAGE.md",`# Độ phủ video phản ứng\n\nBáo cáo sinh bằng \`npm run audit:media\`.\n\n- ${summary.localVideos} video trong thư viện.\n- ${summary.pairsWithVideo}/${summary.supportedPairs} cặp được mô tả có video cùng cặp chất.\n- **${summary.pairsMissingVideo} cặp chưa có video đúng cặp**; giao diện ghi rõ và chỉ gợi ý video khác dưới nhãn tham khảo.\n- ${summary.heatingWithVideo}/${summary.heatingCases} trường hợp gia nhiệt có video.\n\nCó video cùng cặp không có nghĩa mọi điều kiện đều trùng khớp: hãy đọc nồng độ, trạng thái, chất chỉ thị, xúc tác và thuốc thử bổ sung. Không khẳng định có video cho mọi tổ hợp hoặc mô phỏng giống ngoài đời 100%.\n\n| Cặp chất | Video | Ghi chú điều kiện |\n|---|---|---|\n`+pairs.map((pair)=>`| ${pair.chemicals} | ${pair.videoUrl?`[${pair.videoTitle}](${pair.sourceUrl || pair.videoUrl})`:"**Chưa có video đúng cặp**"} | ${(pair.note || "—").replace(/\|/g,"/")} |`).join("\n")+"\n");
console.log(JSON.stringify(summary,null,2));
