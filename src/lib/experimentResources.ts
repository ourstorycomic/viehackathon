/** Non-chemical resources used by biology lessons; these are models and tools, not reagents. */
export const biologyResources: Record<
  string,
  { name: string; kind: "model" | "tool"; asset?: string }
> = {
  microscope: { name: "Kính hiển vi", kind: "tool" },
  "plant-cell-slice": { name: "Mô hình tế bào thực vật", kind: "model" },
  "staining-solution": { name: "Lớp màu phân biệt bào quan", kind: "tool" },
  "atlas-male": { name: "Atlas cơ thể nam", kind: "model" },
  "atlas-female": { name: "Atlas cơ thể nữ", kind: "model" },
  "layer-isolator": { name: "Công cụ tách lớp giải phẫu", kind: "tool" },
  "heart-model": {
    name: "Mô hình tim",
    kind: "model",
    asset: "/models/heart.glb",
  },
  "flow-tracer": { name: "Chỉ dẫn dòng tuần hoàn", kind: "tool" },
  stethoscope: { name: "Hướng dẫn khảo sát nhịp tim", kind: "tool" },
  "lungs-model": {
    name: "Mô hình phổi",
    kind: "model",
    asset: "/models/lungs.glb",
  },
  "liver-pancreas": { name: "Mô hình gan và tụy", kind: "model" },
  "intestine-model": { name: "Mô hình ruột", kind: "model" },
};
