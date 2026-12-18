"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { ReactionResult } from "@/lib/reactions";
import { channelActivity, reactionPresentation, type VisualChannel } from "@/lib/reactionPresentation";
import { playLabSound } from "./ChemistryRealisticModels";

interface Props {
  reaction: ReactionResult | null;
  position: [number, number, number];
  active: boolean;
  vesselRadius?: number;
  liquidHeight?: number;
}
type Timeline = React.MutableRefObject<number>;
const seed = (i: number, salt = 1) => {
  const value = Math.sin((i + 1) * 127.1 + salt * 311.7) * 43758.5453;
  return value - Math.floor(value);
};
const countFor = (channel: VisualChannel) => channel.intensity === "high" ? 64 : channel.intensity === "medium" ? 40 : 24;
const scratch = new THREE.Object3D();

function Bubbles({ channel, timeline, radius, height }: { channel: VisualChannel; timeline: Timeline; radius: number; height: number }) {
  const mesh = useRef<THREE.InstancedMesh>(null), ripple = useRef<THREE.Mesh>(null);
  const count = countFor(channel);
  useFrame(() => {
    if (!mesh.current) return;
    const elapsed = timeline.current, time = elapsed / 1000, activity = channelActivity(channel, elapsed);
    for (let i = 0; i < count; i++) {
      const phase = (time / (1.2 + seed(i, 2)) + seed(i, 3)) % 1;
      const angle = seed(i, 4) * Math.PI * 2, r = radius * Math.sqrt(seed(i, 5)) * .82;
      scratch.position.set(Math.cos(angle) * r + Math.sin(time * 3 + i) * .0014, .008 + phase * Math.max(.01, height - .012), Math.sin(angle) * r);
      scratch.scale.setScalar((.0014 + seed(i, 6) * .0022) * (.6 + phase * .6) * activity);
      scratch.updateMatrix(); mesh.current.setMatrixAt(i, scratch.matrix);
    }
    mesh.current.instanceMatrix.needsUpdate = true;
    if (ripple.current) {
      const phase = (time * 1.7) % 1;
      ripple.current.scale.setScalar(.1 + phase * .9);
      (ripple.current.material as THREE.MeshBasicMaterial).opacity = (1 - phase) * activity * .35;
    }
  });
  return <group>
    <instancedMesh ref={mesh} args={[undefined, undefined, count]} frustumCulled={false}>
      <sphereGeometry args={[1, 10, 7]}/><meshPhysicalMaterial color="#cbe9f0" transparent opacity={.34} roughness={.08} metalness={.02} clearcoat={1} depthWrite={false}/>
    </instancedMesh>
    <mesh ref={ripple} position={[0, height, 0]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[radius * .67, radius * .71, 32]}/><meshBasicMaterial color="#a4c6ce" transparent opacity={0} side={THREE.DoubleSide} depthWrite={false}/></mesh>
  </group>;
}

function Sediment({ channel, timeline, radius, height }: { channel: VisualChannel; timeline: Timeline; radius: number; height: number }) {
  const mesh = useRef<THREE.InstancedMesh>(null), cake = useRef<THREE.Mesh>(null);
  const count = countFor(channel) + 30;
  useFrame(() => {
    if (!mesh.current) return;
    const elapsed = timeline.current;
    for (let i = 0; i < count; i++) {
      const progress = Math.min(1, elapsed / (channel.durationMs * (.3 + seed(i, 2) * .7)));
      const angle = seed(i, 3) * Math.PI * 2, r = Math.sqrt(seed(i, 4)) * radius * .87;
      scratch.position.set(Math.cos(angle) * r + Math.sin(i + progress * 5) * .002 * (1 - progress), .009 + (height - .018) * seed(i, 5) * (1 - progress), Math.sin(angle) * r);
      scratch.scale.set(.0018 + seed(i, 6) * .0015, .0007, .0012 + seed(i, 7) * .001);
      scratch.rotation.set(i * .31, i * 1.2, i * .27); scratch.updateMatrix(); mesh.current.setMatrixAt(i, scratch.matrix);
    }
    mesh.current.instanceMatrix.needsUpdate = true;
    if (cake.current) {
      cake.current.scale.y = Math.max(.01, Math.min(1, elapsed / channel.durationMs));
      (cake.current.material as THREE.MeshStandardMaterial).opacity = Math.min(.9, elapsed / 1000);
    }
  });
  return <group>
    <instancedMesh ref={mesh} args={[undefined, undefined, count]} frustumCulled={false}><icosahedronGeometry args={[1, 0]}/><meshStandardMaterial color={channel.color} roughness={.8}/></instancedMesh>
    <mesh ref={cake} position={[0, .006, 0]}><cylinderGeometry args={[radius * .88, radius * .9, .009, 32]}/><meshStandardMaterial color={channel.color} roughness={.85} transparent opacity={0}/></mesh>
  </group>;
}

