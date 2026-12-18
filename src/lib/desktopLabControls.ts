import { keepVesselAboveTable, WORKBENCH_SURFACE_Y } from "./handWorkbench";

export type DesktopVesselCommand = "left" | "right" | "forward" | "back" | "raise" | "lower" | "tilt-left" | "tilt-right" | "level" | "place";
export type DesktopCameraCommand = "orbit-left" | "orbit-right" | "orbit-up" | "orbit-down" | "zoom-in" | "zoom-out";
export type DesktopLabCommand = { type: "vessel"; action: DesktopVesselCommand } | { type: "camera"; action: DesktopCameraCommand } | { type: "select"; index: 0 | 1 } | { type: "pour" | "cabinet" | "home" };
export interface DesktopPose { position: [number, number, number]; tilt: number; pitch: number; }
export interface DesktopObstacle { position: [number, number, number]; height: number; radius?: number; }

export function desktopLabCommand(event: {key: string; ctrlKey?: boolean; metaKey?: boolean; altKey?: boolean}, context: {typing?: boolean; modalOpen?: boolean; inWorkspace?: boolean} = {}): DesktopLabCommand | null {
  if (context.typing || context.modalOpen || context.inWorkspace === false || event.ctrlKey || event.metaKey || event.altKey) return null;
  const key = event.key.toLowerCase();
  const vessel: Record<string, DesktopVesselCommand> = {arrowleft:"left",arrowright:"right",arrowup:"forward",arrowdown:"back",pageup:"raise",pagedown:"lower",q:"tilt-left",e:"tilt-right",r:"level","0":"place"};
  if (vessel[key]) return {type:"vessel",action:vessel[key]};
  const camera: Record<string, DesktopCameraCommand> = {a:"orbit-left",d:"orbit-right",w:"orbit-up",s:"orbit-down","+":"zoom-in","=":"zoom-in","-":"zoom-out","_":"zoom-out"};
  if (camera[key]) return {type:"camera",action:camera[key]};
  if (key === "1" || key === "2") return {type:"select",index:key === "1" ? 0 : 1};
  if (key === "p") return {type:"pour"};
  if (key === "c") return {type:"cabinet"};
  if (key === "home" || key === "h") return {type:"home"};
  return null;
}

const clamp = (value: number, minimum: number, maximum: number) => Math.min(maximum, Math.max(minimum, value));
export function constrainDesktopPose(pose: DesktopPose, height = .28, obstacles: DesktopObstacle[] = []): DesktopPose {
  if (![...pose.position,pose.tilt,pose.pitch,height].every(Number.isFinite)) throw new Error("Invalid apparatus pose");
  const tilt=clamp(pose.tilt,-Math.PI*.47,Math.PI*.47), pitch=clamp(pose.pitch,-Math.PI*.35,Math.PI*.35);
  let position: [number,number,number]=[clamp(pose.position[0],-.85,.85),clamp(pose.position[1],WORKBENCH_SURFACE_Y+.002,.68),clamp(pose.position[2],.015,.74)];
  position=keepVesselAboveTable(position,tilt,pitch,height);
  for(const other of obstacles){
    if(position[1] >= other.position[1]+other.height+.025 || position[1]+height+.025 <= other.position[1]) continue;
    const dx=position[0]-other.position[0],dz=position[2]-other.position[2],distance=Math.hypot(dx,dz),separation=.095+(other.radius||.09)+.015;
    if(distance<separation){
      const x=distance>.0001?dx/distance:(other.position[0]>=0?-1:1),z=distance>.0001?dz/distance:0;
      position[0]=clamp(other.position[0]+x*separation,-.85,.85);position[2]=clamp(other.position[2]+z*separation,.015,.74);
    }
  }
  return {position,tilt,pitch};
}

export function stepDesktopPose(pose: DesktopPose, action: DesktopVesselCommand, height=.28, obstacles: DesktopObstacle[]=[], fine=false): DesktopPose {
  const position=[...pose.position] as [number,number,number];
  let tilt=pose.tilt,pitch=pose.pitch;
  const distance=fine ? .006 : .025,angle=(fine?2:7)*Math.PI/180;
  if(action==="left")position[0]-=distance;
  if(action==="right")position[0]+=distance;
  if(action==="forward")position[2]-=distance;
  if(action==="back")position[2]+=distance;
  if(action==="raise")position[1]+=distance;
  if(action==="lower")position[1]-=distance;
  if(action==="tilt-left")tilt+=angle;
  if(action==="tilt-right")tilt-=angle;
  if(action==="level"||action==="place"){tilt=0;pitch=0;}
  if(action==="place")position[1]=WORKBENCH_SURFACE_Y+.002;
  return constrainDesktopPose({position,tilt,pitch},height,obstacles);
}

export function listNavigationIndex(key:string,index:number,count:number,pageSize:number):number|null {
  if(count<=0)return null;
  const last=count-1,page=Math.max(1,Math.floor(pageSize));
  index=Math.max(-1,Math.min(last,index));
  if(key==="ArrowDown")return Math.min(last,index<0?0:index+1);
  if(key==="ArrowUp")return index<0?last:Math.max(0,index-1);
  if(key==="Home")return 0;
  if(key==="End")return last;
  if(key==="PageDown")return Math.min(last,Math.max(0,index)+page);
  if(key==="PageUp")return Math.max(0,Math.max(0,index)-page);
  return null;
}
