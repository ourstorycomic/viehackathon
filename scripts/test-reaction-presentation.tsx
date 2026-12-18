import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import Beaker from "../src/components/Beaker";
import { glasswareGeometries } from "../src/lib/glassware";
import { getChemicalById, labChemicals } from "../src/lib/chemicals";
import { getReaction, getHeatingReaction, type ReactionConditions } from "../src/lib/reactions";
import { channelActivity, reactionPresentation } from "../src/lib/reactionPresentation";
import { relatedVideosForReaction, experimentVideos, videoForReaction } from "../src/lib/experimentVideos";
import coverage from "../src/data/reaction-media-coverage.json";

const chemical=(id:string)=>{const found=getChemicalById(id);assert.ok(found,id);return found;};
const reaction=(a:string,b:string,context:ReactionConditions={})=>{const found=getReaction(chemical(a),chemical(b),context);assert.ok(found,a+"/"+b);return found;};
const plan=(a:string,b:string,context:ReactionConditions={})=>reactionPresentation(reaction(a,b,context));
for(const [a,b] of [["cu","hcl"],["s","o2"],["al","fe2o3"],["h2","cl2"]]) assert.equal(plan(a,b).channels.length,0,a+"/"+b+" must not run before required conditions");
assert.equal(plan("cu","hno3").channels.some((channel)=>channel.kind==="plume"),false,"dilute acid produces initially colorless NO");
assert.equal(plan("cu","hno3",{concentrated:true}).channels.find((channel)=>channel.kind==="plume")?.color,"#a34f27","NO2 has a brown plume");
for(const [a,b] of [["mg","hcl"],["caco3","hcl"],["h2o2","mno2"]]) {
  const result=plan(a,b);assert.ok(result.gasIsColorless);assert.ok(result.channels.some((channel)=>channel.kind==="bubbles"));
  assert.ok(!result.channels.some((channel)=>["flame","burst","plume","flash"].includes(channel.kind)),a+"/"+b+" does not invent fire, flashes or visible smoke");
}
const sulfur=plan("s","o2",{ignited:true});
assert.ok(sulfur.gasIsColorless);assert.equal(sulfur.channels.find((channel)=>channel.kind==="flame")?.color,"#38bdf8");assert.ok(!sulfur.channels.some((channel)=>["bubbles","plume","burst"].includes(channel.kind)));
const magnesium=reactionPresentation(getHeatingReaction(chemical("mg")));
assert.equal(magnesium.channels.find((channel)=>channel.kind==="flame")?.color,"#f6f8ff");assert.ok(magnesium.channels.some((channel)=>channel.kind==="plume"));assert.ok(!magnesium.channels.some((channel)=>channel.kind==="burst"));assert.equal(magnesium.sound,"crackle");
const ethanol=reactionPresentation(getHeatingReaction(chemical("etanol")));
assert.equal(ethanol.channels.find((channel)=>channel.kind==="flame")?.color,"#51a7ff");assert.ok(!ethanol.channels.some((channel)=>channel.kind==="plume"),"complete ethanol combustion has no default black/white smoke");
assert.equal(plan("fecl3","kscn").channels.some((channel)=>channel.kind==="sparks"),false,"red complex has no decorative sparks");
assert.equal(plan("naoh","phenolphthalein").channels.some((channel)=>channel.kind==="sparks"),false,"indicator does not emit sparks");
const silver=plan("nacl","agno3");
assert.ok(silver.sedimentColor);
const silverRGB=silver.sedimentColor.slice(1).match(/.{2}/g)!.map((value)=>parseInt(value,16));
assert.ok(Math.min(...silverRGB)>=210&&Math.max(...silverRGB)-Math.min(...silverRGB)<25,"AgCl is a neutral white precipitate");
assert.ok(!silver.channels.some((channel)=>["flame","burst","bubbles"].includes(channel.kind)));
assert.ok(plan("h2","cl2",{ignited:true}).channels.some((channel)=>channel.kind==="burst"));
const contexts:ReactionConditions[]=[{}, {heated:true},{concentrated:true},{concentrated:true,heated:true},{ignited:true}];
let supported=0,withVideo=0;
for(let i=0;i<labChemicals.length;i++)for(let j=i+1;j<labChemicals.length;j++){
  const cases=contexts.map((context)=>getReaction(labChemicals[i],labChemicals[j],context));
  if(!cases.some((result)=>result&&result.type!=="none"))continue;
  supported++;if(cases.some((result)=>result?.realVideo))withVideo++;
  for(const result of cases){
    const presentation=reactionPresentation(result);
    assert.ok(Number.isFinite(presentation.durationMs)&&presentation.durationMs<=20000);
    for(const channel of presentation.channels){
      for(const time of [-1,0,channel.delayMs,channel.delayMs+100,channel.delayMs+channel.durationMs,30000]){
        const activity=channelActivity(channel,time);assert.ok(Number.isFinite(activity)&&activity>=0&&activity<=1);
      }
      assert.equal(channelActivity(channel,channel.delayMs+channel.durationMs+1),0,"every transient emission stops");
    }
  }
}
assert.equal(coverage.summary.supportedPairs,supported);assert.equal(coverage.summary.pairsWithVideo,withVideo);assert.equal(coverage.summary.localVideos,experimentVideos.length);
assert.equal(coverage.summary.pairsMissingVideo,supported-withVideo);assert.ok(withVideo>=31);
assert.equal(videoForReaction("fe","agno3"),undefined,"a similar metal displacement must not count as exact iron/silver footage");
for(const [a,b] of [["mg","hcl"],["zn","hcl"],["fe","hcl"],["cao","water"],["s","o2"],["p","o2"],["i2","tinh_bot"]]){
  const video=videoForReaction(a,b);assert.ok(video&&existsSync("public"+video.url),a+"/"+b+" has a real local video");assert.equal(videoForReaction(b,a)?.url,video.url);
}
const missing=reaction("fe","agno3");
assert.ok(relatedVideosForReaction(missing).length>0);
assert.ok(relatedVideosForReaction(missing).every((video)=>video.match==="related"),"related clips stay explicitly separate");
for(const video of experimentVideos){
  const data=readFileSync("public"+video.url);assert.equal(data.length,video.bytes);assert.equal(data.subarray(0,4).toString("hex"),"1a45dfa3");assert.equal(createHash("sha1").update(data).digest("hex"),video.sha1);assert.ok(video.author&&video.license&&video.sourcePage);
}
for(const glassware of Object.keys(glasswareGeometries) as (keyof typeof glasswareGeometries)[]){
  for(const [a,b,context] of [["mg","hcl",{}],["nacl","agno3",{}],["cu","hno3",{concentrated:true}],["s","o2",{ignited:true}]] as const){
    const result=reaction(a,b,context);
    const markup=renderToStaticMarkup(<Beaker chemical={chemical(a)} reaction={result} isReacting slotNumber={1} onClear={()=>{}} glassware={glassware}/>);
    assert.ok(markup.includes('data-reaction-effects='),glassware+" has local effects");
    assert.ok(!/NaN|Infinity|position:fixed/.test(markup));
    assert.ok(markup.includes('overflow-visible'),"plume can leave the vessel rim");
    assert.ok(markup.includes('clip-path="url(#liquid-clip-1)"'),"bubbles and sediment remain inside glass");
  }
}
console.log(`PASS ${supported} supported pairs × five conditions; finite synchronized channels, correct gases/flames/precipitates, explicit blast gates and no invented sparks`);
console.log(`PASS ${experimentVideos.length} attributed local WebM assets; ${withVideo}/${supported} same-pair coverage; missing and related clips counted honestly`);
