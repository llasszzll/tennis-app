"use client";

import { useSession } from "next-auth/react";
import { useRouter, useParams } from "next/navigation";
import { useEffect } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faSpinner, faArrowLeft, faTrophy, faCircleExclamation } from "@fortawesome/free-solid-svg-icons";
import { Button } from "@/components/ui/button";

interface PopulatedPlayer {
  _id: string;
  fullName: string;
}

interface PointRecord {
  winner: string;
  isDoubleFault: boolean;
  pointNumber: number;
}

interface GameRecord {
  gameNumber: number;
  server: string;
  points: PointRecord[];
  winner?: string;
  isTiebreak: boolean;
}

interface SetRecord {
  setNumber: number;
  games: GameRecord[];
  team1Games: number;
  team2Games: number;
  winner?: string;
}

interface MatchDetail {
  _id: string;
  players: Array<{
    player: PopulatedPlayer;
    name: string;
    side: "team1" | "team2";
  }>;
  sets: SetRecord[];
  winner?: PopulatedPlayer;
  status: string;
  createdAt: string;
  endTime?: string;
  config: { bestOf: number; gamesPerSet: number };
}

async function fetchMatch(id: string): Promise<MatchDetail> {
  const res = await fetch(`/api/matches/${id}`);
  if (!res.ok) throw new Error("Failed to fetch match");
  const data = await res.json();
  return data.match;
}

function StatPill({
  label,
  value,
  accent = false,
}: {
  label: string;
  value: string | number;
  accent?: boolean;
}) {
  return (
    <div className={`flex flex-col items-center rounded-xl border px-5 py-3 ${accent ? "border-tennis-200 bg-tennis-50 dark:border-tennis-800 dark:bg-tennis-950/50" : "border-gray-100 bg-white dark:border-gray-800 dark:bg-gray-900"}`}>
      <span className="text-2xl font-black text-gray-900 dark:text-white">{value}</span>
      <span className="mt-0.5 text-[10px] font-semibold uppercase tracking-wider text-gray-400">{label}</span>
    </div>
  );
}

