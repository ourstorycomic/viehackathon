import { notFound } from "next/navigation";
import { getMission, missions } from "@/lib/learning";
import MissionScreen from "@/components/bond/MissionScreen";
export function generateStaticParams() {
  return missions.map((m) => ({ missionId: m.id }));
}
export async function generateMetadata({
  params,
}: {
  params: Promise<{ missionId: string }>;
}) {
  const { missionId } = await params;
  return { title: getMission(missionId)?.title.en || "Mission not found" };
}
export default async function MissionPage({
  params,
}: {
  params: Promise<{ missionId: string }>;
}) {
  const { missionId } = await params;
  const mission = getMission(missionId);
  if (!mission) notFound();
  return <MissionScreen key={mission.id} mission={mission} />;
}
