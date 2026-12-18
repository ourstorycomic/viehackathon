import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Euler, Vector3 } from "three";
import { desktopLabCommand, constrainDesktopPose, stepDesktopPose, listNavigationIndex, type DesktopPose, type DesktopVesselCommand } from "../src/lib/desktopLabControls";
import { WORKBENCH_SURFACE_Y } from "../src/lib/handWorkbench";
import { labChemicals } from "../src/lib/chemicals";
import DesktopVesselControls from "../src/components/lab3d/DesktopVesselControls";

const keys=["ArrowLeft","ArrowRight","ArrowUp","ArrowDown","PageUp","PageDown","q","e","r","0","p","c","1","2","w","a","s","d","+","-","Home"];
for(const key of keys){
  assert.ok(desktopLabCommand({key}),key+" has a desktop action");
  assert.equal(desktopLabCommand({key},{typing:true}),null);
  assert.equal(desktopLabCommand({key},{modalOpen:true}),null);
  assert.equal(desktopLabCommand({key},{inWorkspace:false}),null);
  for(const modifier of ["ctrlKey","metaKey","altKey"] as const)assert.equal(desktopLabCommand({key,[modifier]:true}),null);
}
assert.equal(desktopLabCommand({key:"Escape"}),null,"desktop keys do not steal dialog Escape");
for(const key of ["q","e","ArrowLeft","PageUp"])assert.equal(desktopLabCommand({key})?.type,"vessel","motion never starts a pour");
assert.deepEqual(desktopLabCommand({key:"p"}),{type:"pour"});
console.log("PASS desktop input: complete apparatus/camera keys, explicit pour, search/modal/focus isolation and browser shortcut preservation");

const initial:DesktopPose={position:[-.32,WORKBENCH_SURFACE_Y+.002,.36],tilt:0,pitch:0};
const actions:DesktopVesselCommand[]=["left","right","forward","back","raise","lower","tilt-left","tilt-right","level","place"];
for(const action of actions){
  let pose=structuredClone(initial);
  for(let frame=0;frame<160;frame++){
    pose=stepDesktopPose(pose,action);
    assert.ok([...pose.position,pose.tilt,pose.pitch].every(Number.isFinite));
    assert.ok(Math.abs(pose.position[0])<=.850001&&pose.position[2]>=.01499&&pose.position[2]<=.740001);
    const rotation=new Euler(pose.pitch,0,pose.tilt);
    for(const y of [-.1,.18])for(let i=0;i<32;i++){
      const angle=i*Math.PI/16,edge=new Vector3(Math.cos(angle)*.092,y,Math.sin(angle)*.092).applyEuler(rotation);
      // The floor helper samples a regular polygon; allow its submillimetre discretization error.
      assert.ok(pose.position[1]+.1+edge.y>=WORKBENCH_SURFACE_Y+.001-1e-5,"tilted apparatus stays above the tabletop");
    }
  }
}
assert.deepEqual(initial,{position:[-.32,WORKBENCH_SURFACE_Y+.002,.36],tilt:0,pitch:0},"keyboard movement does not mutate the caller's pose");
const normal=stepDesktopPose(initial,"right"),fine=stepDesktopPose(initial,"right",.28,[],true);
assert.ok(fine.position[0]-initial.position[0]<normal.position[0]-initial.position[0]);
const cup={position:[.32,WORKBENCH_SURFACE_Y+.002,.36] as [number,number,number],height:.24};
const blocked=constrainDesktopPose({...initial,position:[.32,initial.position[1],.36]},.28,[cup]);
assert.ok(Math.hypot(blocked.position[0]-cup.position[0],blocked.position[2]-cup.position[2])>=.1999,"vessels cannot overlap on the same level");
const above=constrainDesktopPose({...initial,position:[.32,.4,.36]},.28,[cup]);
assert.equal(above.position[0],cup.position[0],"a lifted vessel can be moved above the receiver");
assert.throws(()=>constrainDesktopPose({...initial,tilt:NaN}));
console.log("PASS apparatus motion: repeat keys, fine steps, finite bounds, tilt floor clearance, receiver separation and lifting over the cup");

let index=-1;
for(let i=0;i<labChemicals.length+4;i++)index=listNavigationIndex("ArrowDown",index,labChemicals.length,4)!;
assert.equal(index,labChemicals.length-1);
assert.equal(listNavigationIndex("Home",index,128,4),0);
assert.equal(listNavigationIndex("End",0,128,4),127);
assert.equal(listNavigationIndex("PageDown",0,128,4),4);
assert.equal(listNavigationIndex("PageUp",4,128,4),0);
assert.equal(listNavigationIndex("ArrowDown",127,3,4),2,"filtering cannot leave keyboard focus outside the new results");
assert.equal(listNavigationIndex("End",0,0,4),null);
assert.equal(listNavigationIndex("Enter",4,128,4),null,"native button Enter remains responsible for selection");
console.log("PASS cabinet keyboard: reaches the final reagent, paging, first/last, filtered and empty results");

async function main(){
  // Node's server-render test has no stylesheet loader; CSS is checked separately below.
  const require=createRequire(import.meta.url);
  require.extensions[".css"]=()=>{};
  const {default:Cabinet}=await import("../src/components/lab3d/Lab3DChemicalCabinetModal");
  const cabinet=renderToStaticMarkup(<Cabinet isOpen onClose={()=>{}} onSelectChemical={()=>{}}/>);
  assert.equal((cabinet.match(/data-cabinet-chemical=/g)||[]).length,labChemicals.length);
  assert.ok(cabinet.includes('role="region"')&&cabinet.includes('aria-label="Danh sách hóa chất"')&&cabinet.includes('tabindex="0"'));
  assert.ok(!/class="chemical-register(?:\s|")/.test(cabinet),"3D rows must never inherit the 2D full-height flex register");
  for(const chemical of labChemicals)assert.ok(cabinet.includes(`aria-label="Chọn ${chemical.name}"`));
  const css=readFileSync("src/components/lab3d/ChemicalRegister.css","utf8");
  assert.ok(!/(^|[\s,}])\.chemical-register(?:[\s,{.:#]|$)/m.test(css),"3D CSS must not alter the 2D register");
  assert.match(css,/\.cabinet-register-list\s*\{[^}]*overflow-y:\s*auto/);
  assert.match(css,/\.cabinet-register\s*\{[^}]*height:\s*auto/);
  const controls=renderToStaticMarkup(<DesktopVesselControls selectedId="bottle-reagent" onSelect={()=>{}} onCommand={()=>{}} disabled={false} phoneMode={false} onDesktop={()=>{}} onPhone={()=>{}} position={initial.position} tilt={0}/>);
  for(const text of ["Chuột &amp; bàn phím","Nhấc dụng cụ lên","Nghiêng dụng cụ sang trái","Đặt dụng cụ xuống bàn","PageUp"])assert.ok(controls.includes(text),text);
  assert.ok(!controls.includes("disabled="));
  console.log(`PASS cabinet render: all ${labChemicals.length} native reagent buttons, focusable scroll region, isolated 2D/3D CSS and visible desktop controls`);
  console.log("Browser scrolling, pointer capture and WebGL still require an interactive browser check.");
}
main().catch(error=>{console.error(error);process.exitCode=1;});