export default function MatchDetailPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const params = useParams();
  const matchId = params.id as string;

  const { data: match, isLoading, error } = useQuery<MatchDetail>({
    queryKey: ["match-detail", matchId],
    queryFn: () => fetchMatch(matchId),
  });

  useEffect(() => {
    if (status === "unauthenticated") router.push("/auth/login");
  }, [status, router]);

  if (status === "loading" || isLoading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <FontAwesomeIcon icon={faSpinner} className="h-8 w-8 animate-spin text-tennis-600" />
      </div>
    );
  }

  if (!session) return null;

  if (error || !match) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 px-4">
        <FontAwesomeIcon icon={faCircleExclamation} className="h-8 w-8 text-gray-400" />
        <p className="text-sm font-semibold text-gray-600 dark:text-gray-400">Match not found.</p>
        <Link href="/dashboard">
          <Button variant="outline" size="sm">Back to Dashboard</Button>
        </Link>
      </div>
    );
  }

  const team1 = match.players.find((p) => p.side === "team1")!;
  const team2 = match.players.find((p) => p.side === "team2")!;
  const team1Id = team1.player._id;
  const team2Id = team2.player._id;
  const team1Name = team1.name;
  const team2Name = team2.name;

  const team1Sets = match.sets.filter((s) => s.winner === team1Id).length;
  const team2Sets = match.sets.filter((s) => s.winner === team2Id).length;

  // Count double faults per player across all sets/games/points
  let team1DFs = 0;
  let team2DFs = 0;
  for (const set of match.sets) {
    for (const game of set.games) {
      for (const point of game.points) {
        if (point.isDoubleFault) {
          // faulter = the player who did NOT win the point
          if (point.winner === team1Id) team2DFs++;
          else team1DFs++;
        }
      }
    }
  }

  const date = new Date(match.endTime ?? match.createdAt).toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });

  const completedSets = match.sets.filter((s) => s.winner != null);

  return (
    <div className="min-h-[calc(100vh-60px)] bg-gray-50 px-4 py-8 dark:bg-[#050f0a] sm:px-6">
      <div className="mx-auto max-w-2xl space-y-6">

        {/* Back nav */}
        <Link href="/dashboard">
          <button className="flex items-center gap-1.5 text-sm font-medium text-gray-500 transition-colors hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200">
            <FontAwesomeIcon icon={faArrowLeft} className="h-4 w-4" />
            Dashboard
          </button>
        </Link>

        {/* Header card */}
        <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900">
          <div className="border-b border-gray-100 bg-gray-50 px-6 py-4 dark:border-gray-800 dark:bg-gray-900/50">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-widest text-gray-400">Match Result</span>
              <span className="text-xs text-gray-400">{date}</span>
            </div>
          </div>

          <div className="px-6 py-6">
            {/* Players + set score */}
            <div className="mb-6 grid grid-cols-3 items-center gap-4">
              <div className="text-center">
                <p className="text-base font-black text-gray-900 dark:text-white">{team1Name}</p>
                {match.winner?._id === team1Id && (
                  <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-tennis-50 px-2 py-0.5 text-[10px] font-bold text-tennis-700 dark:bg-tennis-950 dark:text-tennis-400">
                    <FontAwesomeIcon icon={faTrophy} className="h-3 w-3" /> Winner
                  </span>
                )}
              </div>
              <div className="text-center">
                <div className="font-score text-4xl font-black text-gray-900 dark:text-white">
                  {team1Sets}<span className="mx-1 text-gray-300 dark:text-gray-600">–</span>{team2Sets}
                </div>
                <p className="mt-1 text-[10px] font-semibold uppercase tracking-wider text-gray-400">Sets</p>
              </div>
              <div className="text-center">
                <p className="text-base font-black text-gray-900 dark:text-white">{team2Name}</p>
                {match.winner?._id === team2Id && (
                  <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-tennis-50 px-2 py-0.5 text-[10px] font-bold text-tennis-700 dark:bg-tennis-950 dark:text-tennis-400">
                    <FontAwesomeIcon icon={faTrophy} className="h-3 w-3" /> Winner
                  </span>
                )}
              </div>
            </div>

            {/* Double faults */}
            <div className="grid grid-cols-3 gap-3">
              <StatPill label="Double Faults" value={team1DFs} />
              <div className="flex items-center justify-center">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-gray-300 dark:text-gray-600">vs</span>
              </div>
              <StatPill label="Double Faults" value={team2DFs} />
            </div>
          </div>
        </div>

        {/* Set-by-set breakdown */}
        {completedSets.length > 0 && (
          <div>
            <h2 className="mb-3 text-[10px] font-bold uppercase tracking-widest text-gray-400">Set Scores</h2>
            <div className="space-y-2">
              {completedSets.map((set) => {
                const t1Won = set.winner === team1Id;
                return (
                  <div
                    key={set.setNumber}
                    className="flex items-center rounded-xl border border-gray-100 bg-white px-5 py-3 shadow-sm dark:border-gray-800 dark:bg-gray-900"
                  >
                    <span className="w-14 text-xs font-bold uppercase tracking-wider text-gray-400">Set {set.setNumber}</span>
                    <div className="flex flex-1 items-center justify-center gap-4">
                      <span className={`font-score text-xl font-black ${t1Won ? "text-tennis-600 dark:text-tennis-400" : "text-gray-400"}`}>
                        {set.team1Games}
                      </span>
                      <span className="text-gray-200 dark:text-gray-700">–</span>
                      <span className={`font-score text-xl font-black ${!t1Won ? "text-tennis-600 dark:text-tennis-400" : "text-gray-400"}`}>
                        {set.team2Games}
                      </span>
                    </div>
                    <span className="w-20 text-right text-xs font-semibold text-gray-400">
                      {t1Won ? team1Name : team2Name}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Per-set game breakdown */}
        {match.sets.map((set, si) => (
          <div key={si}>
            <h2 className="mb-3 text-[10px] font-bold uppercase tracking-widest text-gray-400">
              Set {set.setNumber} — Games
            </h2>
            <div className="space-y-1.5">
              {set.games.map((game) => {
                const t1Pts = game.points.filter((p) => p.winner === team1Id).length;
                const t2Pts = game.points.filter((p) => p.winner === team2Id).length;
                const t1Won = game.winner === team1Id;
                const t2Won = game.winner === team2Id;
                return (
                  <div
                    key={game.gameNumber}
                    className="flex items-center rounded-lg border border-gray-100 bg-white px-4 py-2.5 dark:border-gray-800 dark:bg-gray-900"
                  >
                    <span className="w-16 text-xs font-bold uppercase tracking-wider text-gray-400">
                      Game {game.gameNumber}
                    </span>
                    <div className="flex flex-1 items-center justify-center gap-3">
                      <span className={`text-sm font-black ${t1Won ? "text-tennis-600 dark:text-tennis-400" : "text-gray-400"}`}>
                        {t1Pts} pts
                      </span>
                      <span className="text-gray-200 dark:text-gray-700">·</span>
                      <span className={`text-sm font-black ${t2Won ? "text-tennis-600 dark:text-tennis-400" : "text-gray-400"}`}>
                        {t2Pts} pts
                      </span>
                    </div>
                    <span className="w-20 text-right text-xs text-gray-400">
                      {game.winner ? (t1Won ? team1Name : team2Name) : "—"}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        ))}

        <div className="flex justify-center pt-2">
          <Link href="/dashboard">
            <Button className="gap-2 rounded-xl bg-tennis-600 font-semibold hover:bg-tennis-700">
              Back to Dashboard
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