const cloudVertex = `
  attribute vec3 aSeed;
  uniform float uTime, uActivity, uSurface, uRadius, uViewport;
  varying float vOpacity, vSeed;
  void main() {
    float phase = fract(uTime / (2.1 + aSeed.z) + aSeed.x);
    float angle = aSeed.y * 6.28318;
    float spread = uRadius * .3 + phase * .055;
    vec3 p = vec3(cos(angle) * spread + sin(uTime * 1.7 + angle) * phase * .025, uSurface + phase * .48, sin(angle) * spread);
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = clamp((.025 + phase * .13) * uViewport / max(.1, -mv.z), 1., 160.);
    vOpacity = sin(phase * 3.14159) * uActivity * .3;
    vSeed = aSeed.y;
  }`;
const cloudFragment = `
  uniform vec3 uColor;
  varying float vOpacity, vSeed;
  void main() {
    vec2 p = gl_PointCoord * 2. - 1.;
    float r = length(p);
    float edge = 1. - smoothstep(.1, 1., r);
    float billow = .75 + .25 * sin(p.x * 8. + vSeed * 6.) * sin(p.y * 7. + vSeed);
    float a = edge * edge * billow * vOpacity;
    if (a < .002) discard;
    gl_FragColor = vec4(uColor, a);
  }`;

