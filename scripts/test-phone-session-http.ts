import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { setTimeout as delay } from "node:timers/promises";
import { DeviceSensorManager } from "../src/lib/deviceSensors";
import { controlledPourGate, controlledTransferAmount, phoneBottlePose } from "../src/lib/phoneControl";
import { phoneControllerPacket } from "../src/lib/phoneController";

// Two synthetic endpoints exercise the actual local HTTP/SSE transport. No webcam/phone hardware is mocked as tested.
const base = process.env.SIMLAB_TEST_URL || "http://127.0.0.1:3000";
const post = async (path: string, body: unknown) => {
  const response = await fetch(base+path,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
  assert.equal(response.status,200);
  return response.json();
};
async function main() {
  const {room} = await post("/api/remote/room",{action:"create"});
  const roomId = room.roomId, sessionId = randomUUID();
  await post("/api/remote/room",{action:"join",roomId,sessionId,deviceName:"Disposable transport test"});
  const abort = new AbortController();
  const laptop = new DeviceSensorManager();
  let sequence=0, observedSequence=0, received=0, source=.65, target=0;
  const latencies:number[]=[];
  const incoming = new Map<number,number>();
  const response = await fetch(`${base}/api/remote/stream?roomId=${roomId}`,{signal:abort.signal});
  assert.equal(response.status,200);
  const reader=response.body!.getReader(), decoder=new TextDecoder();
  let buffer="";
  const reading=(async()=>{
    try {
      while(true){
        const {value,done}=await reader.read(); if(done)break;
        buffer+=decoder.decode(value,{stream:true});
        let end;
        while((end=buffer.indexOf("\n\n"))>=0){
          const line=buffer.slice(0,end);buffer=buffer.slice(end+2);
          if(!line.startsWith("data: "))continue;
          const state=JSON.parse(line.slice(6));
          if(state.sensorData?.sequence && laptop.updateRemoteData(state.sensorData)){
            received++;
            observedSequence=state.sensorData.sequence;
            const started=incoming.get(state.sensorData.sequence);
            if(started)latencies.push(performance.now()-started);
          }
        }
      }
    } catch(error) { if(!abort.signal.aborted)throw error; }
  })();
  const send = async (armed: boolean, sensorFresh=true) => {
    const now=Date.now();
    const motion=phoneControllerPacket({mode:"sensor",trackingMode:"inertial",trackingEpoch:"http-test",
      sensor:{pitch:0,roll:45,calibrated:true,lastUpdated:sensorFresh?now:now-1000,
        linearMotionAvailable:true,motionUpdatedAt:now,positionX:0,positionY:0},
      touch:{x:.71,y:.55},manualRoll:0,armed,networkReady:true,now});
    const packet={...motion,sessionId,sequence:++sequence,sentAt:now};
    incoming.set(sequence,performance.now());
    await post("/api/remote/sync",{roomId,sensorData:packet});
    // Let the independent SSE reader observe this exact packet, with an explicit timeout.
    const deadline=Date.now()+800;
    while(observedSequence<packet.sequence && Date.now()<deadline)await delay(5);
    assert.equal(observedSequence,packet.sequence,"SSE did not deliver this pose");
  };
  const transfer = () => {
    const data=laptop.getData(), pose=phoneBottlePose(data,[-.32,-.0533,.36]);
    const gate=controlledPourGate({armed:data.pourArmed,fresh:Date.now()-data.lastUpdated<650,
      calibrated:data.calibrated,shaking:data.isShaking,position:pose.position,tilt:pose.tilt,pitch:pose.pitch,
      receiver:[.32,-.0533,.36],sourceFill:source,targetFill:target});
    const amount=gate.active?controlledTransferAmount(source,target,.05,gate.intensity):0;
    source-=amount;target+=amount;
    return gate;
  };
  try {
    await send(false);
    assert.equal(transfer().stage,"ready");assert.equal(target,0,"tilt without held permission must not spill");
    for(let i=0;i<20;i++){
      const started=performance.now();await send(true);assert.equal(transfer().active,true);
      await delay(Math.max(0,50-(performance.now()-started)));
    }
    assert.ok(target>.05,"sustained controlled tilt did not transfer liquid");
    assert.ok(Math.abs(source+target-.65)<1e-8);
    await send(false);const released=target;
    assert.equal(transfer().active,false);assert.equal(target,released);
    assert.equal(laptop.getData().calibrated,true,"release must keep the held pose valid");
    await send(true,false);assert.equal(transfer().active,false,"stalled orientation cannot pour");
    await delay(700);assert.equal(laptop.getData().pourArmed,false,"lost phone signal must disarm");
    const feedback={type:"state",origin:"laptop",timestamp:Date.now(),inputMode:"phone",pourStage:"ready",controlHint:"Đã đúng vị trí",bottleFill:source,beakerFill:target};
    const ack=await post("/api/remote/sync",{roomId,action:feedback});
    assert.ok(ack.actions.some((action:any)=>action.timestamp===feedback.timestamp));
    assert.ok(received>=23);
    latencies.sort((a,b)=>a-b);
    console.log(`PASS HTTP/SSE phone session: ${received} ordered poses; unarmed tilt, sustained pour, release, stale orientation, signal loss, feedback; p95 transport ${latencies[Math.floor(latencies.length*.95)].toFixed(1)} ms.`);
    console.log("Synthetic transport and flow verification only; physical sensor accuracy and mobile frame rate require real-device testing.");
  } finally {
    abort.abort();await reading;reader.releaseLock();
  }
}
main().catch(error=>{console.error(error);process.exitCode=1;});
