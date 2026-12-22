import Link from "next/link";
import AuthControls from "@/components/AuthControls";
import { Dices } from "lucide-react";

export default function SiteHeader() {
  return <header className="site-header">
    <Link href="/" className="brand" aria-label="Numberout home">
      <span className="brand-mark"><Dices size={19} strokeWidth={2.7} /></span>
      <span>NUMBER<span className="brand-out">OUT</span><sup>®</sup></span>
    </Link>
    <nav className="header-nav"><Link href="/#how-to-play">How to play</Link><Link href="/dashboard">Rooms</Link></nav>
    <div className="flex items-center gap-2 sm:gap-3"><AuthControls /></div>
  </header>;
}
