import assert from "node:assert/strict";
import fs from "node:fs";
const origin=process.env.TEST_BASE_URL||"http://127.0.0.1:3000";
const videos=JSON.parse(fs.readFileSync("src/data/experiment-videos.json","utf8"));
let complete=0;
async function check(video){
  const head=await fetch(new URL(video.url,origin),{method:"HEAD",signal:AbortSignal.timeout(15000)});
  assert.equal(head.status,200,video.title+" HEAD");
  assert.match(head.headers.get("content-type")||"",/video\/webm/);
  assert.equal(Number(head.headers.get("content-length")),video.bytes);
  const range=await fetch(new URL(video.url,origin),{headers:{range:"bytes=0-4095"},signal:AbortSignal.timeout(15000)});
  assert.equal(range.status,206,video.title+" range request");
  assert.equal(range.headers.get("content-range"),`bytes 0-4095/${video.bytes}`);
  const data=Buffer.from(await range.arrayBuffer());assert.equal(data.length,4096);assert.equal(data.subarray(0,4).toString("hex"),"1a45dfa3");
  complete++;
}
for(let index=0;index<videos.length;index+=4)await Promise.all(videos.slice(index,index+4).map(check));
console.log(`PASS ${complete}/${videos.length} local videos over HTTP: WebM type, full size, byte-range seeking and valid media bytes`);
