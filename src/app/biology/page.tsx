"use client";

import { Suspense } from "react";
import BiologyBench from "@/components/BiologyBench";
import LabHeader from "@/components/LabHeader";
import PracticeFooter from "@/components/workspace/PracticeFooter";

function LabFallback() {
  return (
    <div className="w-full h-dvh flex items-center justify-center bg-[#f7f9f4]">
      <div className="flex flex-col items-center gap-4">
        <div className="w-12 h-12 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin" />
        <p className="text-sm text-slate-600">Đang tải mô hình 3D Sinh học…</p>
      </div>
    </div>
  );
}

export default function BiologyPage() {
  return (
    <Suspense fallback={<LabFallback />}>
      <div className="relative w-full h-dvh flex flex-col bg-[#f7f9f4] text-slate-800 overflow-hidden">
        <LabHeader currentSubject="biology" />

        <div id="tour-biology-bench" className="flex-1 min-h-0 overflow-hidden">
          <BiologyBench />
        </div>
      </div>
      <PracticeFooter />
    </Suspense>
  );
}
