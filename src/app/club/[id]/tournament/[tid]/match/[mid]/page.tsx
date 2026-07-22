"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { QRCodeSVG } from "qrcode.react";
import { Button } from "@/components/ui/button";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faBolt,
  faShieldAlt,
  faStar,
  faExclamationTriangle,
  faCheck,
  faTimes,
  faClock,
  faFlagCheckered,
  faQrcode,
  faXmark,
  faRotate,
  faHandPointRight,
} from "@fortawesome/free-solid-svg-icons";

// ── Types ──────────────────────────────────────────────────────────────────────

interface Player { _id: string; fullName: string; gender: string; }
interface TeamPlayer { player: Player; gender: string; isLead: boolean; }
interface Team { _id: string; name: string; players: TeamPlayer[]; }
interface Game {
  gameNumber: number;
  servingSide: "team1" | "team2";
  servingPlayer: string;
  team1RawPoints: number;
  team2RawPoints: number;
  powerPoint: { usedBySide: "team1" | "team2" | null; consumed: boolean; };
  isComplete: boolean;
  winnerSide?: string;
}
interface Match {
  _id: string; status: string;
  team1: Team; team2: Team;
  team1GamesWon: number; team2GamesWon: number;
  gamesTarget: number; timerExpiresAt?: string;
  games: Game[];
  team1Confirmed: boolean;
  team2Confirmed: boolean;
  scoredBy?: string;
  winner?: string;
}

// ── Point type definitions ─────────────────────────────────────────────────────

const RAW_LABEL: Record<number, string> = { 0: "0", 1: "15", 2: "30", 3: "40" };

// Types shown when the WINNING side is the server
const SERVER_WINS_TYPES = [
  { value: "ace", label: "Ace", description: "Unreturnable serve", icon: faBolt, color: "text-yellow-400" },
  { value: "winner", label: "Winner", description: "Server groundstroke winner", icon: faStar, color: "text-tennis-400" },
  { value: "unforced_error_receiver", label: "Receiver Error", description: "Opponent unforced error", icon: faExclamationTriangle, color: "text-orange-400" },
];

// Types shown when the WINNING side is the receiver
const RECEIVER_WINS_TYPES = [
  { value: "double_fault", label: "Double Fault", description: "Server double fault", icon: faTimes, color: "text-red-400" },
  { value: "return_winner", label: "Return Winner", description: "Outright winner on return", icon: faStar, color: "text-cyan-400" },
  { value: "good_return", label: "Good Return", description: "Quality return won the point", icon: faRotate, color: "text-blue-400" },
  { value: "unforced_error_server", label: "Server Error", description: "Server unforced error", icon: faExclamationTriangle, color: "text-orange-400" },
];

// ── Break point helper ─────────────────────────────────────────────────────────

function hasBreakPoint(servingSide: "team1" | "team2", t1: number, t2: number): boolean {
  const serverRaw = servingSide === "team1" ? t1 : t2;
  const receiverRaw = servingSide === "team1" ? t2 : t1;
  if (receiverRaw === 3 && serverRaw < 3) return true;
  if (receiverRaw >= 4 && receiverRaw > serverRaw) return true;
  return false;
}

// ── Handover QR modal ──────────────────────────────────────────────────────────

function HandoverModal({ onClose }: { onClose: () => void }) {
  const origin = typeof window !== "undefined" ? window.location.href : "";
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" onClick={onClose}>
      <div
        className="relative w-full max-w-xs rounded-2xl bg-white dark:bg-[#070f0a] p-6 text-center shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button onClick={onClose} className="absolute right-4 top-4 text-gray-400 hover:text-gray-600">
          <FontAwesomeIcon icon={faXmark} className="h-5 w-5" />
        </button>
        <FontAwesomeIcon icon={faQrcode} className="mb-3 h-7 w-7 text-tennis-500" />
        <h3 className="mb-1 font-black text-gray-900 dark:text-white">Hand Off Scoring</h3>
        <p className="mb-4 text-xs text-gray-500 dark:text-gray-400">
          Show this QR to another verified user. When they scan and log the first point, scoring transfers to their account automatically.
        </p>
        <div className="flex justify-center rounded-xl bg-white p-3">
          <QRCodeSVG value={origin} size={180} level="M" />
        </div>
        <p className="mt-3 text-[10px] text-gray-400 break-all">{origin}</p>
      </div>
    </div>
  );
}

