"use client";

import { Show, SignInButton } from "@clerk/nextjs";
import { useAuthEnabled } from "@/components/AuthProvider";
import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, DoorOpen, LoaderCircle, Plus, Radio, UsersRound } from "lucide-react";

async function readApiResponse(response, operation) {
  const raw = await response.text();
  let data;
  try { data = raw ? JSON.parse(raw) : null; } catch { data = null; }
  if (!data || typeof data !== "object") {
    const finalPath = new URL(response.url).pathname;
    if (response.redirected || finalPath.startsWith("/sign-in")) {
      throw new Error("Your sign-in session expired. Sign in again, then retry.");
    }
    throw new Error(`${operation} returned an empty or non-JSON response (HTTP ${response.status}). Check the server terminal and restart the app.`);
  }
  return data;
}

function RoomDirectory() {
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [showCreate, setShowCreate] = useState(false);

  async function loadRooms() {
    setLoading(true); setError("");
    try {
      const response = await fetch("/api/rooms", { cache: "no-store" });
      const data = await readApiResponse(response, "Room list");
      if (!response.ok) throw new Error(data.error || "Could not load rooms");
      setRooms(data.rooms || []);
    } catch (err) { setError(err.message); }
    finally { setLoading(false); }
  }
  useEffect(() => { void loadRooms(); }, []);

  async function createRoom(event) {
    event.preventDefault(); setBusy(true); setError("");
    try {
      const response = await fetch("/api/rooms", { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password }) });
      const data = await readApiResponse(response, "Room creation");
      if (!response.ok) throw new Error(data.error || "Could not create room");
      window.location.assign(`/room/${data.room.roomId}`);
    } catch (err) { setError(err.message); setBusy(false); }
  }

  return <section className="workspace-section">
    <div className="section-heading">
      <div><p className="eyebrow">YOUR GAME LOBBY <span className="eyebrow-dot" /></p><h2>Pick a room. Make a call.</h2><p className="muted">Join the action or spin up a room and bring your crew in.</p></div>
      <button onClick={() => { setShowCreate(true); setError(""); }} className="btn btn-yellow"><Plus size={17} /> Create a room</button>
    </div>
    {error && <p className="error-banner">{error}</p>}
    {loading ? <div className="loading-box"><LoaderCircle className="spin" size={22} /> Finding open rooms…</div> : rooms.length === 0 ? <div className="empty-state"><div className="empty-icon"><DoorOpen /></div><h3>No rooms yet</h3><p>Be the first to start a round. Your friends can join with the room link.</p><button className="btn btn-blue" onClick={() => setShowCreate(true)}><Plus size={17} /> Create the first room</button></div> :
      <div className="room-grid">{rooms.map((room) => <article className="room-card" key={room.roomId}>
        <div className="room-card-top"><span className={`status-pill ${room.gameStatus === "OPEN" ? "status-open" : "status-locked"}`}><span />{room.gameStatus === "OPEN" ? "OPEN" : room.gameStatus}</span><span className="round-tag">ROUND {room.currentRound}</span></div>
        <h3 className="room-card-id">{room.roomId}</h3>
        <p className="muted text-sm">Hosted by <strong className="text-ink">{room.adminName}</strong></p>
        <div className="room-card-meta"><span><UsersRound size={15} /> {room.playerCount} {room.playerCount === 1 ? "player" : "players"}</span>{room.isAdmin ? <span className="host-tag">YOUR ROOM</span> : null}</div>
        <Link className="room-enter" href={`/room/${room.roomId}`}>{room.isAdmin ? "Open dashboard" : room.isMember ? "Rejoin room" : room.requestPending ? "View request" : "View room"}<ArrowUpRight size={17} /></Link>
      </article>)}</div>}

    {showCreate && <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setShowCreate(false); }}>
      <form className="modal-card" onSubmit={createRoom}>
        <button className="modal-close" type="button" onClick={() => setShowCreate(false)} aria-label="Close">×</button>
        <div className="modal-icon"><Radio size={22} /></div><p className="eyebrow">HOST A ROOM</p><h3>Set up your game</h3>
        <p className="muted">Enter the room creation code to get your private admin dashboard.</p>
        <label className="field-label" htmlFor="room-code">Room creation code</label><input id="room-code" className="text-field" inputMode="numeric" type="password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Enter access code" required autoFocus />
        {error && <p className="field-error">{error}</p>}
        <button className="btn btn-blue w-full" type="submit" disabled={busy}>{busy ? <LoaderCircle className="spin" size={17} /> : <Plus size={17} />}{busy ? "Creating room…" : "Create room"}</button>
        <p className="micro-copy">Room hosts are the only admins. Share the room link with players.</p>
      </form>
    </div>}
  </section>;
}

function SignInPrompt() {
  return <div className="signin-panel"><div className="signin-shapes"><span>3</span><span>6</span><span>9</span></div><div><p className="eyebrow">YOUR NEXT GOOD CALL</p><h2>Play with your people.</h2><p className="muted">Sign in to find open rooms, request a seat, or host a round with friends.</p></div><SignInButton mode="modal"><button className="btn btn-blue">Sign in to play <ArrowRight size={17} /></button></SignInButton></div>;
}

export default function Workspace() {
  const configured = useAuthEnabled();
  if (!configured) return <div className="setup-panel"><div className="setup-symbol">!</div><h3>Authentication needs a quick setup</h3><p>Copy <code>.env.example</code> to <code>.env.local</code>, add matching Clerk keys from the same Clerk app, then restart. Room access is protected by Clerk.</p></div>;
  return <><Show when="signed-in"><RoomDirectory /></Show><Show when="signed-out"><SignInPrompt /></Show></>;
}
