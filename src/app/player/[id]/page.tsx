"use client";

import { useParams } from "next/navigation";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { Skeleton } from "@/components/ui/skeleton";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faSpinner,
  faArrowLeft,
  faTrophy,
  faArrowTrendUp,
  faArrowTrendDown,
  faBullseye,
  faTriangleExclamation,
  faCalendar,
  faChevronRight,
} from "@fortawesome/free-solid-svg-icons";

interface PlayerStats {
  wins: number;
  losses: number;
  totalDoubleFaults: number;
}

interface PlayerData {
  _id: string;
  fullName: string;
  stats: PlayerStats;
}

interface MatchSummary {
  _id: string;
  players: Array<{
    player: { _id: string; fullName: string };
    name: string;
    side: "team1" | "team2";
  }>;
  sets: Array<{ setNumber: number; team1Games: number; team2Games: number; winner?: string }>;
  winner?: { _id: string; fullName: string };
  status: string;
  createdAt: string;
  endTime?: string;
}

interface PlayerResponse {
  player: PlayerData;
  matches: MatchSummary[];
  setsWon: number;
  setsLost: number;
}

async function fetchPlayer(id: string, signal?: AbortSignal): Promise<PlayerResponse> {
  const res = await fetch(`/api/players/${id}`, { signal });
  if (!res.ok) throw new Error("Failed to fetch player");
  return res.json();
}

function StatCard({
  label,
  value,
  icon,
  accent,
}: {
  label: string;
  value: string | number;
  icon: React.ReactNode;
  accent: string;
}) {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-gray-100 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
      <div className={`absolute right-0 top-0 h-16 w-16 translate-x-4 -translate-y-4 rounded-full opacity-10 ${accent}`} />
      <div className={`mb-2 inline-flex h-9 w-9 items-center justify-center rounded-xl ${accent} bg-opacity-10`}>
        {icon}
      </div>
      <p className="text-2xl font-black tracking-tight text-gray-900 dark:text-white">{value}</p>
      <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">{label}</p>
    </div>
  );
}

