"use client";
import React from "react";
import type { DesktopVesselCommand } from "@/lib/desktopLabControls";
import { WORKBENCH_SURFACE_Y } from "@/lib/handWorkbench";

export default function DesktopVesselControls({selectedId,onSelect,onCommand,disabled,phoneMode,onDesktop,onPhone,position,tilt,dragMode="move",onDragMode}:{
  selectedId:string;onSelect:(id:string)=>void;onCommand:(action:DesktopVesselCommand)=>void;disabled:boolean;phoneMode:boolean;onDesktop:()=>void;onPhone:()=>void;position:[number,number,number];tilt:number;
  dragMode?:"move"|"lift"|"tilt";onDragMode?:(mode:"move"|"lift"|"tilt")=>void;
}) {
  return <div className="desktop-vessel-controls" aria-label="Điều khiển dụng cụ bằng chuột và bàn phím">
    <div className="desktop-control-row">
      <div className="desktop-input-mode" role="group" aria-label="Cách điều khiển dụng cụ">
        <button aria-pressed={!phoneMode} disabled={disabled} onClick={onDesktop}>Chuột & bàn phím</button>
        <button aria-pressed={phoneMode} disabled={disabled} onClick={onPhone}>Điện thoại</button>
      </div>
      <div className="desktop-vessel-picker" role="group" aria-label="Dụng cụ đang điều khiển">
        <button aria-pressed={selectedId==="bottle-reagent"} disabled={disabled} onClick={()=>onSelect("bottle-reagent")}><kbd>1</kbd> Lọ hóa chất</button>
        <button aria-pressed={selectedId==="beaker-1"} disabled={disabled} onClick={()=>onSelect("beaker-1")}><kbd>2</kbd> Cốc phản ứng</button>
      </div>
      <output aria-label="Vị trí dụng cụ">Cao {(Math.max(0,position[1]-WORKBENCH_SURFACE_Y)*100).toFixed(0)} cm · Nghiêng {(tilt*180/Math.PI).toFixed(0)}°</output>
    </div>
    {onDragMode && <div className="desktop-control-row desktop-drag-mode" role="group" aria-label="Thao tác khi kéo chuột"><span>Kéo bình để:</span>{([["move","Di chuyển"],["lift","Nâng / hạ"],["tilt","Nghiêng"]] as const).map(([mode,label])=><button key={mode} aria-pressed={dragMode===mode} disabled={disabled} onClick={()=>{onDesktop();onDragMode(mode);}}>{label}</button>)}<small>{dragMode==="move"?"Kéo trái/phải để di chuyển trên bàn":dragMode==="lift"?"Kéo lên để nhấc, kéo xuống để hạ":"Kéo trái/phải để nghiêng bình"}</small></div>}
    <div className="desktop-control-row desktop-position-buttons" role="group" aria-label="Di chuyển và nghiêng dụng cụ">
      {([ ["left","←","Sang trái"], ["right","→","Sang phải"], ["forward","↑","Ra xa"], ["back","↓","Lại gần"], ["raise","Nhấc lên","Nhấc dụng cụ lên"], ["lower","Hạ xuống","Hạ dụng cụ xuống"], ["tilt-left","↶ Trái","Nghiêng dụng cụ sang trái"], ["tilt-right","Phải ↷","Nghiêng dụng cụ sang phải"], ["level","Giữ thẳng","Giữ thẳng dụng cụ"], ["place","Đặt xuống bàn","Đặt dụng cụ xuống bàn"] ] as const).map(([action,label,name])=><button key={action} aria-label={name} disabled={disabled} onClick={()=>onCommand(action)}>{label}</button>)}
      <details>
        <summary>Phím & thao tác chuột</summary>
        <div className="desktop-keyboard-help">
        <p>Nhấp vào vùng 3D để dùng phím. Kéo bình: di chuyển trên bàn; <kbd>Shift</kbd> + kéo: nhấc/hạ; <kbd>Alt</kbd> + kéo: nghiêng.</p>
        <p><kbd>1</kbd>/<kbd>2</kbd> chọn dụng cụ · <kbd>↑ ↓ ← →</kbd> di chuyển · <kbd>PageUp</kbd>/<kbd>PageDown</kbd> nhấc/hạ · <kbd>Q</kbd>/<kbd>E</kbd> nghiêng · <kbd>R</kbd> giữ thẳng · <kbd>0</kbd> đặt xuống.</p>
        <p><kbd>P</kbd> rót vào cốc · <kbd>C</kbd> mở tủ · <kbd>W A S D</kbd> xoay góc nhìn · <kbd>+</kbd>/<kbd>−</kbd> thu phóng · <kbd>Home</kbd> về bàn. Giữ <kbd>Shift</kbd> khi nhấn phím để điều chỉnh chậm.</p>
        <p>Nhấn nút Rót hoặc phím P để rót. Chỉ nghiêng bình bằng chuột/phím sẽ không tự đổ hóa chất.</p>
        </div>
      </details>
    </div>
  </div>;
}
