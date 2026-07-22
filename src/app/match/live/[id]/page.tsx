"use client";

import { useParams } from "next/navigation";
import { useState, useRef, useEffect } from "react";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { TennisBall } from "@/components/icons/TennisBall";
import { Button } from "@/components/ui/button";
import { getPointDisplayName } from "@/types/tennis";
import { toast } from "sonner";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faSpinner, faArrowLeft, faGauge, faCopy, faCheck } from "@fortawesome/free-solid-svg-icons";
import { MatchCompleteModal } from "@/components/MatchCompleteModal";
import Link from "next/link";

interface PopulatedPlayer {
  _id: string;
  fullName: string;
}

interface PlayerSlot {
  player: PopulatedPlayer | string;
  side: "team1" | "team2";
}

interface PointRecord {
  winner: PopulatedPlayer | string;
  isDoubleFault: boolean;
  pointNumber: number;
}

interface GameRecord {
  gameNumber: number;
  server: PopulatedPlayer | string;
  points: PointRecord[];
  winner?: PopulatedPlayer | string;
  isTiebreak: boolean;
}

interface SetRecord {
  setNumber: number;
  games: GameRecord[];
  team1Games: number;
  team2Games: number;
  winner?: PopulatedPlayer | string;
}

interface MatchData {
  _id: string;
  players: PlayerSlot[];
  config: {
    bestOf: number;
    gamesPerSet: number;
    tiebreakAt: number;
  };
  sets: SetRecord[];
  currentSet: number;
  currentGame: number;
  currentServer: PopulatedPlayer | string;
  winner?: PopulatedPlayer | string;
  status: string;
  scoredBy?: { _id: string; name: string } | string;
  scorerLockedAt?: string;
}

async function fetchMatch(id: string, signal?: AbortSignal): Promise<MatchData> {
  const res = await fetch(`/api/matches/${id}`, { signal });
  if (!res.ok) throw new Error("Failed to fetch match");
  const data = await res.json();
  return data.match;
}

async function scorePoint(
  matchId: string,
  winnerId: string,
  isDoubleFault = false
): Promise<MatchData> {
  const res = await fetch(`/api/matches/${matchId}/point`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ winnerId, isDoubleFault }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || "Failed to score point");
  }
  const data = await res.json();
  return data.match;
}

function resolveId(ref: PopulatedPlayer | string): string {
  return typeof ref === "string" ? ref : ref._id;
}

function resolveName(ref: PopulatedPlayer | string): string {
  return typeof ref === "string" ? ref : ref.fullName;
}

function PointPips({ count }: { count: number }) {
  if (count === 0) return null;
  return (
    <div className="flex gap-1">
      {Array.from({ length: count }, (_, i) => (
        <span key={i} className="inline-block h-2.5 w-2.5 rounded-full border-[2px] border-[#05060f] bg-[#00ffa0]" />
      ))}
    </div>
  );
}