export default function PlayerProfilePage() {
  const { session, status } = useRequireAuth();
  const params = useParams();
  const playerId = params.id as string;

  const { data, isLoading, error } = useQuery<PlayerResponse>({
    queryKey: ["player", playerId],
    queryFn: ({ signal }) => fetchPlayer(playerId, signal),
  });

  if (status === "loading") {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <FontAwesomeIcon icon={faSpinner} className="h-8 w-8 animate-spin text-tennis-600" />
      </div>
    );
  }

  if (!session) return null;

  if (isLoading) {
    return (
      <div className="min-h-[calc(100vh-60px)] bg-gray-50 px-4 py-8 dark:bg-[#050f0a] sm:px-6">
        <div className="mx-auto max-w-3xl space-y-8">
          <Skeleton className="h-4 w-24" />
          <div className="space-y-3">
            <Skeleton className="h-14 w-14 rounded-2xl" />
            <Skeleton className="h-8 w-48" />
            <Skeleton className="h-4 w-24" />
          </div>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            {[...Array(6)].map((_, i) => <Skeleton key={i} className="h-24 rounded-2xl" />)}
          </div>
          <div className="space-y-2">
            {[1, 2, 3].map((i) => <Skeleton key={i} className="h-16 rounded-xl" />)}
          </div>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 px-4">
        <p className="text-sm font-semibold text-gray-500">Player not found.</p>
        <Link href="/dashboard" className="text-sm font-semibold text-tennis-600 hover:underline">
          Back to Dashboard
        </Link>
      </div>
    );
  }

  const { player, matches, setsWon, setsLost } = data;
  const { wins, losses, totalDoubleFaults } = player.stats;
  const totalMatches = wins + losses;
  const winRate = totalMatches > 0 ? Math.round((wins / totalMatches) * 100) : 0;

  return (
    <div className="min-h-[calc(100vh-60px)] bg-gray-50 px-4 py-8 dark:bg-[#050f0a] sm:px-6">
      <div className="mx-auto max-w-3xl space-y-8">

        {/* Back */}
        <Link href="/dashboard">
          <button className="flex items-center gap-1.5 text-sm font-medium text-gray-500 transition-colors hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200">
            <FontAwesomeIcon icon={faArrowLeft} className="h-4 w-4" />
            Dashboard
          </button>
        </Link>

        {/* Player header */}
        <div>
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-tennis-600 text-white shadow-sm">
            <span className="text-xl font-black">
              {player.fullName.split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase()}
            </span>
          </div>
          <h1 className="mt-3 text-2xl font-black tracking-tight text-gray-900 dark:text-white sm:text-3xl">
            {player.fullName}
          </h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            {totalMatches} match{totalMatches !== 1 ? "es" : ""} played
          </p>
        </div>

        {/* Stats grid */}
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          <StatCard label="Wins" value={wins} icon={<FontAwesomeIcon icon={faArrowTrendUp} className="h-4 w-4 text-tennis-600" />} accent="bg-tennis-500" />
          <StatCard label="Losses" value={losses} icon={<FontAwesomeIcon icon={faArrowTrendDown} className="h-4 w-4 text-red-500" />} accent="bg-red-500" />
          <StatCard label="Win Rate" value={`${winRate}%`} icon={<FontAwesomeIcon icon={faBullseye} className="h-4 w-4 text-blue-500" />} accent="bg-blue-500" />
          <StatCard label="Sets Won" value={setsWon} icon={<FontAwesomeIcon icon={faTrophy} className="h-4 w-4 text-amber-500" />} accent="bg-amber-500" />
          <StatCard label="Sets Lost" value={setsLost} icon={<FontAwesomeIcon icon={faArrowTrendDown} className="h-4 w-4 text-orange-400" />} accent="bg-orange-400" />
          <StatCard label="Double Faults" value={totalDoubleFaults} icon={<FontAwesomeIcon icon={faTriangleExclamation} className="h-4 w-4 text-red-400" />} accent="bg-red-400" />
        </div>

        {/* Match history */}
        <div>
          <h2 className="mb-4 text-lg font-black text-gray-900 dark:text-white">Recent Matches</h2>
          {matches.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-gray-200 bg-white py-12 text-center dark:border-gray-700 dark:bg-gray-900">
              <p className="text-sm text-gray-400">No completed matches yet</p>
            </div>
          ) : (
            <div className="space-y-2">
              {matches.map((match) => {
                const mySlot = match.players.find((p) => p.player._id === playerId);
                const oppSlot = match.players.find((p) => p.player._id !== playerId);
                const isWin = !!(match.winner?._id && match.winner._id === playerId);
                const setScores = match.sets.map((s) => `${s.team1Games}–${s.team2Games}`).join(", ");
                const date = new Date(match.endTime ?? match.createdAt).toLocaleDateString("en-US", {
                  month: "short", day: "numeric", year: "numeric",
                });
                const href = match.status === "completed" ? `/match/${match._id}` : `/match/live/${match._id}`;
                return (
                  <Link key={match._id} href={href} className="group block">
                    <div className="flex items-center gap-4 rounded-xl border border-gray-100 bg-white p-4 shadow-sm transition-all hover:border-tennis-200 hover:shadow-md dark:border-gray-800 dark:bg-gray-900">
                      <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 font-black text-xs ${isWin ? "border-tennis-200 bg-tennis-50 text-tennis-700 dark:border-tennis-800 dark:bg-tennis-950 dark:text-tennis-400" : "border-red-100 bg-red-50 text-red-500 dark:border-red-900/30 dark:bg-red-950/30 dark:text-red-400"}`}>
                        {isWin ? "W" : "L"}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline gap-1.5">
                          <span className="truncate text-sm font-bold text-gray-900 dark:text-white">{mySlot?.name ?? "Me"}</span>
                          <span className="text-xs text-gray-300 dark:text-gray-600">vs</span>
                          <span className="truncate text-sm font-semibold text-gray-500">{oppSlot?.name ?? "Opponent"}</span>
                        </div>
                        <div className="mt-1 flex items-center gap-2 text-xs text-gray-400">
                          <span className="font-mono font-semibold text-gray-500">{setScores}</span>
                          <span className="text-gray-200 dark:text-gray-700">·</span>
                          <span className="flex items-center gap-1"><FontAwesomeIcon icon={faCalendar} className="h-3 w-3" />{date}</span>
                        </div>
                      </div>
                      <FontAwesomeIcon icon={faChevronRight} className="h-4 w-4 shrink-0 text-gray-300 transition-transform group-hover:translate-x-0.5" />
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
