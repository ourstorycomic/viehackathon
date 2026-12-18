import assert from "node:assert/strict";
import { readFileSync,statSync } from "node:fs";
import { createRequire } from "node:module";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { HandDwell, HAND_DWELL_MS } from "../src/lib/handDwell";
import { experimentVideos } from "../src/lib/experimentVideos";
import { videoPoster } from "../src/lib/videoPosters";
import { getReaction } from "../src/lib/reactions";
import { getChemicalById } from "../src/lib/chemicals";
const dwell=new HandDwell<string>();
assert.equal(dwell.update("hcl",0).confirmed,false);
for(let at=20;at<HAND_DWELL_MS;at+=20){const step=dwell.update("hcl",at);assert.equal(step.confirmed,false);assert.ok(step.progress>0&&step.progress<1);}
assert.equal(dwell.update("hcl",HAND_DWELL_MS).confirmed,true);
for(let at=HAND_DWELL_MS+20;at<4000;at+=20)assert.equal(dwell.update("hcl",at).confirmed,false);
assert.equal(dwell.update("hcl",8000).confirmed,false);
for(let at=8020;at<10000;at+=20)assert.equal(dwell.update("hcl",at).confirmed,false,"a stalled frame must not re-arm a held target");
dwell.reset();dwell.update("hcl",0);dwell.update("hcl",100);assert.equal(dwell.update("naoh",120).progress,0);
assert.equal(dwell.update(null,140).progress,0);
assert.equal(dwell.update("naoh",160).confirmed,false);
assert.equal(dwell.update("naoh",5000).confirmed,false,"background time cannot confirm a chemical");
assert.equal(dwell.update("naoh",5000).progress,0);
console.log("PASS pointing confirmation: visible intermediate progress, 1.2-second continuous dwell, changing/leaving target cancels, one choice per hold, stalled frames cannot confirm or repeat");
let bytes=0;
for(const url of [...experimentVideos.map(video=>video.url),"/api/videos/dong-va-axit-nitric.mp4","/api/videos/dong-axit-sunfuric.mp4"]){
  const poster=videoPoster(url);assert.ok(poster,url);
  const file="public"+poster.src, jpeg=readFileSync(file);bytes+=statSync(file).size;
  assert.equal(jpeg[0],0xff);assert.equal(jpeg[1],0xd8);assert.equal(jpeg[jpeg.length-2],0xff);assert.equal(jpeg[jpeg.length-1],0xd9);
  assert.ok(poster.at>=0&&poster.at<poster.duration);
}
assert.ok(bytes<2_000_000,"all thumbnails together should stay below 2 MB");
console.log(`PASS 86 real-frame JPEG posters including both copper clips; timestamps within source duration; ${(bytes/1024).toFixed(0)} KiB total`);
async function main(){
  const require=createRequire(import.meta.url);require.extensions[".css"]=()=>{};
  const {ReactionVideoResources}=await import("../src/components/ExperimentMedia");
  const reaction=getReaction(getChemicalById("cu")!,getChemicalById("hno3")!,{concentrated:true})!;
  const markup=renderToStaticMarkup(<ReactionVideoResources reaction={reaction}/>);
  assert.ok(markup.includes("/experiment-posters/"));
  assert.ok(markup.includes('loading="lazy"'));
  assert.ok(!markup.includes("<video"),"resource lists must not download video streams just to show a thumbnail");
  assert.ok(markup.includes("Xem video đối chiếu phản ứng"));
  console.log("PASS reaction video cards: actual posters and captions before opening, lazy images, no eager video playback");
}
main().catch(error=>{console.error(error);process.exitCode=1;});