export default function LiveMatchPage() {
  const { session, status } = useRequireAuth();
  const params = useParams();
  const matchId = params.id as string;
  const queryClient = useQueryClient();
  const [showCompleteModal, setShowCompleteModal] = useState(false);
  const [copied, setCopied] = useState(false);

  function copyMatchUrl() {
    if (typeof window !== "undefined") {
      navigator.clipboard.writeText(window.location.href).then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      });
    }
  }

  const { data: match, isLoading, error } = useQuery<MatchData>({
    queryKey: ["match", matchId],
    queryFn: ({ signal }) => fetchMatch(matchId, signal),
    refetchInterval: 5000,
  });

  const pointMutation = useMutation<
    MatchData,
    Error,
    { winnerId: string; isDoubleFault?: boolean },
    { previous: MatchData | undefined }
  >({
    mutationFn: ({ winnerId, isDoubleFault = false }) =>
      scorePoint(matchId, winnerId, isDoubleFault),
    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey: ["match", matchId] });
      const previous = queryClient.getQueryData<MatchData>(["match", matchId]);
      return { previous };
    },
    onSuccess: (updatedMatch) => {
      queryClient.setQueryData(["match", matchId], updatedMatch);
    },
    onError: (err: Error, _vars, context) => {
      if (context?.previous) {
        queryClient.setQueryData(["match", matchId], context.previous);
      }
      toast.error(err.message);
    },
  });

  const hasShownModal = useRef(false);
  useEffect(() => {
    if (match?.status === "completed" && !hasShownModal.current) {
      hasShownModal.current = true;
      setShowCompleteModal(true);
    }
  }, [match?.status]);

  if (status === "loading" || isLoading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center bg-[#f5f5f0] dark:bg-[#050f0a]">
        <FontAwesomeIcon icon={faSpinner} className="h-8 w-8 animate-spin text-tennis-600" />
      </div>
    );
  }

  if (!session) return null;

  if (error || !match) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 bg-[#f5f5f0] px-4 dark:bg-[#050f0a]">
        <p className="text-sm font-semibold text-gray-600 dark:text-gray-400">Match not found or failed to load.</p>
        <Link href="/dashboard">
          <Button variant="outline" size="sm" className="gap-2">
            <FontAwesomeIcon icon={faGauge} className="h-4 w-4" /> Go to Dashboard
          </Button>
        </Link>
      </div>
    );
  }

  const team1 = match.players.find((p) => p.side === "team1")!;
  const team2 = match.players.find((p) => p.side === "team2")!;
  const team1Id = resolveId(team1.player);
  const team2Id = resolveId(team2.player);
  const team1Name = resolveName(team1.player);
  const team2Name = resolveName(team2.player);
  const serverId = resolveId(match.currentServer);
  const winnerId = match.winner ? resolveId(match.winner) : null;
  const isCompleted = match.status === "completed";

  const currentSet = match.sets[match.currentSet];
  const currentGame = currentSet?.games.length > 0 ? currentSet.games[currentSet.games.length - 1] : null;

  const team1PointCount = currentGame
    ? currentGame.points.filter((p) => resolveId(p.winner) === team1Id).length
    : 0;
  const team2PointCount = currentGame
    ? currentGame.points.filter((p) => resolveId(p.winner) === team2Id).length
    : 0;

  const pointDisplay = getPointDisplayName(team1PointCount, team2PointCount);
  const isGameOver = currentGame?.winner != null;

  const team1Sets = match.sets.filter((s) => s.winner && resolveId(s.winner) === team1Id).length;
  const team2Sets = match.sets.filter((s) => s.winner && resolveId(s.winner) === team2Id).length;

  const pointLabel =
    isGameOver || isCompleted
      ? "Game"
      : team1PointCount >= 3 && team2PointCount >= 3
        ? team1PointCount === team2PointCount
          ? "Deuce"
          : "Advantage"
        : "Points";

  const completedSets = match.sets.filter((s) => s.winner != null);

  const LOCK_MS = 90_000;
  const currentUserId = session?.user?.id ?? "";
  const activeScorerId = match.scoredBy ? resolveId(match.scoredBy as PopulatedPlayer | string) : null;
  const activeScorerName = match.scoredBy && typeof match.scoredBy === "object"
    ? (match.scoredBy as { _id: string; name: string }).name
    : "Another user";
  const lockAge = match.scorerLockedAt ? Date.now() - new Date(match.scorerLockedAt).getTime() : Infinity;
  const lockActive = !!activeScorerId && activeScorerId !== currentUserId && lockAge < LOCK_MS;
  const iAmScoring = !lockActive;

  return (
    <div className="min-h-[calc(100vh-60px)] bg-[#f5f5f0] px-4 py-6 dark:bg-[#050f0a] sm:px-6">
      <div className="mx-auto max-w-2xl">

        {/* Top nav */}
        <div className="mb-6 flex items-center justify-between">
          <Link href="/dashboard">
            <button className="flex items-center gap-1.5 text-sm font-medium text-gray-500 transition-colors hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200">
              <FontAwesomeIcon icon={faArrowLeft} className="h-4 w-4" />
              Dashboard
            </button>
          </Link>
          <div className="flex items-center gap-2">
            {isCompleted ? (
              <span className="rounded-full border border-gray-200 bg-white px-3 py-1 text-xs font-semibold text-gray-500 shadow-sm dark:border-gray-700 dark:bg-gray-900">
                Final
              </span>
            ) : (
              <span className="flex items-center gap-1.5 rounded-full border border-tennis-200 bg-tennis-50 px-3 py-1 text-xs font-semibold text-tennis-700 shadow-sm dark:border-tennis-800 dark:bg-tennis-950 dark:text-tennis-400">
                <span className="h-1.5 w-1.5 rounded-full bg-tennis-500 animate-pulse" />
                Live
              </span>
            )}
            <div className="flex flex-col items-end gap-0.5">
              <button
                onClick={copyMatchUrl}
                title="Share this link so a bystander can track the score"
                className="flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-semibold text-gray-500 hover:border-tennis-300 hover:text-tennis-600 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-400"
              >
                <FontAwesomeIcon icon={copied ? faCheck : faCopy} className="h-3.5 w-3.5" />
                {copied ? "Copied!" : "Share to score"}
              </button>
              {!match.scoredBy && !isCompleted && (
                <p className="text-[9px] text-gray-400 dark:text-gray-600">Give link to a bystander</p>
              )}
            </div>
          </div>
        </div>

        {/* Active scorer lock banner */}
        {lockActive && !isCompleted && (
          <div className="mb-4 flex items-center gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 dark:border-amber-800/40 dark:bg-amber-950/30">
            <span className="h-2 w-2 shrink-0 rounded-full bg-amber-500 animate-pulse" />
            <p className="text-sm text-amber-700 dark:text-amber-400">
              <strong>{activeScorerName}</strong> is scoring this match
            </p>
          </div>
        )}

        {/* Main scoreboard */}
        <div className="mb-5 overflow-hidden rounded-2xl border-[3px] border-[#05060f] bg-[#00ffa0] shadow-[0.35rem_0.35rem_#05060f]">

          {/* Player scores grid */}
          <div className="grid grid-cols-3 divide-x-[3px] divide-[#05060f]">
            {/* Team 1 */}
            <div className={`bg-white px-4 py-6 text-center transition-shadow duration-300 ${serverId === team1Id && !isCompleted ? "shadow-[inset_0_-3px_0_#00ffa0]" : ""}`}>
              <div className="mb-1 flex items-center justify-center gap-2">
                {serverId === team1Id && !isCompleted && (
                  <span className="h-2.5 w-2.5 rounded-full border-2 border-[#05060f] bg-[#00ffa0]" />
                )}
                <span className="text-sm font-black uppercase tracking-tight text-[#05060f] truncate max-w-[90px]">
                  {team1Name}
                </span>
              </div>
              <div className="flex items-center justify-center gap-4 mt-3">
                <div>
                  <div className="text-[9px] font-black uppercase tracking-widest text-[#05060f]/40">Sets</div>
                  <div className="font-score text-4xl font-black text-[#05060f]">{team1Sets}</div>
                </div>
                <div className="h-10 w-px bg-[#05060f]/10" />
                <div>
                  <div className="text-[9px] font-black uppercase tracking-widest text-[#05060f]/40">Games</div>
                  <div className="font-score text-4xl font-black text-[#05060f]">{currentSet?.team1Games ?? 0}</div>
                </div>
              </div>
              {!isGameOver && !isCompleted && (
                <div className="mt-3 flex justify-center min-h-[14px]">
                  <PointPips count={team1PointCount} />
                </div>
              )}
            </div>

            {/* Center — current points */}
            <div className="flex flex-col items-center justify-center bg-[#00ffa0] px-3 py-6">
              <div className="text-[9px] font-black uppercase tracking-widest text-[#05060f]/60">{pointLabel}</div>
              <div className={`font-score mt-1.5 text-5xl font-black tracking-tighter text-[#05060f] ${isGameOver ? "animate-pulse" : ""}`}>
                {isGameOver ? "GAME" : isCompleted ? "—" : pointDisplay}
              </div>
              {!isGameOver && !isCompleted && (
                <div className="mt-3 flex items-center gap-2">
                  <PointPips count={team1PointCount} />
                  <span className="text-[9px] font-black text-[#05060f]/30">vs</span>
                  <PointPips count={team2PointCount} />
                </div>
              )}
              {isCompleted && winnerId && (
                <div className="mt-2 text-center">
                  <p className="text-[9px] font-black uppercase tracking-wider text-[#05060f]/60">Winner</p>
                  <p className="text-sm font-black text-[#05060f]">
                    {winnerId === team1Id ? team1Name : team2Name}
                  </p>
                </div>
              )}
            </div>

            {/* Team 2 */}
            <div className={`bg-white px-4 py-6 text-center transition-shadow duration-300 ${serverId === team2Id && !isCompleted ? "shadow-[inset_0_-3px_0_#00ffa0]" : ""}`}>
              <div className="mb-1 flex items-center justify-center gap-2">
                <span className="text-sm font-black uppercase tracking-tight text-[#05060f] truncate max-w-[90px]">
                  {team2Name}
                </span>
                {serverId === team2Id && !isCompleted && (
                  <span className="h-2.5 w-2.5 rounded-full border-2 border-[#05060f] bg-[#00ffa0]" />
                )}
              </div>
              <div className="flex items-center justify-center gap-4 mt-3">
                <div>
                  <div className="text-[9px] font-black uppercase tracking-widest text-[#05060f]/40">Sets</div>
                  <div className="font-score text-4xl font-black text-[#05060f]">{team2Sets}</div>
                </div>
                <div className="h-10 w-px bg-[#05060f]/10" />
                <div>
                  <div className="text-[9px] font-black uppercase tracking-widest text-[#05060f]/40">Games</div>
                  <div className="font-score text-4xl font-black text-[#05060f]">{currentSet?.team2Games ?? 0}</div>
                </div>
              </div>
              {!isGameOver && !isCompleted && (
                <div className="mt-3 flex justify-center min-h-[14px]">
                  <PointPips count={team2PointCount} />
                </div>
              )}
            </div>
          </div>

          {/* Set history bar */}
          {completedSets.length > 0 && (
            <div className="border-t-[3px] border-[#05060f] bg-[#00ffa0]/80 px-5 py-2.5">
              <div className="flex items-center gap-1 flex-wrap">
                <span className="text-[9px] font-black uppercase tracking-widest text-[#05060f]/50 mr-2">Sets</span>
                {completedSets.map((s, i) => {
                  const t1Won = s.winner && resolveId(s.winner) === team1Id;
                  return (
                    <span key={i} className="text-[10px] font-black text-[#05060f]">
                      <span className={t1Won ? "text-[#05060f]" : "text-[#05060f]/50"}>{s.team1Games}</span>
                      <span className="text-[#05060f]/30">–</span>
                      <span className={!t1Won ? "text-[#05060f]" : "text-[#05060f]/50"}>{s.team2Games}</span>
                      {i < completedSets.length - 1 && <span className="ml-1 mr-1 text-[#05060f]/20">·</span>}
                    </span>
                  );
                })}
                {!isCompleted && currentSet && (
                  <span className="ml-1 text-[10px] font-black text-[#05060f]/40">
                    (Set {match.currentSet + 1})
                  </span>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Score buttons */}
        {!isCompleted && (
          <div className="mb-5 space-y-3">
            <div className="grid grid-cols-2 gap-4">
              <button
                disabled={!iAmScoring || pointMutation.isPending}
                onClick={() => pointMutation.mutate({ winnerId: team1Id })}
                className="group relative flex h-24 flex-col items-center justify-center gap-2 overflow-hidden rounded-xl border-[3px] border-[#05060f] bg-[#00ffa0] shadow-[0.3rem_0.3rem_#05060f] transition-all duration-100 active:translate-x-[0.2rem] active:translate-y-[0.2rem] active:shadow-none disabled:opacity-50 disabled:active:translate-x-0 disabled:active:translate-y-0"
              >
                <TennisBall className="h-6 w-6 text-[#05060f]" />
                <span className="text-sm font-black uppercase tracking-wide text-[#05060f] max-w-[90%] truncate px-2">
                  {team1Name}
                </span>
                {pointMutation.isPending && (
                  <div className="absolute inset-0 flex items-center justify-center bg-[#00ffa0]/80">
                    <FontAwesomeIcon icon={faSpinner} className="h-5 w-5 animate-spin text-[#05060f]" />
                  </div>
                )}
              </button>

              <button
                disabled={!iAmScoring || pointMutation.isPending}
                onClick={() => pointMutation.mutate({ winnerId: team2Id })}
                className="group relative flex h-24 flex-col items-center justify-center gap-2 overflow-hidden rounded-xl border-[3px] border-[#05060f] bg-white shadow-[0.3rem_0.3rem_#05060f] transition-all duration-100 active:translate-x-[0.2rem] active:translate-y-[0.2rem] active:shadow-none disabled:opacity-50 disabled:active:translate-x-0 disabled:active:translate-y-0"
              >
                <TennisBall className="h-6 w-6 text-[#05060f]" />
                <span className="text-sm font-black uppercase tracking-wide text-[#05060f] max-w-[90%] truncate px-2">
                  {team2Name}
                </span>
                {pointMutation.isPending && (
                  <div className="absolute inset-0 flex items-center justify-center bg-white/80">
                    <FontAwesomeIcon icon={faSpinner} className="h-5 w-5 animate-spin text-[#05060f]" />
                  </div>
                )}
              </button>
            </div>

            {/* Double fault buttons */}
            <div className="grid grid-cols-2 gap-4">
              <button
                disabled={!iAmScoring || pointMutation.isPending || serverId !== team1Id}
                onClick={() => pointMutation.mutate({ winnerId: team2Id, isDoubleFault: true })}
                className="flex items-center justify-center gap-1.5 rounded-lg border-[2px] border-[#05060f]/30 bg-white py-2 text-xs font-bold text-[#05060f]/60 transition-all hover:border-[#05060f]/60 hover:text-[#05060f] disabled:cursor-not-allowed disabled:opacity-30"
              >
                <span className="rounded bg-red-100 px-1.5 py-0.5 text-[10px] font-black uppercase tracking-wide text-red-500">DF</span>
                {team1Name} faulted
              </button>
              <button
                disabled={!iAmScoring || pointMutation.isPending || serverId !== team2Id}
                onClick={() => pointMutation.mutate({ winnerId: team1Id, isDoubleFault: true })}
                className="flex items-center justify-center gap-1.5 rounded-lg border-[2px] border-[#05060f]/30 bg-white py-2 text-xs font-bold text-[#05060f]/60 transition-all hover:border-[#05060f]/60 hover:text-[#05060f] disabled:cursor-not-allowed disabled:opacity-30"
              >
                <span className="rounded bg-red-100 px-1.5 py-0.5 text-[10px] font-black uppercase tracking-wide text-red-500">DF</span>
                {team2Name} faulted
              </button>
            </div>
          </div>
        )}

        {/* Hint text */}
        {!isCompleted && (
          <p className="mb-5 text-center text-xs text-gray-400">
            Tap a player&apos;s button to score a point
            {serverId === team1Id
              ? ` · ${team1Name} is serving`
              : ` · ${team2Name} is serving`}
          </p>
        )}

        {/* Full set breakdown (all sets) */}
        {match.sets.length > 0 && (
          <div>
            <h3 className="mb-3 text-[10px] font-bold uppercase tracking-widest text-gray-400">Set Breakdown</h3>
            <div className="space-y-2">
              {match.sets.map((set, idx) => {
                const setWinnerId = set.winner ? resolveId(set.winner) : null;
                const isCurrentSet = idx === match.currentSet && !isCompleted;
                return (
                  <div
                    key={idx}
                    className={`flex items-center justify-between rounded-xl border px-5 py-3 ${
                      isCurrentSet
                        ? "border-[#05060f] bg-[#00ffa0] shadow-[0.2rem_0.2rem_#05060f]"
                        : "border-gray-100 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900"
                    }`}
                  >
                    <span className={`text-xs font-black uppercase tracking-wider ${isCurrentSet ? "text-[#05060f]/60" : "text-gray-400"}`}>
                      Set {set.setNumber}
                      {isCurrentSet && <span className="ml-2 text-[#05060f]">NOW</span>}
                    </span>
                    <div className="flex items-center gap-4">
                      <span className={`font-score text-xl font-black ${setWinnerId === team1Id ? (isCurrentSet ? "text-[#05060f]" : "text-tennis-600 dark:text-tennis-400") : (isCurrentSet ? "text-[#05060f]/40" : "text-gray-400")}`}>
                        {set.team1Games}
                      </span>
                      <span className={`text-sm font-bold ${isCurrentSet ? "text-[#05060f]/30" : "text-gray-200 dark:text-gray-700"}`}>—</span>
                      <span className={`font-score text-xl font-black ${setWinnerId === team2Id ? (isCurrentSet ? "text-[#05060f]" : "text-tennis-600 dark:text-tennis-400") : (isCurrentSet ? "text-[#05060f]/40" : "text-gray-400")}`}>
                        {set.team2Games}
                      </span>
                    </div>
                    {setWinnerId && (
                      <span className={`text-xs font-semibold ${isCurrentSet ? "text-[#05060f]/60" : "text-gray-400"}`}>
                        {setWinnerId === team1Id ? team1Name : team2Name}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Go to dashboard when completed */}
        {isCompleted && (
          <div className="mt-6 flex justify-center">
            <Link href="/dashboard">
              <Button className="gap-2 rounded-xl bg-tennis-600 font-semibold hover:bg-tennis-700">
                <FontAwesomeIcon icon={faGauge} className="h-4 w-4" />
                Back to Dashboard
              </Button>
            </Link>
          </div>
        )}
      </div>

      <MatchCompleteModal
        open={showCompleteModal}
        onClose={() => setShowCompleteModal(false)}
        winnerName={winnerId === team1Id ? team1Name : team2Name}
        team1Sets={team1Sets}
        team2Sets={team2Sets}
        sets={match.sets.map((s) => ({
          setNumber: s.setNumber,
          team1Games: s.team1Games,
          team2Games: s.team2Games,
        }))}
        matchId={matchId}
      />
    </div>
  );
}
