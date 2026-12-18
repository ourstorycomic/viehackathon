// ─── Validate ma trận phản ứng hóa học ───
// Chạy: npm run validate
// Kiểm tra: mọi product ID phải tồn tại trong kho hóa chất; mọi reaction có effects hợp lệ;
// getHeatingReaction trả về products hợp lệ; mọi thí nghiệm mẫu dùng hóa chất tồn tại.

import { chemicals, Chemical } from "../src/lib/chemicals";
import {
  getReaction,
  getHeatingReaction,
  ReactionResult,
} from "../src/lib/reactions";
import { experiments } from "../src/lib/experiments";
import { biologyResources } from "../src/lib/experimentResources";
import { existsSync } from "node:fs";
import { resolve } from "node:path";

const knownIds = new Set(chemicals.map((c) => c.id));
const errors: string[] = [];
let reactionsChecked = 0;

function checkProducts(products: string[], context: string) {
  for (const p of products) {
    if (!knownIds.has(p)) {
      errors.push(
        `[${context}] Sản phẩm "${p}" KHÔNG tồn tại trong kho hóa chất.`,
      );
    }
  }
}

function checkEffects(result: ReactionResult, context: string) {
  if (!Array.isArray(result.effects)) {
    errors.push(`[${context}] Danh sách effects không hợp lệ.`);
    return;
  }
  if (result.type === "none") {
    if (result.effects.length)
      errors.push(
        `[${context}] Không phản ứng/chưa đủ điều kiện không được có hiệu ứng vật lý.`,
      );
    return;
  }
  if (result.effects.length === 0) {
    errors.push(`[${context}] Phản ứng không có effects.`);
    return;
  }
  const validTypes = [
    "bubbles",
    "color_change",
    "precipitate",
    "smoke",
    "flame",
    "flash",
  "burst",
    "dissolve",
    "sparkle",
  ];
  for (const e of result.effects) {
    if (!validTypes.includes(e.type)) {
      errors.push(`[${context}] Effect type không hợp lệ: "${e.type}".`);
    }
    if (typeof e.duration !== "number" || e.duration <= 0) {
      errors.push(`[${context}] Effect duration không hợp lệ: ${e.duration}.`);
    }
  }
}

// ─── Ma trận phản ứng: mọi cặp hóa chất ───
for (const a of chemicals) {
  for (const b of chemicals) {
    if (a.id === b.id) continue;
    for (const condition of [
      {},
      { heated: true },
      { concentrated: true },
      { heated: true, concentrated: true },
      { ignited: true },
    ]) {
      const result = getReaction(a, b, condition);
      reactionsChecked++;
      if (result) {
        const context = `${a.id} + ${b.id} ${JSON.stringify(condition)}`;
        checkProducts(result.products, context);
        checkEffects(result, context);
      }
    }
  }
}

// ─── Phản ứng khi đốt nóng ───
for (const c of chemicals) {
  const result = getHeatingReaction(c);
  if (result) {
    checkProducts(result.products, `đốt nóng ${c.id}`);
    checkEffects(result, `đốt nóng ${c.id}`);
  }
}

// ─── Thí nghiệm mẫu ───
for (const exp of experiments) {
  for (const id of exp.chemicalIds) {
    const known =
      exp.subject === "biology" ? id in biologyResources : knownIds.has(id);
    if (!known) {
      errors.push(
        `[Thí nghiệm "${exp.name}"] Tài nguyên "${id}" KHÔNG tồn tại.`,
      );
    }
  }
  exp.quiz.forEach((question, index) => {
    if (
      !question.question.trim() ||
      question.options.length < 2 ||
      !Number.isInteger(question.correctIndex) ||
      question.correctIndex < 0 ||
      question.correctIndex >= question.options.length
    ) {
      errors.push(`[${exp.name}] Câu hỏi ${index + 1} không hợp lệ.`);
    }
  });
}
for (const resource of Object.values(biologyResources)) {
  if (resource.asset && !existsSync(resolve("public", resource.asset.slice(1))))
    errors.push(`Thiếu mô hình ${resource.asset}.`);
}

// ─── Kết quả ───
if (errors.length > 0) {
  console.error(
    `\n❌ VALIDATE THẤT BẠI — ${errors.length} lỗi (đã kiểm tra ${reactionsChecked} cặp phản ứng):\n`,
  );
  for (const err of errors) console.error(`   • ${err}`);
  console.error("");
  process.exit(1);
}

console.log(
  `\n✅ VALIDATE THÀNH CÔNG — ${reactionsChecked} cặp phản ứng, ${chemicals.length} mục hóa chất/dụng cụ, ${experiments.length} thí nghiệm mẫu.\n`,
);
