import Link from "next/link";
import { Home } from "lucide-react";
import Brand from "./Brand";
import "@/app/bond.css";
import "./WorkspaceHeader.css";

export default function WorkspaceHeader({ section }: { section: string }) {
  return (
    <header className="workspace-header">
      <div className="workspace-identity">
        <Brand />
        <span className="workspace-section">{section}</span>
      </div>
      <nav className="workspace-links" aria-label="Workspace navigation">
        <Link href="/" className="workspace-home">
          <Home size={16} aria-hidden="true" />
          Home
        </Link>
        <Link href="/learn">Lessons</Link>
        <Link href="/learn/notebook">Notebook</Link>
      </nav>
    </header>
  );
}