// ── Main component ─────────────────────────────────────────────────────────────

export default function TournamentMatchPage() {
  const { id: clubId, tid, mid } = useParams<{ id: string; tid: string; mid: string }>();
  const router = useRouter();
  const { data: session } = useSession();

  const [match, setMatch] = useState<Match | null>(null);
  const [loading, setLoading] = useState(true);
  const [step, setStep] = useState<"who" | "how">("who");
  const [winningSide, setWinningSide] = useState<"team1" | "team2" | null>(null);
  const [winningPlayerId, setWinningPlayerId] = useState<string>("");
  const [pointType, setPointType] = useState<string>("");
  const [activatePowerPoint, setActivatePowerPoint] = useState(false);
  const [logging, setLogging] = useState(false);
  const [timeLeft, setTimeLeft] = useState<string>("");
  const [cooldownUntil, setCooldownUntil] = useState<number | null>(null);
  const [cooldownLeft, setCooldownLeft] = useState(0);
  const [showHandover, setShowHandover] = useState(false);
  const timerRef = useRef<NodeJS.Timeout>();
  const cooldownRef = useRef<NodeJS.Timeout>();

  const load = useCallback(async () => {
    const res = await fetch(`/api/tournament-matches/${mid}`);
    if (res.ok) setMatch(await res.json().then((d: { match: Match }) => d.match));
    setLoading(false);
  }, [mid]);

  useEffect(() => { load(); }, [load]);

  // Match countdown timer
  useEffect(() => {
    if (!match?.timerExpiresAt) return;
    const update = () => {
      const diff = new Date(match.timerExpiresAt!).getTime() - Date.now();
      if (diff <= 0) { setTimeLeft("TIME"); clearInterval(timerRef.current); return; }
      const m = Math.floor(diff / 60000);
      const s = Math.floor((diff % 60000) / 1000);
      setTimeLeft(`${m}:${s.toString().padStart(2, "0")}`);
    };
    update();
    timerRef.current = setInterval(update, 1000);
    return () => clearInterval(timerRef.current);
  }, [match?.timerExpiresAt]);

  // 5-second cooldown tick
  useEffect(() => {
    if (cooldownUntil === null) { setCooldownLeft(0); return; }
    const tick = () => {
      const left = Math.max(0, cooldownUntil - Date.now());
      setCooldownLeft(Math.ceil(left / 1000));
      if (left <= 0) { setCooldownUntil(null); clearInterval(cooldownRef.current); }
    };
    tick();
    cooldownRef.current = setInterval(tick, 200);
    return () => clearInterval(cooldownRef.current);
  }, [cooldownUntil]);

  const isCoolingDown = cooldownUntil !== null && Date.now() < cooldownUntil;

  async function startMatch() {
    if (!match) return;
    const team1Lead = match.team1.players[0];
    await fetch(`/api/tournament-matches/${mid}/start`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ servingPlayerId: team1Lead?.player._id, servingSide: "team1" }),
    });
    load();
  }

  async function logPoint() {
    if (!winningSide || !winningPlayerId || !pointType || logging || isCoolingDown) return;
    setLogging(true);
    const res = await fetch(`/api/tournament-matches/${mid}/point`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ winningSide, winningPlayerId, type: pointType, activatePowerPoint }),
    });
    if (res.ok) {
      setCooldownUntil(Date.now() + 5000);
    }
    setStep("who");
    setWinningSide(null);
    setWinningPlayerId("");
    setPointType("");
    setActivatePowerPoint(false);
    setLogging(false);
    load();
  }

  async function submitScore() {
    if (!match) return;
    await fetch(`/api/tournament-matches/${mid}/submit`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ team1Games: match.team1GamesWon, team2Games: match.team2GamesWon }),
    });
    load();
  }

  async function handleConfirm(action: "confirm" | "dispute") {
    await fetch(`/api/tournament-matches/${mid}/confirm`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    load();
  }

  if (loading) return (
    <div className="flex min-h-screen items-center justify-center">
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-tennis-400 border-t-transparent" />
    </div>
  );
  if (!match) return <div className="p-8 text-center text-gray-500">Match not found.</div>;

  const currentGame = match.games[match.games.length - 1];
  const servingSide = currentGame?.servingSide;
  const nonServingSide: "team1" | "team2" | undefined = servingSide === "team1" ? "team2" : servingSide === "team2" ? "team1" : undefined;
  const ppAvailable = currentGame && !currentGame.isComplete && currentGame.powerPoint.usedBySide === null;
  const ppSide = currentGame?.powerPoint.usedBySide;

  const t1Raw = currentGame?.team1RawPoints ?? 0;
  const t2Raw = currentGame?.team2RawPoints ?? 0;
  const t1Label = RAW_LABEL[Math.min(t1Raw, 3)] ?? "Adv";
  const t2Label = RAW_LABEL[Math.min(t2Raw, 3)] ?? "Adv";

  const breakPoint = currentGame && !currentGame.isComplete && servingSide
    ? hasBreakPoint(servingSide, t1Raw, t2Raw)
    : false;

  // Determine which side is receiving for break-point pulse
  const receiverSide = servingSide === "team1" ? "team2" : "team1";

  // Contextual point types based on who won
  const relevantTypes = winningSide === servingSide ? SERVER_WINS_TYPES : RECEIVER_WINS_TYPES;

  // Is the current user the active scorer?
  const isScorer = !match.scoredBy || match.scoredBy === session?.user?.id;

  // ── Render ───────────────────────────────────────────────────────────────────

  return (
    <>
      {showHandover && <HandoverModal onClose={() => setShowHandover(false)} />}

      <div className="min-h-screen bg-[#050f0a] px-4 py-6 text-white">
        <div className="mx-auto max-w-2xl space-y-5">

          {/* Score header */}
          <div className="rounded-2xl border border-white/10 bg-white/5 p-5 backdrop-blur-sm">
            <div className="mb-3 flex items-center justify-between text-xs text-white/40">
              <span>Games: first to {match.gamesTarget}</span>
              {timeLeft && (
                <span className={`flex items-center gap-1 font-mono font-bold ${timeLeft === "TIME" ? "text-red-400" : "text-white/60"}`}>
                  <FontAwesomeIcon icon={faClock} className="h-3 w-3" />
                  {timeLeft}
                </span>
              )}
            </div>
            <div className="grid grid-cols-3 items-center gap-4">
              {/* Team 1 */}
              <div className={`text-center rounded-xl py-2 transition ${breakPoint && receiverSide === "team1" ? "ring-2 ring-yellow-400 animate-pulse bg-yellow-400/5" : ""}`}>
                <p className="text-xs font-bold uppercase tracking-widest text-white/50 mb-1">{match.team1.name}</p>
                <p className="text-5xl font-black text-tennis-400">{match.team1GamesWon}</p>
                <p className="mt-1 text-xs text-white/30">games</p>
                {servingSide === "team1" && (
                  <p className="mt-0.5 text-[10px] font-bold text-yellow-400">◉ Serving</p>
                )}
                {breakPoint && receiverSide === "team1" && (
                  <p className="mt-0.5 text-[10px] font-bold text-yellow-300 animate-pulse">⚡ Break Point</p>
                )}
              </div>

              {/* Current game score */}
              <div className="text-center">
                {currentGame && !currentGame.isComplete ? (
                  <>
                    <div className="flex items-center justify-center gap-3">
                      <span className="text-2xl font-black">{t1Label}</span>
                      <span className="text-white/30">–</span>
                      <span className="text-2xl font-black">{t2Label}</span>
                    </div>
                    <p className="mt-1 text-[10px] text-white/30">Game {currentGame.gameNumber}</p>
                  </>
                ) : (
                  <p className="text-white/30 text-sm">—</p>
                )}
              </div>

              {/* Team 2 */}
              <div className={`text-center rounded-xl py-2 transition ${breakPoint && receiverSide === "team2" ? "ring-2 ring-yellow-400 animate-pulse bg-yellow-400/5" : ""}`}>
                <p className="text-xs font-bold uppercase tracking-widest text-white/50 mb-1">{match.team2.name}</p>
                <p className="text-5xl font-black text-cyan-400">{match.team2GamesWon}</p>
                <p className="mt-1 text-xs text-white/30">games</p>
                {servingSide === "team2" && (
                  <p className="mt-0.5 text-[10px] font-bold text-yellow-400">◉ Serving</p>
                )}
                {breakPoint && receiverSide === "team2" && (
                  <p className="mt-0.5 text-[10px] font-bold text-yellow-300 animate-pulse">⚡ Break Point</p>
                )}
              </div>
            </div>
          </div>

          {/* Not started */}
          {match.status === "scheduled" && (
            <Button onClick={startMatch} className="w-full gap-2 rounded-xl bg-tennis-600 text-white hover:bg-tennis-700">
              <FontAwesomeIcon icon={faFlagCheckered} className="h-4 w-4" />
              Start Match
            </Button>
          )}

          {/* Cooldown overlay */}
          {isCoolingDown && match.status === "in_progress" && (
            <div className="rounded-2xl border border-white/10 bg-white/5 p-5 text-center">
              <p className="text-4xl font-black text-tennis-400 tabular-nums">{cooldownLeft}</p>
              <p className="mt-1 text-sm text-white/50">Next point ready in…</p>
              <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full bg-tennis-500 transition-all duration-200"
                  style={{ width: `${((5 - cooldownLeft) / 5) * 100}%` }}
                />
              </div>
            </div>
          )}

          {/* Pending confirmation */}
          {match.status === "pending_confirmation" && (
            <div className="rounded-2xl border border-yellow-400/30 bg-yellow-400/10 p-5">
              <p className="mb-1 font-bold text-yellow-300">Match complete — both teams must confirm</p>
              <p className="mb-4 text-sm text-white/60">
                Final score: {match.team1.name} {match.team1GamesWon} – {match.team2GamesWon} {match.team2.name}
              </p>
              <div className="mb-4 grid grid-cols-2 gap-2">
                {(["team1", "team2"] as const).map((side) => {
                  const confirmed = side === "team1" ? match.team1Confirmed : match.team2Confirmed;
                  const teamName = side === "team1" ? match.team1.name : match.team2.name;
                  return (
                    <div key={side} className={`rounded-xl px-3 py-2.5 text-center border ${confirmed ? "border-green-400/40 bg-green-400/10" : "border-white/10 bg-white/5"}`}>
                      <FontAwesomeIcon icon={confirmed ? faCheck : faClock} className={`mb-1 h-4 w-4 ${confirmed ? "text-green-400" : "text-white/30"}`} />
                      <p className="text-xs font-semibold text-white/70">{teamName}</p>
                      <p className={`text-[10px] font-bold uppercase tracking-wider ${confirmed ? "text-green-400" : "text-white/30"}`}>
                        {confirmed ? "Confirmed" : "Pending"}
                      </p>
                    </div>
                  );
                })}
              </div>
              <div className="flex gap-3">
                <Button onClick={() => handleConfirm("confirm")} className="flex-1 gap-1.5 rounded-xl bg-green-600 text-white hover:bg-green-700">
                  <FontAwesomeIcon icon={faCheck} className="h-4 w-4" /> Confirm Score
                </Button>
                <Button onClick={() => handleConfirm("dispute")} variant="outline" className="flex-1 gap-1.5 rounded-xl border-red-400/40 text-red-400 hover:bg-red-400/10">
                  <FontAwesomeIcon icon={faTimes} className="h-4 w-4" /> Dispute
                </Button>
              </div>
              <p className="mt-3 text-center text-[10px] text-white/40">
                Team leads must confirm in their own accounts. Club admins can confirm on behalf of either side.
              </p>
            </div>
          )}

          {/* Completed */}
          {match.status === "completed" && (
            <div className="rounded-2xl border border-tennis-400/30 bg-tennis-400/10 p-5 text-center">
              <FontAwesomeIcon icon={faFlagCheckered} className="mb-2 h-8 w-8 text-tennis-400" />
              <p className="font-black text-xl text-white">Match Complete</p>
              <p className="text-sm text-white/60 mt-1">Final: {match.team1.name} {match.team1GamesWon} – {match.team2GamesWon} {match.team2.name}</p>
              <Button
                onClick={() => router.push(`/club/${clubId}/tournament/${tid}`)}
                className="mt-4 rounded-xl bg-tennis-600 text-white hover:bg-tennis-700"
              >
                Back to Tournament
              </Button>
            </div>
          )}

          {/* Scoring UI */}
          {match.status === "in_progress" && currentGame && !currentGame.isComplete && !isCoolingDown && (
            <div className="space-y-4">

              {/* Power point */}
              {ppAvailable && nonServingSide && (
                <div className="rounded-xl border border-purple-400/30 bg-purple-400/10 px-4 py-3 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-bold text-purple-300">⚡ Power Point</p>
                    <p className="text-xs text-white/50">Non-serving side ({nonServingSide === "team1" ? match.team1.name : match.team2.name}) can play for 2 pts. Once per game.</p>
                  </div>
                  <button
                    onClick={() => setActivatePowerPoint(!activatePowerPoint)}
                    className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${activatePowerPoint ? "bg-purple-500 text-white" : "border border-purple-400/40 text-purple-300 hover:bg-purple-400/20"}`}
                  >
                    {activatePowerPoint ? "Activated" : "Activate"}
                  </button>
                </div>
              )}
              {ppSide !== null && !currentGame.powerPoint.consumed && (
                <p className="text-xs text-purple-400 px-1">⚡ Power point activated for {ppSide === "team1" ? match.team1.name : match.team2.name}</p>
              )}

              {/* Step 1: Who won the point? */}
              {step === "who" && (
                <div>
                  <p className="mb-3 text-xs font-bold uppercase tracking-widest text-white/40">Who won the point?</p>
                  <div className="grid grid-cols-2 gap-3">
                    {(["team1", "team2"] as const).map((side) => {
                      const team = side === "team1" ? match.team1 : match.team2;
                      const isServingTeam = servingSide === side;
                      const isBreakSide = breakPoint && receiverSide === side;
                      return (
                        <div key={side} className="space-y-2">
                          <div className="text-center">
                            <p className="text-xs font-bold text-white/50">{team.name}</p>
                            {isServingTeam && <p className="text-[10px] text-yellow-400">◉ Serving</p>}
                            {isBreakSide && <p className="text-[10px] text-yellow-300 animate-pulse font-bold">⚡ Break Pt</p>}
                          </div>
                          {team.players.map((tp) => (
                            <button
                              key={tp.player._id}
                              onClick={() => {
                                setWinningSide(side);
                                setWinningPlayerId(tp.player._id);
                                setStep("how");
                              }}
                              className={`w-full rounded-xl border px-3 py-3 text-sm font-semibold text-white transition hover:border-tennis-400/60 hover:bg-tennis-400/10 ${
                                isBreakSide ? "border-yellow-400/30 bg-yellow-400/5" : "border-white/10 bg-white/5"
                              }`}
                            >
                              {tp.player.fullName}
                            </button>
                          ))}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Step 2: How was the point played? */}
              {step === "how" && winningSide && (
                <div>
                  <p className="mb-1 text-xs font-bold uppercase tracking-widest text-white/40">How was the point played?</p>
                  <p className="mb-3 text-sm text-tennis-300 font-semibold">
                    Point to: {winningSide === "team1" ? match.team1.name : match.team2.name}
                    {" · "}
                    <span className="text-white/40 font-normal">
                      {winningSide === servingSide ? "Server wins" : "Receiver wins"}
                    </span>
                  </p>
                  <div className="grid grid-cols-2 gap-3">
                    {relevantTypes.map((pt) => (
                      <button
                        key={pt.value}
                        onClick={() => setPointType(pt.value)}
                        className={`rounded-xl border px-4 py-4 text-left transition ${
                          pointType === pt.value
                            ? "border-tennis-400 bg-tennis-400/15"
                            : "border-white/10 bg-white/5 hover:border-white/25"
                        }`}
                      >
                        <FontAwesomeIcon icon={pt.icon} className={`mb-1.5 h-4 w-4 ${pt.color}`} />
                        <p className="text-sm font-semibold text-white">{pt.label}</p>
                        <p className="text-[10px] text-white/40">{pt.description}</p>
                      </button>
                    ))}
                  </div>

                  <div className="mt-4 flex gap-3">
                    <Button
                      variant="outline"
                      onClick={() => { setStep("who"); setWinningSide(null); setWinningPlayerId(""); setPointType(""); }}
                      className="flex-1 rounded-xl border-white/20 text-white/60 hover:bg-white/10"
                    >
                      Back
                    </Button>
                    <Button
                      onClick={logPoint}
                      disabled={!pointType || logging}
                      className="flex-1 rounded-xl bg-tennis-600 text-white hover:bg-tennis-700"
                    >
                      {logging ? "Logging..." : "Log Point"}
                    </Button>
                  </div>
                </div>
              )}

              {/* Actions row */}
              <div className="flex gap-2 border-t border-white/10 pt-4">
                <Button
                  onClick={submitScore}
                  variant="outline"
                  className="flex-1 gap-1.5 rounded-xl border-white/20 text-white/60 hover:bg-white/10"
                >
                  <FontAwesomeIcon icon={faShieldAlt} className="h-4 w-4" />
                  Submit Score
                </Button>
                <Button
                  onClick={() => setShowHandover(true)}
                  variant="outline"
                  className="gap-1.5 rounded-xl border-white/20 text-white/60 hover:bg-white/10 px-3"
                  title="Hand off scoring to another user"
                >
                  <FontAwesomeIcon icon={faHandPointRight} className="h-4 w-4" />
                  <FontAwesomeIcon icon={faQrcode} className="h-4 w-4" />
                </Button>
              </div>

              {!isScorer && (
                <p className="text-center text-[10px] text-yellow-400/70">
                  You are taking over scoring. Your next point log will register you as the active scorer.
                </p>
              )}
            </div>
          )}

          {/* Game history */}
          {match.games.length > 0 && (
            <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
              <h3 className="mb-3 text-xs font-bold uppercase tracking-widest text-white/40">Game History</h3>
              <div className="space-y-1.5">
                {match.games.filter((g) => g.isComplete).map((g) => (
                  <div key={g.gameNumber} className="flex items-center justify-between rounded-lg bg-white/5 px-3 py-2 text-sm">
                    <span className="text-white/50">Game {g.gameNumber}</span>
                    <span className="font-bold text-white">{g.winnerSide === "team1" ? match.team1.name : match.team2.name} wins</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
