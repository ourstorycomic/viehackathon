import { LearningProvider } from "@/components/bond/LearningProvider";
import StudioShell from "@/components/bond/StudioShell";
import "../bond.css";
import "./studio.css";
export default function LearningLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <LearningProvider>
      <StudioShell>{children}</StudioShell>
    </LearningProvider>
  );
}
