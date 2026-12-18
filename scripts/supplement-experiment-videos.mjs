import fs from "node:fs";
import crypto from "node:crypto";
const metadata = JSON.parse(fs.readFileSync("scratch/commons-video-discovery.json", "utf8"));
const selected = {
  8: ["Amoniac và hiđro clorua · khói trắng NH₄Cl", "acid-base"],
  9: ["Vôi sống và nước · phản ứng tỏa nhiệt", "heat"],
  15: ["Sự cháy của hơi etanol trong không khí", "flame"],
  19: ["Sự cháy và bùng áp của hỗn hợp hiđro–không khí", "flame"],
  24: ["Đá vôi với HCl; CO₂ làm đục nước vôi trong", "precipitate"],
  27: ["Trung hòa HCl và NaOH có phenolphtalein", "acid-base"],
  45: ["Nhiệt phân đá vôi và nhận biết vôi sống", "heat"],
  59: ["Thuốc tím và glucozơ trong môi trường kiềm", "color"],
  61: ["Đồng sunfat · mất nước và hiđrat hóa", "heat"],
  62: ["Sắt và lưu huỳnh tạo sắt(II) sunfua", "redox"],
  64: ["So sánh đồng, sắt, magie, kẽm với HCl", "redox"],
  67: ["Kẽm và lưu huỳnh tạo kẽm sunfua", "redox"],
  83: ["Màu ngọn lửa của các ion kim loại", "flame"],
  92: ["Sắt(III) và thiocyanat · phức màu đỏ", "color"],
  103: ["Sắt cháy trong oxi · tia lửa và oxit sắt", "flame"],
  104: ["Lưu huỳnh cháy trong oxi · ngọn lửa xanh", "flame"],
  105: ["Photpho đỏ cháy trong oxi · khói trắng", "flame"],
  106: ["Than chì cháy trong oxi · phát sáng đỏ", "flame"],
  108: ["Magie cháy trong oxi · ánh sáng trắng", "flame"],
  113: ["Iot và tinh bột · phức màu xanh tím", "color"],
  116: ["Phép thử Fehling với đường khử", "precipitate"],
  119: ["Phép thử biure với protein trong môi trường kiềm", "color"],
  121: ["Protein và axit nitric đặc · phản ứng màu vàng", "color"],
};
const existing = JSON.parse(fs.readFileSync("src/data/experiment-videos.json", "utf8"));
const chosen = metadata.filter((page) => selected[parseInt(page.title.slice(5))] || ["File:Reaction of Sodium and Water.webm", "File:Potassium metal in water.webm"].includes(page.title));
const clean = (s = "") => s.replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
const added = [];
for (const page of chosen) {
  const info = page.imageinfo[0];
  const derivative = info.derivatives.find((item) => item.transcodekey === "480p.vp9.webm");
  const remoteUrl = derivative?.src || info.url;
  if (new URL(remoteUrl).hostname !== "upload.wikimedia.org") throw new Error("Unexpected media host");
  const id = crypto.createHash("sha1").update(page.title).digest("hex").slice(0, 12), local = `public/experiment-videos/${id}.webm`;
  let data;
  if (fs.existsSync(local)) data = fs.readFileSync(local);
  else {
    const response = await fetch(remoteUrl, {headers:{"User-Agent":"SimLabEdu/1.0 (https://github.com/ourstorycomic/simlab)"},signal:AbortSignal.timeout(60000)});
    if (!response.ok) throw new Error(`${page.title}: HTTP ${response.status}`);
    data = Buffer.from(await response.arrayBuffer());
    const expected = response.headers.get("content-length");
    if (expected && data.length !== Number(expected)) throw new Error("Incomplete media");
    if (data.subarray(0,4).toString("hex") !== "1a45dfa3") throw new Error("Media is not a WebM container");
    fs.writeFileSync(local, data);
  }
  const config = selected[parseInt(page.title.slice(5))] || (page.title.includes("Sodium") ? ["Natri phản ứng với nước", "redox"] : ["Kali phản ứng với nước · ngọn lửa tím", "redox"]);
  const entry = {id, title: page.title.slice(5).replace(/\.(webm|ogv|ogg)$/,""), displayTitle:config[0], topic:config[1], url:`/experiment-videos/${id}.webm`,sourcePage:info.descriptionurl,downloadUrl:remoteUrl,author:clean(info.extmetadata.Artist?.value),license:info.extmetadata.LicenseShortName.value,licenseUrl:info.extmetadata.LicenseUrl?.value,description:clean(info.extmetadata.ImageDescription?.value),bytes:data.length,sha1:crypto.createHash("sha1").update(data).digest("hex"),sourceSha1:info.sha1,modified:false};
  const old = existing.findIndex((item) => item.id === id);
  if (old >= 0) existing[old] = entry; else existing.push(entry);
  added.push(entry);
  // Persist after each file; an interrupted download must never discard the existing library.
  existing.sort((a,b)=>a.title.localeCompare(b.title));
  fs.writeFileSync("src/data/experiment-videos.json", JSON.stringify(existing,null,2)+"\n");
  fs.writeFileSync("public/experiment-videos/ATTRIBUTION.json",JSON.stringify(existing.map(({downloadUrl,...item})=>item),null,2)+"\n");
  console.log("ADDED",config[0],data.length);
}
console.log(JSON.stringify({added:added.length,total:existing.length,bytes:added.reduce((sum,v)=>sum+v.bytes,0)}));
