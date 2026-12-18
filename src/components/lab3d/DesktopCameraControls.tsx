"use client";
import { useEffect } from "react";
import { useThree } from "@react-three/fiber";
import { Spherical, Vector3, MathUtils } from "three";
import { desktopLabCommand } from "@/lib/desktopLabControls";

/** Native keys are limited to the focused viewport, never search boxes or dialogs. */
export default function DesktopCameraControls({enabled=true,allowRotate=true,onStart}:{enabled?:boolean;allowRotate?:boolean;onStart?:()=>void}) {
  const {camera,gl,controls}=useThree();
  useEffect(()=>{
    const viewport=gl.domElement.closest<HTMLElement>("[data-keyboard-workspace]");
    if(!viewport||!controls||!enabled)return;
    const orbit=controls as unknown as {target:Vector3;update:()=>void;minDistance:number;maxDistance:number;minPolarAngle:number;maxPolarAngle:number;minAzimuthAngle:number;maxAzimuthAngle:number};
    if(!orbit.target||!orbit.update)return;
    const key=(event:KeyboardEvent)=>{
      if(document.activeElement!==viewport&&document.activeElement!==gl.domElement)return;
      const command=desktopLabCommand(event,{modalOpen:Boolean(document.querySelector('dialog[open],[role="dialog"][aria-modal="true"]'))});
      if(command?.type!=="camera")return;
      if(!allowRotate&&command.action.startsWith("orbit"))return;
      event.preventDefault();event.stopPropagation();onStart?.();
      const pose=new Spherical().setFromVector3(camera.position.clone().sub(orbit.target));
      const angle=event.shiftKey ? .035 : .12;
      if(command.action==="orbit-left")pose.theta-=angle;
      if(command.action==="orbit-right")pose.theta+=angle;
      if(command.action==="orbit-up")pose.phi-=angle;
      if(command.action==="orbit-down")pose.phi+=angle;
      if(command.action==="zoom-in")pose.radius*=.9;
      if(command.action==="zoom-out")pose.radius*=1.1;
      pose.theta=MathUtils.clamp(pose.theta,orbit.minAzimuthAngle??-Infinity,orbit.maxAzimuthAngle??Infinity);
      pose.phi=MathUtils.clamp(pose.phi,Math.max(.01,orbit.minPolarAngle||0),Math.min(Math.PI-.01,orbit.maxPolarAngle||Math.PI));
      pose.radius=MathUtils.clamp(pose.radius,orbit.minDistance||.1,orbit.maxDistance||100);
      camera.position.copy(orbit.target).add(new Vector3().setFromSpherical(pose));
      camera.lookAt(orbit.target);orbit.update();
    };
    viewport.addEventListener("keydown",key);
    return()=>viewport.removeEventListener("keydown",key);
  },[camera,controls,gl,enabled,allowRotate,onStart]);
  return null;
}