function Plume({ channel, timeline, radius, height }: { channel: VisualChannel; timeline: Timeline; radius: number; height: number }) {
  const material = useRef<THREE.ShaderMaterial>(null);
  const geometry = useMemo(() => {
    const result = new THREE.BufferGeometry(), count = countFor(channel);
    result.setAttribute("position", new THREE.BufferAttribute(new Float32Array(count * 3), 3));
    result.setAttribute("aSeed", new THREE.BufferAttribute(Float32Array.from({length: count * 3}, (_, i) => seed(i, 7)), 3));
    return result;
  }, [channel]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  const uniforms = useMemo(() => ({ uTime: {value: 0}, uActivity: {value: 0}, uSurface: {value: Math.max(height, .18)}, uRadius: {value: radius}, uViewport: {value: 600}, uColor: {value: new THREE.Color(channel.color)} }), [channel, radius, height]);
  useFrame(({gl}) => {
    if (!material.current) return;
    material.current.uniforms.uTime.value = timeline.current / 1000;
    material.current.uniforms.uActivity.value = channelActivity(channel, timeline.current);
    material.current.uniforms.uViewport.value = gl.domElement.height * .65;
  });
  return <points geometry={geometry} frustumCulled={false}><shaderMaterial ref={material} uniforms={uniforms} vertexShader={cloudVertex} fragmentShader={cloudFragment} transparent depthWrite={false} toneMapped={false}/></points>;
}

const flameFragment = `
  uniform float uTime, uActivity;
  uniform vec3 uColor;
  varying vec2 vUv;
  void main() {
    vec2 p = vUv;
    float sway = sin(p.y * 11. - uTime * 7.) * .06 * p.y + sin(p.y * 23. + uTime * 11.) * .025;
    float x = abs(p.x - .5 + sway);
    float width = .38 * pow(max(.0, 1. - p.y), .75);
    float edge = 1. - smoothstep(width * .35, width, x);
    float rise = smoothstep(.0, .08, p.y) * (1. - smoothstep(.7, 1., p.y));
    float flicker = .83 + .17 * sin(p.y * 18. - uTime * 15.);
    float core = (1. - smoothstep(.0, .1, x)) * (1. - smoothstep(.1, .55, p.y));
    vec3 color = mix(uColor, vec3(.9, .96, 1.), core * .9);
    float alpha = edge * rise * flicker * uActivity * .88;
    if(alpha < .003) discard;
    gl_FragColor = vec4(color, alpha);
  }`;
const planeVertex = `varying vec2 vUv; void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;

function Flame({ channel, timeline, height }: { channel: VisualChannel; timeline: Timeline; height: number }) {
  const mesh = useRef<THREE.Mesh>(null), material = useRef<THREE.ShaderMaterial>(null), light = useRef<THREE.PointLight>(null);
  const h = channel.intensity === "high" ? .3 : .2;
  const uniforms = useMemo(() => ({uTime:{value:0},uActivity:{value:0},uColor:{value:new THREE.Color(channel.color)}}), [channel]);
  useFrame(({camera}) => {
    const activity = channelActivity(channel, timeline.current), time = timeline.current / 1000;
    if(mesh.current) mesh.current.quaternion.copy(camera.quaternion);
    if(material.current) {material.current.uniforms.uTime.value=time;material.current.uniforms.uActivity.value=activity;}
    if(light.current) light.current.intensity = activity * (.35 + Math.sin(time * 21) * .04);
  });
  return <group>
    <mesh ref={mesh} position={[0, Math.max(.04, height) + h / 2, 0]} renderOrder={2}><planeGeometry args={[.17, h]}/><shaderMaterial ref={material} uniforms={uniforms} vertexShader={planeVertex} fragmentShader={flameFragment} side={THREE.DoubleSide} transparent depthWrite={false} toneMapped={false}/></mesh>
    <pointLight ref={light} position={[0, height + .06, 0]} color={channel.color} intensity={0} distance={1.5} decay={2}/>
  </group>;
}

function Sparks({channel,timeline,height}:{channel:VisualChannel;timeline:Timeline;height:number}) {
  const mesh=useRef<THREE.InstancedMesh>(null), count=countFor(channel);
  useFrame(()=>{
    if(!mesh.current)return;
    const t=Math.max(0,timeline.current-channel.delayMs)/1000, activity=channelActivity(channel,timeline.current);
    for(let i=0;i<count;i++){
      const age=(t+seed(i,2))%1.1, angle=seed(i,3)*Math.PI*2;
      const spread=.1+seed(i,4)*.18;
      scratch.position.set(Math.cos(angle)*spread*age,Math.max(.005,height+age*(.35+seed(i,5)*.4)-.8*age*age),Math.sin(angle)*spread*age);
      scratch.rotation.set(0,0,0);scratch.scale.setScalar(.0014*activity*(1-age/1.1));scratch.updateMatrix();mesh.current.setMatrixAt(i,scratch.matrix);
    }
    mesh.current.instanceMatrix.needsUpdate=true;
  });
  return <instancedMesh ref={mesh} args={[undefined,undefined,count]} frustumCulled={false}><sphereGeometry args={[1,5,4]}/><meshBasicMaterial color={channel.color} toneMapped={false}/></instancedMesh>;
}

function PressurePulse({channel,timeline,height}:{channel:VisualChannel;timeline:Timeline;height:number}) {
  const mesh=useRef<THREE.Mesh>(null);
  useFrame(()=>{
    if(!mesh.current)return;
    const age=Math.max(0,timeline.current-channel.delayMs), progress=Math.min(1,age/channel.durationMs);
    mesh.current.scale.setScalar(.02+progress*.35);
    (mesh.current.material as THREE.MeshBasicMaterial).opacity=channelActivity(channel,timeline.current)*.35;
  });
  return <mesh ref={mesh} rotation={[-Math.PI/2,0,0]} position={[0,height+.015,0]}><ringGeometry args={[.9,1,40]}/><meshBasicMaterial color="#bbcfd4" transparent opacity={0} side={THREE.DoubleSide} depthWrite={false}/></mesh>;
}

function LocalLight({channel,timeline,height}:{channel:VisualChannel;timeline:Timeline;height:number}) {
  const light=useRef<THREE.PointLight>(null);
  useFrame(()=>{if(light.current)light.current.intensity=channelActivity(channel,timeline.current)*.8;});
  return <pointLight ref={light} position={[0,height+.04,0]} color="#f5f5e8" intensity={0} distance={.9} decay={2}/>;
}

function DissolvingSolid({channel,timeline,radius}:{channel:VisualChannel;timeline:Timeline;radius:number}) {
  const mesh=useRef<THREE.InstancedMesh>(null);
  useFrame(()=>{
    if(!mesh.current)return;
    const remaining=Math.max(0,1-timeline.current/channel.durationMs);
    for(let i=0;i<14;i++){
      const angle=seed(i,2)*Math.PI*2,r=radius*.5*Math.sqrt(seed(i,3));
      scratch.position.set(Math.cos(angle)*r,.014,Math.sin(angle)*r);
      scratch.rotation.set(i*.5,i*.2,i*.8);scratch.scale.setScalar((.004+seed(i,4)*.003)*remaining);scratch.updateMatrix();mesh.current.setMatrixAt(i,scratch.matrix);
    }
    mesh.current.instanceMatrix.needsUpdate=true;
  });
  return <instancedMesh ref={mesh} args={[undefined,undefined,14]} frustumCulled={false}><icosahedronGeometry args={[1,0]}/><meshStandardMaterial color={channel.color} roughness={.5} metalness={.25}/></instancedMesh>;
}

export default function Lab3DReactionEffects({reaction,position,active,vesselRadius=.072,liquidHeight=.115}:Props) {
  const plan=useMemo(()=>reactionPresentation(reaction),[reaction]), timeline=useRef(0), start=useRef(performance.now());
  const [reduced,setReduced]=useState(false);
  useEffect(()=>{const media=window.matchMedia("(prefers-reduced-motion: reduce)");const update=()=>setReduced(media.matches);update();media.addEventListener("change",update);return()=>media.removeEventListener("change",update);},[]);
  useEffect(()=>{
    start.current=performance.now();timeline.current=0;
    if(active&&plan.sound&&!reduced)playLabSound(plan.sound);
  },[reaction,active,plan,reduced]);
  useFrame(()=>{timeline.current=reduced?plan.durationMs+1000:Math.min(performance.now()-start.current,plan.durationMs+1000);});
  if(!active||!reaction||!plan.channels.length)return null;
  const height=Math.max(.028,liquidHeight), radius=Math.max(.015,vesselRadius);
  return <group position={position} name="reaction-observation-effects">
    {plan.channels.map((channel,index)=>{
      const common={channel,timeline,radius,height};
      switch(channel.kind){
        case "bubbles":return <Bubbles key={index} {...common}/>;
        case "precipitate":return <Sediment key={index} {...common}/>;
        case "plume":return <Plume key={index} {...common}/>;
        case "flame":return <Flame key={index} {...common}/>;
        case "sparks":return <Sparks key={index} {...common}/>;
        case "burst":return <PressurePulse key={index} {...common}/>;
        case "flash":return <LocalLight key={index} {...common}/>;
        case "dissolve":return <DissolvingSolid key={index} {...common}/>;
        default:return null;
      }
    })}
  </group>;
}
