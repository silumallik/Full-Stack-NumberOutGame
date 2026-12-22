import Link from "next/link";
import Workspace from "@/components/Workspace";
import MotionCard from "@/components/MotionCard";
import { ArrowDown, ArrowRight, CircleHelp, ShieldCheck, Sparkles, Star, Trophy, UsersRound, Zap } from "lucide-react";

const payouts = [
  { position: "01", label: "First pick", multiplier: "4×", note: "Big call, bigger win", color: "bg-blue" },
  { position: "02", label: "Second pick", multiplier: "2×", note: "Still a solid hit", color: "bg-sun" },
  { position: "03", label: "Third pick", multiplier: "1×", note: "Your points back", color: "bg-lime" },
];

export default function HomePage() {
  return <main id="top">
    <section className="hero-wrap">
      <div className="hero-copy">
        <div className="hero-kicker"><span className="kicker-star">✳</span> THE NUMBER GAME FOR YOUR GROUP CHAT</div>
        <h1>Pick three.<br /><span>Watch one.</span></h1>
        <p className="hero-description">Call your numbers, bring your people, and see if luck shows up. The game moves in real time. The points stay pretend.</p>
        <div className="hero-actions"><Link href="#rooms" className="btn btn-blue">Find your room <ArrowRight size={18} /></Link><Link href="#how-to-play" className="text-link">How it works <ArrowDown size={16} /></Link></div>
        <div className="hero-proof"><div className="avatar-stack"><span>R</span><span>M</span><span>A</span><span>+</span></div><span>Built for friends, not finance.</span><span className="proof-divider" /><span className="virtual-badge"><ShieldCheck size={13} /> VIRTUAL POINTS ONLY</span></div>
      </div>
      <div className="hero-art" aria-label="A preview of the number selection game">
        <div className="floating-note note-blue"><Sparkles size={15} /> REAL-TIME PLAY · VIRTUAL POINTS</div>
        <MotionCard className="game-preview card-shell">
          <div className="preview-top"><span className="mini-brand"><span className="brand-mark small"><Zap size={13} /></span> NUMBEROUT</span><span className="live-pill"><i /> PICK PREVIEW</span></div>
          <div className="preview-round"><span className="eyebrow">MAKE YOUR CALL</span><span className="round-chip">PICK 3 OF 10</span></div>
          <div className="preview-numbers">{Array.from({ length: 10 }, (_, number) => <span key={number} className={number === 3 || number === 6 || number === 9 ? "number-tile chosen" : "number-tile"}>{number}</span>)}</div>
          <div className="preview-foot"><span>YOUR THREE PICKS</span><div className="chosen-list"><b>3</b><b>6</b><b>9</b></div></div>
          <div className="preview-button">LOCK MY PICKS <span>↗</span></div>
        </MotionCard>
        <div className="floating-note note-yellow"><Trophy size={16} /> 4× on your first pick</div>
        <div className="art-sticker">LUCK<br />LOVES<br />A CROWD</div>
      </div>
      <a href="#how-to-play" className="scroll-cue"><span /> SCROLL TO PLAY</a>
    </section>

    <section className="how-section" id="how-to-play">
      <div className="how-intro"><p className="eyebrow">ONE ROOM. ONE NUMBER. ALL THE DRAMA.</p><h2>Simple to play.<br /><span>Fun to watch.</span></h2><p className="muted">A host runs the round. Everyone else picks their numbers and waits for the reveal.</p></div>
      <div className="steps-grid">
        <article className="step-card"><span className="step-index">01 / JOIN</span><div className="step-icon blue-icon"><UsersRound /></div><h3>Get in the room</h3><p>Pick an open room, choose your virtual bet and ask the host for a seat.</p><div className="step-bottom"><span>HOST APPROVES YOU</span><span>↗</span></div></article>
        <article className="step-card step-card-yellow"><span className="step-index">02 / PICK</span><div className="step-icon yellow-icon"><Star /></div><h3>Call your three</h3><p>Choose three different numbers from 0 to 9. Change them until the host locks in.</p><div className="step-bottom"><span>NO TAKEBACKS AFTER LOCK</span><span>↗</span></div></article>
        <article className="step-card"><span className="step-index">03 / REVEAL</span><div className="step-icon lime-icon"><Trophy /></div><h3>Watch one drop</h3><p>The host draws one number. Your position sets the multiplier if it hits.</p><div className="step-bottom"><span>LUCK, MEET MATH</span><span>↗</span></div></article>
      </div>
    </section>

    <section className="payout-section">
      <div className="payout-heading"><div><p className="eyebrow">THREE SPOTS TO HIT</p><h2>Your picks have a pecking order.</h2></div><p className="muted">Same number. Different spot. Different payout.<br />All points are virtual and have no cash value.</p></div>
      <div className="payout-grid">{payouts.map((item) => <article className={`payout-card ${item.color}`} key={item.position}><div className="payout-card-top"><span>POSITION {item.position}</span><span>✳</span></div><div className="payout-multiple">{item.multiplier}</div><div className="payout-label">{item.label}</div><div className="payout-note">{item.note}</div></article>)}<article className="payout-example"><span className="example-tag"><CircleHelp size={13} /> QUICK MATH</span><p>Bet <strong>100</strong>, hit your second pick?</p><div className="example-equation"><span>100</span><b>×</b><span>2</span><b>=</b><strong>200 pts</strong></div><p className="micro-copy">That’s 200 virtual points back. Net +100.</p></article></div>
    </section>

    <section className="lobby-section" id="rooms"><div className="lobby-topline"><span>FIND YOUR PEOPLE</span><span>✳</span></div><Workspace /></section>
    <footer className="site-footer"><Link href="/" className="brand"><span className="brand-mark"><Zap size={17} /></span><span>NUMBER<span className="brand-out">OUT</span><sup>®</sup></span></Link><span>Good calls. Good company. Virtual points only.</span><a href="#">BACK TO TOP ↑</a></footer>
  </main>;
}
