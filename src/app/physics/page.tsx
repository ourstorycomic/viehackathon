import type { Metadata } from "next";
import Physics2DPage from "./components/Physics2DPage";
import { physics2DLesson } from "@/lib/physics2dCatalog";

export const metadata: Metadata = {
  title: "20 bài thực hành Vật lý 2D",
  description:
    "Mô phỏng tương tác Cơ học, Dao động–Sóng, Điện học, Quang học, Nhiệt học và Chất lưu. Có quy trình khảo sát, đồ thị và sổ số liệu.",
};

export default function PhysicsPage({
  searchParams,
}: {
  searchParams: { mode?: string | string[] };
}) {
  const mode = typeof searchParams.mode === "string" ? searchParams.mode : null;
  return <Physics2DPage initialId={physics2DLesson(mode)?.id ?? null} />;
}
