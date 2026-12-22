import Link from "next/link";
import Workspace from "@/components/Workspace";
import { ArrowLeft } from "lucide-react";

export default function DashboardPage() {
  return <main className="dashboard-page"><Link href="/" className="back-link"><ArrowLeft size={15} /> Back to NUMBEROUT</Link><div className="dashboard-heading"><p className="eyebrow">THE LOBBY</p><h1>Rooms for the taking.</h1><p className="muted">Pick a room already in play, or start your own.</p></div><Workspace /></main>;
}
