import "./lab.css";
import LabScreen from "./LabScreen";
import WorkspaceHeader from "@/components/bond/WorkspaceHeader";

export const metadata = { title: "Open chemistry lab" };

export default function LabPage() {
  return (
    <div className="lab-workspace">
      <WorkspaceHeader section="Open laboratory" />
      <LabScreen />
    </div>
  );
}
