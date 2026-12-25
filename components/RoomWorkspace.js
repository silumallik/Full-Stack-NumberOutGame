"use client";

import { SignInButton, Show, useAuth, useUser } from "@clerk/nextjs";
import { useAuthEnabled } from "@/components/AuthProvider";
import { useCallback, useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";
import Link from "next/link";
import {
  ArrowLeft, ArrowRight, Bell, Check, CheckCircle2, ChevronDown, CircleHelp, Clock3,
  Copy, Crown, DoorOpen, Expand, LoaderCircle, LockKeyhole, Maximize2, Minimize2,
  Radio, RefreshCw, ShieldCheck, Sparkles, Speaker, Trophy, UsersRound, Volume2,
  VolumeX, X, Zap,
} from "lucide-react";

function SignInRoomPrompt({ roomId }) {
  return <div className="room-signin card-shell"><div className="step-icon blue-icon"><LockKeyhole /></div><p className="eyebrow">ONE MORE THING</p><h2>Sign in to take a seat.</h2><p className="muted">Room <strong className="text-ink">{roomId.toUpperCase()}</strong> is ready when you are. You’ll need an account before asking the host to join.</p><SignInButton mode="modal"><button className="btn btn-blue">Sign in to continue <ArrowRight size={17} /></button></SignInButton><Link className="text-link" href="/">Back to home</Link></div>;
}

function SetupRoomPrompt() {
  return <div className="setup-panel room-setup"><div className="setup-symbol">!</div><h3>Authentication needs a quick setup</h3><p>Copy <code>.env.example</code> to <code>.env.local</code>, add matching Clerk keys from the same Clerk app, then restart. Room pages are protected by Clerk.</p><Link className="btn btn-quiet" href="/">Back home</Link></div>;
}

function Toast({ message, kind = "success" }) {
  if (!message) return null;
  return <div className={`toast toast-${kind}`} role="status">{kind === "error" ? <CircleHelp size={17} /> : <CheckCircle2 size={17} />}{message}</div>;
}

function PlayerAvatar({ name, src, className = "" }) {
  return <span className={`player-avatar ${className}`}>{src ? <img src={src} alt="" referrerPolicy="no-referrer" /> : name.slice(0, 1).toUpperCase()}</span>;
}

function NumbersPicker({ selectedNumbers, onToggle, disabled }) {
  return <div className="number-picker" role="group" aria-label="Choose three numbers">
    {Array.from({ length: 10 }, (_, number) => {
      const selected = selectedNumbers.includes(number);
      return <button type="button" key={number} onClick={() => onToggle(number)} disabled={disabled || (!selected && selectedNumbers.length === 3)} aria-pressed={selected} className={`number-choice ${selected ? "number-selected" : ""}`}><span>{number}</span>{selected && <Check size={14} strokeWidth={3} />}</button>;
    })}
  </div>;
}

function ResultsBoard({ round, results, players, currentPlayerId, mode, setMode, sound, setSound }) {
  const hasFinalResults = round.gameStatus === "COMPLETED" && results.length > 0;
  const rows = hasFinalResults ? results : players.map((player) => ({
    playerId: player.id,
    playerName: player.playerName,
    avatarUrl: player.avatarUrl,
    betAmount: player.betAmount,
    selectedNumbers: player.selectedNumbers || [],
    generatedNumber: round.generatedNumber,
    matchedPosition: null,
    payoutAmount: null,
    netProfit: null,
    resultStatus: null,
  }));
  const bets = rows.reduce((sum, result) => sum + result.betAmount, 0);
  const payouts = hasFinalResults ? rows.reduce((sum, result) => sum + result.payoutAmount, 0) : null;
  const roomProfit = payouts === null ? null : bets - payouts;
  const totalNet = hasFinalResults ? rows.reduce((sum, result) => sum + result.netProfit, 0) : null;
  const profitTone = roomProfit === null ? "pending" : roomProfit > 0 ? "positive" : roomProfit < 0 ? "negative" : "neutral";
  const emptyMessage = "No players yet. Approved players will appear here as they join.";
  return <section className={`results-shell ${mode === "full" ? "results-full" : mode === "mini" ? "results-mini" : ""}`}>
    <div className="results-header"><div><p className="eyebrow"><span className="eyebrow-dot" /> ROUND {String(round.roundNumber).padStart(2, "0")} · {hasFinalResults ? "FINAL" : "LIVE"}</p><h2>{hasFinalResults ? "Everybody called it." : "Live room board."}</h2><p className="muted">{hasFinalResults ? "The number’s in. Here’s how every pick landed." : "Player bets and picks appear here as they join the round."}</p></div>
      <div className="results-tools"><button className="tool-button" onClick={() => setSound(!sound)} title={sound ? "Mute reveal sound" : "Enable reveal sound"}>{sound ? <Volume2 size={16} /> : <VolumeX size={16} />}<span>Sound {sound ? "on" : "off"}</span></button><button className="tool-button" onClick={() => setMode(mode === "mini" ? "normal" : "mini")} title="Toggle compact view">{mode === "mini" ? <Expand size={16} /> : <Minimize2 size={16} />}<span>{mode === "mini" ? "Expand" : "Mini screen"}</span></button><button className="tool-button" onClick={async () => { if (mode === "full") { setMode("normal"); try { if (document.fullscreenElement) await document.exitFullscreen(); } catch {} } else { setMode("full"); try { if (document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen(); } catch {} } }}><Maximize2 size={16} /><span>{mode === "full" ? "Exit full screen" : "Full screen"}</span></button></div>
    </div>
    <div className="winning-number-row"><div className="winning-number-label"><span className="winning-spark">✳</span><div><span className="eyebrow">THE NUMBER OUT</span><strong>Round {round.roundNumber}</strong></div></div><div className="winning-number animate-reveal">{round.generatedNumber ?? "—"}</div><div className="winner-meta"><span className={`live-pill ${round.generatedNumber == null ? "" : "done-pill"}`}><i /> {round.generatedNumber == null ? "WAITING" : "REVEALED"}</span><span>{round.generatedNumber == null ? "Waiting for the host" : "Generated by the host"}</span></div></div>
    <div className="results-stats"><div><span>TOTAL PLAYERS</span><strong>{rows.length}</strong></div><div><span>VIRTUAL BETS</span><strong>{bets.toLocaleString()} <small>pts</small></strong></div><div><span>TOTAL PAYOUTS</span><strong>{payouts === null ? "—" : <>{payouts.toLocaleString()} <small>pts</small></>}</strong></div><div className={`stat-room ${profitTone}`}><span>ROOM P/L</span><strong>{roomProfit === null ? "—" : <>{roomProfit > 0 ? "+" : ""}{roomProfit.toLocaleString()} <small>pts</small></>}</strong><em>{totalNet === null ? "Final result pending" : <>Player net {totalNet > 0 ? "+" : ""}{totalNet.toLocaleString()}</>}</em></div></div>
    <div className="results-table-wrap"><table className="results-table"><thead><tr><th>PLAYER</th><th>BET</th><th>THEIR PICKS</th><th>OUT</th><th>MATCH</th><th>PAYOUT</th><th>NET</th></tr></thead><tbody>{rows.length === 0 ? <tr><td className="result-empty-state" colSpan={7}>{emptyMessage}</td></tr> : rows.map((result) => {
      const isCurrentUser = result.playerId === currentPlayerId;
      const outcomeClass = result.resultStatus ? ` result-${result.resultStatus.toLowerCase()}` : "";
      return <tr key={result.playerId} className={`result-row${outcomeClass}${isCurrentUser ? " is-current-user" : ""}`}><td><strong className="result-player"><PlayerAvatar name={result.playerName} src={result.avatarUrl} />{result.playerName}{isCurrentUser && <span className="you-badge">YOU</span>}</strong></td><td>{result.betAmount.toLocaleString()}</td><td>{result.selectedNumbers.length ? <span className="result-picks">{result.selectedNumbers.map((number, index) => <b key={`${number}-${index}`} className={hasFinalResults && number === result.generatedNumber ? "pick-hit" : ""}>{number}<small>{["1ST", "2ND", "3RD"][index]}</small></b>)}</span> : <span className="muted">Waiting for picks</span>}</td><td>{result.generatedNumber == null ? <span className="muted">—</span> : <span className="result-generated">{result.generatedNumber}</span>}</td><td>{result.matchedPosition ? <span className="match-tag">{["First", "Second", "Third"][result.matchedPosition - 1]}</span> : <span className="muted">—</span>}</td><td><strong>{result.payoutAmount == null ? "—" : <>{result.payoutAmount.toLocaleString()} <small>pts</small></>}</strong></td><td><strong className="net-value">{result.netProfit == null ? "—" : `${result.netProfit > 0 ? "+" : ""}${result.netProfit.toLocaleString()}`}</strong></td></tr>;
    })}</tbody></table></div>
    <div className="result-cards">{rows.length === 0 ? <div className="result-empty-state">{emptyMessage}</div> : rows.map((result) => {
      const isCurrentUser = result.playerId === currentPlayerId;
      const outcomeClass = result.resultStatus ? ` result-${result.resultStatus.toLowerCase()}` : "";
      return <article key={result.playerId} className={`result-mobile-card${outcomeClass}${isCurrentUser ? " is-current-user" : ""}`}><div className="result-mobile-top"><strong className="result-player"><PlayerAvatar name={result.playerName} src={result.avatarUrl} />{result.playerName}{isCurrentUser && <span className="you-badge">YOU</span>}</strong><span className="result-status-pill">{result.resultStatus ? result.resultStatus.replace("_", " ") : "IN ROUND"}</span></div><div className="result-mobile-numbers">{result.selectedNumbers.length ? result.selectedNumbers.map((number, index) => <span key={`${number}-${index}`} className={hasFinalResults && number === result.generatedNumber ? "pick-hit" : ""}><b>{number}</b><small>{["1ST", "2ND", "3RD"][index]}</small></span>) : <span className="muted">Waiting for picks</span>}</div><div className="result-mobile-bottom"><span>Bet <b>{result.betAmount.toLocaleString()}</b></span><span>Payout <b>{result.payoutAmount == null ? "—" : result.payoutAmount.toLocaleString()}</b></span><span>Net <b className="net-value">{result.netProfit == null ? "—" : `${result.netProfit > 0 ? "+" : ""}${result.netProfit.toLocaleString()}`}</b></span></div></article>;
    })}</div>
    <div className="results-footnote"><ShieldCheck size={15} /> All results use virtual points. Bet amounts are never real money.</div>
  </section>;
}

function RoomLive({ roomId }) {
  const { getToken } = useAuth();
  const { user } = useUser();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState("");
  const [actionBusy, setActionBusy] = useState("");
  const [selectedNumbers, setSelectedNumbers] = useState([]);
  const [playerName, setPlayerName] = useState("");
  const [betAmount, setBetAmount] = useState("100");
  const [joinBusy, setJoinBusy] = useState(false);
  const [toast, setToast] = useState("");
  const [toastKind, setToastKind] = useState("success");
  const [nextRoundInvite, setNextRoundInvite] = useState(null);
  const [inviteBusy, setInviteBusy] = useState(false);
  const [connectedIds, setConnectedIds] = useState([]);
  const [onlineCount, setOnlineCount] = useState(0);
  const [socketConnected, setSocketConnected] = useState(false);
  const [roomSubscribed, setRoomSubscribed] = useState(false);
  const [screenMode, setScreenMode] = useState("normal");
  const [sound, setSound] = useState(false);
  const [revealing, setRevealing] = useState(false);
  const socketRef = useRef(null);
  const dataRef = useRef(null);
  const joinAreaRef = useRef(null);
  const selectionDirtyRef = useRef(false);
  const soundRef = useRef(sound);
  const roomKey = roomId.toUpperCase();

  const announce = useCallback((message, kind = "success") => {
    setToast(message); setToastKind(kind); window.setTimeout(() => setToast(""), 3600);
  }, []);

  const loadRoom = useCallback(async () => {
    try {
      const response = await fetch(`/api/rooms/${roomKey}`, { cache: "no-store" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not load this room");
      setData(result); setPageError("");
      const own = result.players.find((player) => player.userId === user?.id);
      if (own) { if (!selectionDirtyRef.current) setSelectedNumbers(own.selectedNumbers || []); setPlayerName(own.playerName); setBetAmount(String(own.betAmount)); }
      else setPlayerName((current) => current || result.previousPlayer?.playerName || "");
      setNextRoundInvite(result.nextRoundInvitation || null);
      return result;
    } catch (error) { setPageError(error.message); return null; }
    finally { setLoading(false); }
  }, [roomKey, user?.id]);
  useEffect(() => { dataRef.current = data; }, [data]);
  useEffect(() => { soundRef.current = sound; }, [sound]);
  useEffect(() => { void loadRoom(); }, [loadRoom]);

  useEffect(() => {
    let alive = true;
    let socket;
    async function connect() {
      try {
        if (!alive) return;
        socket = io(window.location.origin, { auth: (callback) => { void getToken().then((token) => callback({ token })).catch(() => callback({ token: null })); }, transports: ["websocket", "polling"], reconnection: true, reconnectionAttempts: Infinity });
        socketRef.current = socket;
        socket.on("connect", () => {
          setSocketConnected(true);
          void loadRoom();
          const latest = dataRef.current;
          if (latest?.room?.isAdmin || latest?.room?.isMember) socket.emit("room:subscribe", { roomId: roomKey }, (reply) => setRoomSubscribed(Boolean(reply?.ok)));
        });
        socket.on("disconnect", () => { setSocketConnected(false); setRoomSubscribed(false); });
        socket.on("connect_error", () => { setSocketConnected(false); setRoomSubscribed(false); });
        socket.on("room:presence", (presence) => { setConnectedIds(presence.connectedUserIds || []); setOnlineCount(presence.count || 0); });
        socket.on("room:join-approved", (event) => { if (event.userId === user?.id) { announce("You’re in! The host approved your seat."); void loadRoom(); } });
        socket.on("room:join-rejected", (event) => { if (event.userId === user?.id) { announce("The host couldn’t approve this request.", "error"); void loadRoom(); } });
        socket.on("room:join-request-received", () => { void loadRoom(); announce("A new player asked to join."); });
        socket.on("room:next-round-invitation", (invitation) => {
          setNextRoundInvite(invitation);
          setSelectedNumbers([]);
          selectionDirtyRef.current = false;
          setRoomSubscribed(false);
          socket.emit("room:unsubscribe", { roomId: roomKey }, () => {});
          void loadRoom();
        });
        socket.on("room:player-joined", () => { void loadRoom(); });
        socket.on("room:players-updated", () => { void loadRoom(); });
        socket.on("player:selection-updated", () => { void loadRoom(); });
        socket.on("game:selections-locked", () => { selectionDirtyRef.current = false; void loadRoom(); announce("Picks are locked for this round."); });
        socket.on("game:number-generated", ({ generatedNumber }) => {
          setRevealing(true); setData((current) => current ? { ...current, round: { ...current.round, generatedNumber, gameStatus: "COMPLETED" } } : current);
          if (soundRef.current) playRevealSound();
          window.setTimeout(() => setRevealing(false), 900);
        });
        socket.on("game:results-updated", ({ results }) => { setData((current) => current ? { ...current, results } : current); announce("The number is out. Check your result."); });
        socket.on("game:reset-completed", ({ roundNumber }) => { selectionDirtyRef.current = false; setSelectedNumbers([]); setData((current) => current ? { ...current, room: { ...current.room, playerCount: 0, isMember: false }, round: { id: "", roundNumber, gameStatus: "OPEN", selectionsLocked: false, generatedNumber: null }, results: [], requests: [], ownRequest: null, players: [] } : current); void loadRoom(); });
        socket.on("room:deleted", ({ message }) => { setPageError(message || "This room has been closed."); setData(null); });
      } catch { if (alive) { setSocketConnected(false); setRoomSubscribed(false); } }
    }
    void connect();
    return () => { alive = false; socket?.disconnect(); socketRef.current = null; };
  }, [getToken, roomKey, user?.id, loadRoom, announce]);

  useEffect(() => {
    const socket = socketRef.current;
    if (socket?.connected && (data?.room?.isAdmin || data?.room?.isMember)) socket.emit("room:subscribe", { roomId: roomKey }, (reply) => setRoomSubscribed(Boolean(reply?.ok)));
    else if (!data?.room?.isAdmin && !data?.room?.isMember) setRoomSubscribed(false);
  }, [data?.room?.isAdmin, data?.room?.isMember, roomKey]);

  useEffect(() => {
    const needsFallback = !socketConnected || ((data?.room?.isAdmin || data?.room?.isMember) && !roomSubscribed);
    if (!needsFallback) return;
    const timer = window.setInterval(() => { void loadRoom(); }, 4000);
    return () => window.clearInterval(timer);
  }, [socketConnected, roomSubscribed, data?.room?.isAdmin, data?.room?.isMember, loadRoom]);

  useEffect(() => {
    const syncFullscreen = () => { if (!document.fullscreenElement) setScreenMode((mode) => mode === "full" ? "normal" : mode); };
    document.addEventListener("fullscreenchange", syncFullscreen);
    return () => document.removeEventListener("fullscreenchange", syncFullscreen);
  }, []);

  async function requestSeat(event) {
    event.preventDefault(); setJoinBusy(true); setPageError("");
    try {
      const response = await fetch(`/api/rooms/${roomKey}/join-request`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ playerName, betAmount: Number(betAmount), selectedNumbers }) });
      const result = await response.json(); if (!response.ok) throw new Error(result.error || "Could not request a seat");
      selectionDirtyRef.current = false; announce("Request sent. Waiting for the host."); await loadRoom();
    } catch (error) { setPageError(error.message); }
    finally { setJoinBusy(false); }
  }

  function toggleNumber(number) {
    selectionDirtyRef.current = true;
    setSelectedNumbers((current) => current.includes(number) ? current.filter((value) => value !== number) : current.length < 3 ? [...current, number] : current);
  }

  async function saveSelection() {
    setActionBusy("selection"); setPageError("");
    try {
      const response = await fetch(`/api/rooms/${roomKey}/selection`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ selectedNumbers }) });
      const result = await response.json(); if (!response.ok) throw new Error(result.error || "Could not save picks");
      selectionDirtyRef.current = false; announce("Your three picks are saved."); await loadRoom();
    } catch (error) { setPageError(error.message); }
    finally { setActionBusy(""); }
  }

  async function decideRequest(requestId, decision) {
    setActionBusy(requestId); setPageError("");
    try {
      const response = await fetch(`/api/rooms/${roomKey}/requests/${requestId}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ decision }) });
      const result = await response.json(); if (!response.ok) throw new Error(result.error || "Could not update request");
      announce(decision === "approve" ? "Player approved." : "Request declined."); await loadRoom();
    } catch (error) { setPageError(error.message); }
    finally { setActionBusy(""); }
  }

  async function respondToNextRoundInvite(decision) {
    if (!nextRoundInvite || inviteBusy) return;
    setInviteBusy(true); setPageError("");
    try {
      const response = await fetch(`/api/rooms/${roomKey}/next-round-invitation`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ decision }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not answer the invitation");
      setNextRoundInvite(null);
      if (decision === "decline") { window.location.assign("/dashboard"); return; }
      await loadRoom();
      announce("Request a seat to play this round.");
      window.setTimeout(() => joinAreaRef.current?.scrollIntoView({ behavior: "smooth", block: "center" }), 0);
    } catch (error) { setPageError(error.message); }
    finally { setInviteBusy(false); }
  }

  async function runAction(action) {
    const labels = { reset: "Start the next round? Current picks and results will be cleared. Each joined player will be asked to request a seat again." , delete: "Close and delete this room? All memberships, requests and round data will be removed." };
    if (labels[action] && !window.confirm(labels[action])) return;
    setActionBusy(action); setPageError("");
    try {
      const response = await fetch(`/api/rooms/${roomKey}/action`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action, roundNumber: round.roundNumber }) });
      const result = await response.json(); if (!response.ok) throw new Error(result.error || "That action could not be completed");
      if (action === "delete") { window.location.assign("/dashboard"); return; }
      if (action === "lock") announce("Picks locked. Ready for the draw.");
      if (action === "generate") { setRevealing(true); if (soundRef.current) playRevealSound(); window.setTimeout(() => setRevealing(false), 900); announce("Number generated. Results are live."); }
      if (action === "reset") { selectionDirtyRef.current = false; setSelectedNumbers([]); announce(`Round ${result.roundNumber} is ready. ${result.invitedCount || 0} player${result.invitedCount === 1 ? " has" : "s have"} been invited.`); }
      await loadRoom();
    } catch (error) { setPageError(error.message); }
    finally { setActionBusy(""); }
  }

  async function copyRoomLink() {
    try { await navigator.clipboard.writeText(`${window.location.origin}/room/${roomKey}`); announce("Room link copied."); }
    catch { announce("Copy the URL from your address bar to share this room.", "error"); }
  }

  if (loading) return <div className="room-loading"><LoaderCircle className="spin" size={26} /><span>Opening room {roomKey}…</span></div>;
  if (pageError && !data) return <div className="room-closed"><div className="closed-icon"><DoorOpen /></div><p className="eyebrow">ROOM UNAVAILABLE</p><h1>{pageError}</h1><p className="muted">The room may have been closed or the link may be incomplete.</p><Link href="/dashboard" className="btn btn-blue"><ArrowLeft size={16} /> Back to rooms</Link></div>;
  if (!data) return null;
  const { room, round, players, requests, ownRequest, results } = data;
  const ownPlayer = players.find((player) => player.userId === user?.id);
  const isPlayer = Boolean(ownPlayer);
  const locked = round.gameStatus !== "OPEN" || round.selectionsLocked;
  const connectionOnline = new Set(connectedIds);
  const liveReady = socketConnected && (!(room.isAdmin || room.isMember) || roomSubscribed);
  const totalBets = players.reduce((sum, player) => sum + player.betAmount, 0);

  return <div className={`room-workspace ${screenMode === "full" ? "room-presentation" : ""}`}>
    <Toast message={toast} kind={toastKind} />
    {nextRoundInvite && !room.isAdmin && <div className="modal-backdrop" role="presentation"><section className="modal-card" role="dialog" aria-modal="true" aria-labelledby="next-round-invite-title"><div className="modal-icon"><UsersRound size={22} /></div><p className="eyebrow">ROUND {nextRoundInvite.roundNumber}</p><h3 id="next-round-invite-title">Play the next round?</h3><p className="muted">Your old seat has ended. Join again? If you say yes, you can send a new request to the host. If you say no, you’ll leave this room.</p><button type="button" className="btn btn-blue w-full" onClick={() => void respondToNextRoundInvite("accept")} disabled={inviteBusy}>{inviteBusy ? <LoaderCircle className="spin" size={17} /> : <ArrowRight size={17} />} Yes, request a seat</button><button type="button" className="btn btn-quiet w-full" onClick={() => void respondToNextRoundInvite("decline")} disabled={inviteBusy}>No, leave the room</button></section></div>}
    <div className="room-breadcrumb"><Link href="/dashboard"><ArrowLeft size={15} /> Rooms</Link><span>/</span><span>{room.roomId}</span><span className={`room-live-status ${liveReady ? "is-live" : "is-reconnecting"}`} aria-live="polite"><i />{liveReady ? "LIVE" : "RECONNECTING"}</span>{room.isAdmin && <span className="admin-badge"><Crown size={12} /> HOST</span>}<button className="share-button" onClick={copyRoomLink}><Copy size={14} /> Share room</button></div>
    {pageError && data && <p className="error-banner room-error">{pageError}<button onClick={() => setPageError("")}><X size={14} /></button></p>}
    <section className="room-overview card-shell">
      <div className="room-overview-main"><div className="room-title-line"><div className="room-title-icon"><Radio size={21} /></div><div><p className="eyebrow">NUMBEROUT ROOM</p><h1>{room.roomId}<button className="copy-icon" onClick={copyRoomLink} title="Copy room link"><Copy size={16} /></button></h1></div></div><p className="muted">Hosted by <strong className="text-ink">{room.adminName}</strong> · virtual points only</p></div>
      <div className="overview-stats"><div><span>ROUND</span><strong>{String(round.roundNumber).padStart(2, "0")}</strong></div><div><span>PLAYERS</span><strong>{room.playerCount ?? players.length}</strong></div><div><span>CONNECTED</span><strong>{onlineCount}</strong></div><div><span>STATUS</span><strong className={`round-status-text ${round.gameStatus.toLowerCase()}`}>{round.gameStatus}</strong></div></div>
      <span className={`status-pill overview-pill ${round.gameStatus === "OPEN" ? "status-open" : round.gameStatus === "LOCKED" ? "status-locked" : "status-done"}`}><span />{round.gameStatus === "OPEN" ? "PICKS OPEN" : round.gameStatus === "LOCKED" ? "PICKS LOCKED" : "ROUND COMPLETE"}</span>
    </section>

    {!room.isAdmin && !isPlayer && <section className="join-area" ref={joinAreaRef}>
      {ownRequest?.status === "PENDING" ? <div className="pending-card card-shell"><div className="pending-spinner"><Clock3 size={23} /></div><p className="eyebrow">REQUEST SENT</p><h2>Waiting on the host.</h2><p className="muted">Your seat request is in. You’ll be able to join as soon as the host approves it.</p><div className="pending-ticket"><span>YOUR BET</span><strong>{betAmount} <small>virtual pts</small></strong><span>YOUR PICKS</span><div>{selectedNumbers.map((number) => <b key={number}>{number}</b>)}</div></div><div className="pending-live"><span className="live-dot" /> This page updates live</div></div> : <form className="join-card card-shell" onSubmit={requestSeat}>
        <div className="join-card-heading"><div><p className="eyebrow">TAKE A SEAT</p><h2>Join this room.</h2><p className="muted">The host approves every player before they enter.</p></div><div className="step-icon blue-icon"><DoorOpen /></div></div>
        {ownRequest?.status === "REJECTED" && <div className="rejected-note"><X size={15} /> The host declined your last request. You can send a new one below.</div>}
        <div className="form-two-col"><label className="field-label">Player name<input className="text-field" value={playerName} onChange={(event) => setPlayerName(event.target.value)} maxLength={32} placeholder="What should the room call you?" required /></label><label className="field-label">Virtual bet<input className="text-field" type="number" min="1" max="1000000" step="1" value={betAmount} onChange={(event) => setBetAmount(event.target.value)} required /><span className="field-hint">Points only · no cash value</span></label></div>
        <div className="picker-heading"><label className="field-label">Your three numbers</label><span>{selectedNumbers.length} / 3 selected</span></div><NumbersPicker selectedNumbers={selectedNumbers} onToggle={toggleNumber} disabled={round.gameStatus !== "OPEN"} />
        {round.gameStatus !== "OPEN" && <p className="field-error">This round is locked. You can request a seat after the next round begins.</p>}
        <button className="btn btn-blue w-full" type="submit" disabled={joinBusy || selectedNumbers.length !== 3 || round.gameStatus !== "OPEN"}>{joinBusy ? <LoaderCircle className="spin" size={17} /> : <ArrowRight size={17} />}{joinBusy ? "Sending request…" : "Request to join"}</button>
        <p className="micro-copy centered-copy"><ShieldCheck size={14} /> Your points are virtual and have no cash value.</p>
      </form>}
    </section>}

    {(room.isAdmin || isPlayer) && <>
      <div className="room-main-grid">
        <div className="room-left-column">
          {isPlayer && <section className="player-pick-card card-shell"><div className="panel-topline"><div><p className="eyebrow">YOUR CALL · ROUND {round.roundNumber}</p><h2>Choose your three.</h2></div><span className={`selection-lock ${locked ? "locked" : "unlocked"}`}>{locked ? <><LockKeyhole size={14} /> LOCKED</> : <><Sparkles size={14} /> YOUR TURN</>}</span></div>
            <p className="muted">Your order decides the payout: first 4× · second 2× · third 1×.</p><div className="large-number-picker"><NumbersPicker selectedNumbers={selectedNumbers} onToggle={toggleNumber} disabled={locked || actionBusy === "selection"} /></div>
            <div className="pick-save-row"><div className="chosen-large">{selectedNumbers.length === 0 ? <span>Tap three numbers to make your call.</span> : selectedNumbers.map((number, index) => <div className="chosen-number-large" key={number}><b>{number}</b><small>{["1ST", "2ND", "3RD"][index]}</small></div>)}</div><button className="btn btn-blue" onClick={saveSelection} disabled={locked || selectedNumbers.length !== 3 || actionBusy === "selection"}>{actionBusy === "selection" ? <LoaderCircle className="spin" size={17} /> : <Check size={17} />} Save my picks</button></div>
            {locked && <div className="locked-notice"><LockKeyhole size={16} /><span><strong>Picks are locked in.</strong> The host is getting ready to reveal one number.</span></div>}
          </section>}

          {room.isAdmin && requests.length > 0 && <section className="requests-card card-shell"><div className="panel-topline"><div><p className="eyebrow">THE DOOR</p><h2>Join requests <span className="count-bubble">{requests.length}</span></h2></div><Bell size={19} /></div><div className="request-list">{requests.map((request) => <article className="request-row" key={request.id}><PlayerAvatar name={request.playerName} src={request.avatarUrl} className="request-avatar" /><div className="request-info"><strong>{request.playerName}</strong><span>ID {request.playerId.slice(-8)} · {new Date(request.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span><div className="request-picks">{request.selectedNumbers.map((number) => <b key={number}>{number}</b>)}<span>{request.betAmount.toLocaleString()} pts</span></div></div><div className="request-actions"><button className="icon-action approve-action" disabled={actionBusy === request.id} onClick={() => decideRequest(request.id, "approve")} aria-label={`Approve ${request.playerName}`}><Check size={17} /></button><button className="icon-action reject-action" disabled={actionBusy === request.id} onClick={() => decideRequest(request.id, "reject")} aria-label={`Reject ${request.playerName}`}><X size={17} /></button></div></article>)}</div></section>}

          <ResultsBoard round={round} results={results} players={players} currentPlayerId={ownPlayer?.id} mode={screenMode} setMode={setScreenMode} sound={sound} setSound={setSound} />
        </div>

        <aside className="room-side-column">
          {room.isAdmin && <section className="control-card card-shell"><div className="panel-topline"><div><p className="eyebrow">HOST CONTROLS</p><h2>Run the round.</h2></div><div className="control-icon"><Zap size={19} /></div></div>
            <div className="control-steps"><div className={`control-step ${round.gameStatus !== "OPEN" ? "complete" : "current"}`}><span>{round.gameStatus !== "OPEN" ? <Check size={14} /> : "1"}</span><div><strong>Lock all picks</strong><small>Players can’t change their numbers afterward.</small></div></div><div className={`control-step ${round.gameStatus === "COMPLETED" ? "complete" : round.gameStatus === "LOCKED" ? "current" : ""}`}><span>{round.gameStatus === "COMPLETED" ? <Check size={14} /> : "2"}</span><div><strong>Generate a number</strong><small>One secure random number, 0 through 9.</small></div></div></div>
            <button className="btn btn-yellow w-full" onClick={() => runAction("lock")} disabled={round.gameStatus !== "OPEN" || players.length === 0 || actionBusy !== ""}>{actionBusy === "lock" ? <LoaderCircle className="spin" size={17} /> : <LockKeyhole size={17} />} Luck · lock selections</button>
            <button className="btn btn-blue w-full" onClick={() => runAction("generate")} disabled={round.gameStatus !== "LOCKED" || actionBusy !== ""}>{actionBusy === "generate" || revealing ? <LoaderCircle className="spin" size={17} /> : <Sparkles size={17} />} {revealing ? "Drawing the number…" : "Generate number"}</button>
            <div className="control-divider" />
            <button className="btn btn-quiet w-full" onClick={() => runAction("reset")} disabled={actionBusy !== ""}><RefreshCw size={16} /> Reset · start next round</button>
            <button className="delete-room-button" onClick={() => runAction("delete")} disabled={actionBusy !== ""}><X size={14} /> Delete room</button>
            {players.length === 0 && <p className="control-hint">Approve at least one player to begin.</p>}
          </section>}

          <section className="players-card card-shell"><div className="panel-topline"><div><p className="eyebrow">IN THIS ROOM</p><h2>Players <span className="count-bubble">{players.length}</span></h2></div><UsersRound size={19} /></div>
            {players.length === 0 ? <div className="players-empty"><UsersRound size={23} /><p>No players yet.</p><span>Share the room link to invite your crew.</span></div> : <div className="players-list">{players.map((player, index) => <article className="player-row" key={player.id}><PlayerAvatar name={player.playerName} src={player.avatarUrl} className={`avatar-color-${index % 4}`} /><div className="player-row-info"><strong>{player.playerName}</strong><span>ID {player.userId.slice(-7)} · {player.betAmount.toLocaleString()} pts</span><span>{player.selectionLocked ? "Picks locked" : "Picks open"} · {connectionOnline.has(player.userId) ? <i className="online-mark" /> : <i className="offline-mark" />}{connectionOnline.has(player.userId) ? "online" : "offline"}</span></div><div className="player-row-picks">{player.selectedNumbers.length ? player.selectedNumbers.map((number, numberIndex) => <b className={player.selectionLocked ? "pick-is-locked" : ""} key={`${number}-${numberIndex}`}>{number}</b>) : <span className="muted">No picks</span>}</div></article>)}</div>}
            <div className="players-card-footer"><span><span className="live-dot" /> {onlineCount} connected now</span><span>{totalBets.toLocaleString()} pts bet</span></div>
          </section>

          <section className="payout-mini-card"><div className="payout-mini-title"><Trophy size={16} /> PAYOUT ORDER</div><div className="mini-multipliers"><span>1ST <b>4×</b></span><span>2ND <b>2×</b></span><span>3RD <b>1×</b></span></div><p>A hit on your third pick gets your bet back.</p></section>
          {room.isAdmin && round.gameStatus === "COMPLETED" && <button className="btn btn-lime w-full" onClick={() => runAction("reset")} disabled={actionBusy !== ""}><RefreshCw size={16} /> Start round {round.roundNumber + 1}</button>}
        </aside>
      </div>
    </>}

    {room.isAdmin && players.length === 0 && <section className="host-empty card-shell"><div className="empty-icon"><UsersRound /></div><p className="eyebrow">YOUR ROOM IS OPEN</p><h2>Bring the crew in.</h2><p className="muted">Copy the room link and send it to your players. You’ll see their requests right here.</p><button className="btn btn-blue" onClick={copyRoomLink}><Copy size={16} /> Copy invite link</button></section>}
    <div className="room-footer"><span><ShieldCheck size={15} /> Virtual points only. No cash value.</span><span>ROOM {room.roomId} · ROUND {round.roundNumber}</span></div>
  </div>;
}

export default function RoomWorkspace({ roomId }) {
  const configured = useAuthEnabled();
  if (!configured) return <SetupRoomPrompt />;
  return <><Show when="signed-in"><RoomLive roomId={roomId} /></Show><Show when="signed-out"><SignInRoomPrompt roomId={roomId} /></Show></>;
}

function playRevealSound() {
  try {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;
    const context = new AudioContextClass();
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = "triangle"; oscillator.frequency.setValueAtTime(440, context.currentTime); oscillator.frequency.exponentialRampToValueAtTime(880, context.currentTime + 0.18);
    gain.gain.setValueAtTime(0.0001, context.currentTime); gain.gain.exponentialRampToValueAtTime(0.18, context.currentTime + 0.03); gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 0.4);
    oscillator.connect(gain); gain.connect(context.destination); oscillator.start(); oscillator.stop(context.currentTime + 0.42); oscillator.onended = () => context.close();
  } catch { /* Sound is an optional preference. */ }
}
