"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { Skeleton } from "@/components/ui/skeleton";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { TennisBall } from "@/components/icons/TennisBall";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faCirclePlus,
  faTrophy,
  faArrowTrendUp,
  faArrowTrendDown,
  faBullseye,
  faCalendar,
  faChevronRight,
  faBolt,
  faUserPlus,
  faShield,
  faArrowRight,
  faCheckDouble,
  faHashtag,
} from "@fortawesome/free-solid-svg-icons";
import { useQuery } from "@tanstack/react-query";
import { InviteModal } from "@/components/InviteModal";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";

interface PendingConfirmation {
  _id: string;
  mySide: "team1" | "team2";
  team1: { _id: string; name: string } | string;
  team2: { _id: string; name: string } | string;
  team1GamesWon: number;
  team2GamesWon: number;
  gameType?: string;
  tournament: { _id: string; name: string; club: string } | string;
}

interface MatchSummary {
  _id: string;
  players: Array<{
    player: { _id: string; fullName: string };
    name: string;
    side: "team1" | "team2";
  }>;
  sets: Array<{
    setNumber: number;
    team1Games: number;
    team2Games: number;
    winner?: string;
  }>;
  winner?: { _id: string; fullName: string };
  status: string;
  createdAt: string;
  endTime?: string;
  config: { bestOf: number; gamesPerSet: number };
}

async function fetchMatches(signal?: AbortSignal): Promise<MatchSummary[]> {
  const res = await fetch("/api/matches", { signal });
  if (!res.ok) throw new Error("Failed to fetch matches");
  const data = await res.json();
  return data.matches ?? [];
}

function PerformanceChart({
  data,
}: {
  data: { month: string; wins: number; losses: number }[];
}) {
  return (
    <ResponsiveContainer width="100%" height={180}>
      <BarChart data={data} barSize={18} barGap={4}>
        <XAxis dataKey="month" tick={{ fontSize: 10, fontWeight: 600 }} axisLine={false} tickLine={false} />
        <YAxis allowDecimals={false} tick={{ fontSize: 10 }} axisLine={false} tickLine={false} width={24} />
        <Tooltip
          contentStyle={{ borderRadius: 8, fontSize: 12, border: "1px solid #e5e7eb" }}
          cursor={{ fill: "rgba(0,0,0,0.04)" }}
        />
        <Legend wrapperStyle={{ fontSize: 11, paddingTop: 8 }} />
        <Bar dataKey="wins" name="Wins" fill="#16a34a" radius={[4, 4, 0, 0]} />
        <Bar dataKey="losses" name="Losses" fill="#ef4444" radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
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
    <div className="relative overflow-hidden rounded-2xl border border-gray-100 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-900">
      <div className={`absolute right-0 top-0 h-20 w-20 translate-x-6 -translate-y-6 rounded-full opacity-10 ${accent}`} />
      <div className={`mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl ${accent} bg-opacity-10`}>
        {icon}
      </div>
      <p className="text-3xl font-black tracking-tight text-gray-900 dark:text-white">{value}</p>
      <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">{label}</p>
    </div>
  );
}

function MatchCard({ match }: { match: MatchSummary }) {
  const team1 = match.players.find((p) => p.side === "team1");
  const team2 = match.players.find((p) => p.side === "team2");
  const team1Name = team1?.name ?? "Team 1";
  const team2Name = team2?.name ?? "Team 2";

  const team1Sets = match.sets.filter((s) => s.winner === team1?.player?._id).length;
  const team2Sets = match.sets.filter((s) => s.winner === team2?.player?._id).length;
  const isWin = !!(match.winner?._id && team1?.player?._id && match.winner._id === team1.player._id);

  const setScores = match.sets.map((s) => `${s.team1Games}–${s.team2Games}`).join(", ");

  const date = new Date(match.endTime ?? match.createdAt).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  const href = match.status === "completed"
    ? `/match/${match._id}`
    : `/match/live/${match._id}`;

  return (
    <Link href={href} className="group block">
      <div className="flex items-center gap-4 rounded-xl border border-gray-100 bg-white p-4 shadow-sm transition-all duration-200 hover:border-tennis-200 hover:shadow-md dark:border-gray-800 dark:bg-gray-900 dark:hover:border-tennis-700">
        {/* Result badge */}
        <div
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-2 font-black text-xs ${
            isWin
              ? "border-tennis-200 bg-tennis-50 text-tennis-700 dark:border-tennis-800 dark:bg-tennis-950 dark:text-tennis-400"
              : "border-red-100 bg-red-50 text-red-500 dark:border-red-900/30 dark:bg-red-950/30 dark:text-red-400"
          }`}
        >
          {isWin ? "W" : "L"}
        </div>

        {/* Match info */}
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline gap-1.5">
            <span className={`truncate text-sm font-bold ${isWin ? "text-gray-900 dark:text-white" : "text-gray-500 dark:text-gray-400"}`}>
              {team1Name}
            </span>
            <span className="text-xs text-gray-300 dark:text-gray-600">vs</span>
            <span className="truncate text-sm font-semibold text-gray-600 dark:text-gray-300">{team2Name}</span>
          </div>
          <div className="mt-1 flex items-center gap-2 text-xs text-gray-400">
            <span className="font-mono font-semibold text-gray-500 dark:text-gray-400">{setScores}</span>
            <span className="text-gray-200 dark:text-gray-700">·</span>
            <span className="flex items-center gap-1">
              <FontAwesomeIcon icon={faCalendar} className="h-3 w-3" />
              {date}
            </span>
          </div>
        </div>

        {/* Set score */}
        <div className="shrink-0 text-right">
          <p className={`text-xl font-black ${isWin ? "text-tennis-600 dark:text-tennis-400" : "text-gray-400"}`}>
            {team1Sets}–{team2Sets}
          </p>
          <p className="text-[10px] uppercase tracking-wider text-gray-400">Sets</p>
        </div>

        <FontAwesomeIcon icon={faChevronRight} className="h-4 w-4 shrink-0 text-gray-300 transition-transform group-hover:translate-x-0.5 dark:text-gray-600" />
      </div>
    </Link>
  );
}

export default function DashboardPage() {
  const { session, status } = useRequireAuth();
  const router = useRouter();
  const [filter, setFilter] = useState<"all" | "won" | "lost">("all");
  const [showInvite, setShowInvite] = useState(false);
  const [pendingConfirmations, setPendingConfirmations] = useState<PendingConfirmation[]>([]);
  const [myClub, setMyClub] = useState<{ _id: string; name: string } | null>(null);
  const [matchIdInput, setMatchIdInput] = useState("");
  const [matchIdError, setMatchIdError] = useState("");
  const [matchIdLoading, setMatchIdLoading] = useState(false);

  const { data: matches = [], isLoading: matchesLoading } = useQuery<MatchSummary[]>({
    queryKey: ["dashboard-matches"],
    queryFn: ({ signal }) => fetchMatches(signal),
  });

  useEffect(() => {
    fetch("/api/me/pending-confirmations")
      .then((r) => r.json())
      .then((d) => setPendingConfirmations(d.matches ?? []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    fetch("/api/me/clubs")
      .then((r) => r.json())
      .then((d) => setMyClub(d.clubs?.[0] ?? null))
      .catch(() => {});
  }, []);

  if (status === "loading") {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-tennis-100 border-t-tennis-600" />
      </div>
    );
  }

  if (!session) return null;

  async function handleMatchIdJoin(e: React.FormEvent) {
    e.preventDefault();
    const id = matchIdInput.trim();
    if (!id) return;
    setMatchIdLoading(true);
    setMatchIdError("");
    try {
      const res = await fetch(`/api/matches/${id}`);
      if (!res.ok) {
        setMatchIdError("Match not found. Check the ID and try again.");
        return;
      }
      router.push(`/match/live/${id}`);
    } catch {
      setMatchIdError("Something went wrong. Please try again.");
    } finally {
      setMatchIdLoading(false);
    }
  }

  const completedMatches = matches.filter((m) => m.status === "completed");
  const inProgressMatches = matches.filter((m) => m.status === "in_progress");

  const wins = completedMatches.filter((m) => {
    const team1Player = m.players.find((p) => p.side === "team1");
    return !!(m.winner?._id && team1Player?.player?._id && m.winner._id === team1Player.player._id);
  }).length;
  const losses = completedMatches.length - wins;
  const winRate = completedMatches.length > 0 ? Math.round((wins / completedMatches.length) * 100) : 0;

  // Analytics: monthly win/loss chart data (last 6 months)
  const monthlyMap: Record<string, { month: string; wins: number; losses: number }> = {};
  for (const m of completedMatches) {
    const key = new Date(m.endTime ?? m.createdAt).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
    });
    if (!monthlyMap[key]) monthlyMap[key] = { month: key, wins: 0, losses: 0 };
    const team1Player = m.players.find((p) => p.side === "team1");
    const isWin = !!(m.winner?._id && team1Player?.player?._id && m.winner._id === team1Player.player._id);
    if (isWin) monthlyMap[key].wins++;
    else monthlyMap[key].losses++;
  }
  const chartData = Object.values(monthlyMap).slice(-6);

  // Analytics: set win percentage
  let totalSets = 0;
  let setsWon = 0;
  for (const m of completedMatches) {
    const team1Player = m.players.find((p) => p.side === "team1");
    for (const s of m.sets) {
      if (s.winner) {
        totalSets++;
        if (s.winner === team1Player?.player?._id) setsWon++;
      }
    }
  }
  const setWinPct = totalSets > 0 ? Math.round((setsWon / totalSets) * 100) : 0;

  const displayedMatches = completedMatches.filter((m) => {
    const team1Player = m.players.find((p) => p.side === "team1");
    const isWin = !!(m.winner?._id && team1Player?.player?._id && m.winner._id === team1Player.player._id);
    if (filter === "won") return isWin;
    if (filter === "lost") return !isWin;
    return true;
  });

  const firstName = session.user?.name?.split(" ")[0] ?? "Player";

  return (
    <div className="min-h-[calc(100vh-60px)] bg-gray-50 dark:bg-[#050f0a]">
      <div className="mx-auto max-w-5xl space-y-8 px-4 py-8 sm:px-6">

        {/* Header */}
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-2xl font-black tracking-tight text-gray-900 dark:text-white sm:text-3xl">
              Hey, {firstName} 👋
            </h1>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              {completedMatches.length > 0
                ? `You've played ${completedMatches.length} match${completedMatches.length === 1 ? "" : "es"} — keep it up!`
                : "Ready for your first match?"}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              onClick={() => setShowInvite(true)}
              className="hidden gap-1.5 rounded-xl border-gray-200 text-sm font-semibold text-gray-600 hover:border-tennis-300 hover:text-tennis-600 sm:flex dark:border-gray-700"
            >
              <FontAwesomeIcon icon={faUserPlus} className="h-4 w-4" />
              Invite Player
            </Button>
            <Link href="/match/new">
              <Button className="gap-2 rounded-xl bg-tennis-600 font-semibold shadow-sm hover:bg-tennis-700">
                <FontAwesomeIcon icon={faCirclePlus} className="h-4 w-4" />
                <span className="hidden sm:inline">New Match</span>
              </Button>
            </Link>
          </div>
        </div>

        {/* Match ID entry — join a match shared by another player */}
        <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
          <div className="mb-3 flex items-center gap-2">
            <FontAwesomeIcon icon={faHashtag} className="h-4 w-4 text-tennis-500" />
            <h2 className="text-sm font-bold text-gray-900 dark:text-white">Join a Match</h2>
            <span className="text-xs text-gray-400">Enter a match ID shared with you to score it</span>
          </div>
          <form onSubmit={handleMatchIdJoin} className="flex items-center gap-2">
            <input
              className="flex-1 rounded-xl border border-gray-200 bg-gray-50 px-3 py-2 text-sm font-mono text-gray-900 placeholder-gray-400 focus:border-tennis-400 focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-white"
              placeholder="Paste match ID here…"
              value={matchIdInput}
              onChange={(e) => { setMatchIdInput(e.target.value); setMatchIdError(""); }}
              spellCheck={false}
              autoCorrect="off"
              autoCapitalize="off"
            />
            <Button
              type="submit"
              disabled={matchIdLoading || !matchIdInput.trim()}
              className="shrink-0 gap-1.5 rounded-xl bg-tennis-600 px-4 text-sm font-semibold text-white hover:bg-tennis-700 disabled:opacity-50"
            >
              {matchIdLoading ? (
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
              ) : (
                <>
                  <FontAwesomeIcon icon={faArrowRight} className="h-3.5 w-3.5" />
                  Go
                </>
              )}
            </Button>
          </form>
          {matchIdError && <p className="mt-2 text-xs text-red-500">{matchIdError}</p>}
        </div>

        {/* Pending tournament confirmations */}
        {pendingConfirmations.length > 0 && (
          <div>
            <h2 className="mb-3 text-xs font-semibold uppercase tracking-widest text-gray-400">Awaiting Your Confirmation</h2>
            <div className="space-y-2">
              {pendingConfirmations.map((pc) => {
                const t1 = typeof pc.team1 === "object" ? pc.team1 : null;
                const t2 = typeof pc.team2 === "object" ? pc.team2 : null;
                const tourney = typeof pc.tournament === "object" ? pc.tournament : null;
                const confirmUrl = tourney
                  ? `/club/${tourney.club}/tournament/${tourney._id}/match/${pc._id}`
                  : "#";
                return (
                  <Link key={pc._id} href={confirmUrl} className="group block">
                    <div className="flex items-center gap-4 rounded-xl border-2 border-blue-200 bg-blue-50 p-4 transition-all hover:border-blue-400 hover:bg-blue-100 dark:border-blue-800 dark:bg-blue-950/40 dark:hover:bg-blue-950/60">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white">
                        <FontAwesomeIcon icon={faCheckDouble} className="h-5 w-5" />
                      </div>
                      <div className="flex-1">
                        <p className="text-sm font-bold text-blue-900 dark:text-blue-200">
                          {t1?.name ?? "Team 1"} <span className="font-black text-blue-600">{pc.team1GamesWon}–{pc.team2GamesWon}</span> {t2?.name ?? "Team 2"}
                        </p>
                        <p className="text-xs text-blue-600 dark:text-blue-400">
                          {tourney?.name ?? "Tournament"} · Tap to confirm score as team lead
                        </p>
                      </div>
                      <FontAwesomeIcon icon={faChevronRight} className="h-4 w-4 text-blue-400 transition-transform group-hover:translate-x-0.5" />
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        )}

        {/* In-progress matches banner */}
        {inProgressMatches.length > 0 && (
          <div>
            <h2 className="mb-3 text-xs font-semibold uppercase tracking-widest text-gray-400">In Progress</h2>
            <div className="space-y-2">
              {inProgressMatches.map((match) => {
                const t1 = match.players.find((p) => p.side === "team1");
                const t2 = match.players.find((p) => p.side === "team2");
                return (
                  <Link key={match._id} href={`/match/live/${match._id}`} className="group block">
                    <div className="flex items-center gap-4 rounded-xl border-2 border-tennis-200 bg-tennis-50 p-4 transition-all hover:border-tennis-400 hover:bg-tennis-100 dark:border-tennis-800 dark:bg-tennis-950/50">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-tennis-600 text-white">
                        <FontAwesomeIcon icon={faBolt} className="h-5 w-5" />
                      </div>
                      <div className="flex-1">
                        <p className="text-sm font-bold text-tennis-800 dark:text-tennis-200">
                          {t1?.name} <span className="font-normal text-tennis-500">vs</span> {t2?.name}
                        </p>
                        <p className="text-xs text-tennis-600 dark:text-tennis-400">Match in progress — tap to continue scoring</p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="h-2 w-2 rounded-full bg-tennis-500 animate-pulse" />
                        <span className="text-xs font-semibold text-tennis-600 dark:text-tennis-400">Live</span>
                        <FontAwesomeIcon icon={faChevronRight} className="h-4 w-4 text-tennis-400 transition-transform group-hover:translate-x-0.5" />
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        )}

        {/* Stats */}
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <StatCard
            label="Matches played"
            value={completedMatches.length}
            icon={<FontAwesomeIcon icon={faTrophy} className="h-5 w-5 text-amber-500" />}
            accent="bg-amber-500"
          />
          <StatCard
            label="Wins"
            value={wins}
            icon={<FontAwesomeIcon icon={faArrowTrendUp} className="h-5 w-5 text-tennis-600" />}
            accent="bg-tennis-500"
          />
          <StatCard
            label="Losses"
            value={losses}
            icon={<FontAwesomeIcon icon={faArrowTrendDown} className="h-5 w-5 text-red-500" />}
            accent="bg-red-500"
          />
          <StatCard
            label="Win rate"
            value={`${winRate}%`}
            icon={<FontAwesomeIcon icon={faBullseye} className="h-5 w-5 text-blue-500" />}
            accent="bg-blue-500"
          />
        </div>

        {/* Club CTA — dynamic: show club link if admin, otherwise show create-club prompt */}
        {myClub ? (
          <div className="grid grid-cols-2 gap-3">
            <Link href={`/club/${myClub._id}/admin`} className="group">
              <div className="flex items-center justify-between rounded-2xl border border-tennis-200 dark:border-tennis-800/50 bg-tennis-50 dark:bg-tennis-900/20 px-5 py-4 transition hover:border-tennis-400 hover:bg-tennis-100 dark:hover:bg-tennis-900/30">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-tennis-600 text-white">
                    <FontAwesomeIcon icon={faShield} className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-gray-900 dark:text-white">{myClub.name}</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">Tournament Day</p>
                  </div>
                </div>
                <FontAwesomeIcon icon={faArrowRight} className="h-4 w-4 shrink-0 text-tennis-500 transition-transform group-hover:translate-x-0.5" />
              </div>
            </Link>
            <Link href={`/club/${myClub._id}/dashboard`} className="group">
              <div className="flex items-center justify-between rounded-2xl border border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-900 px-5 py-4 transition hover:border-tennis-300 hover:bg-gray-50 dark:hover:border-tennis-700">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300">
                    <FontAwesomeIcon icon={faShield} className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-gray-900 dark:text-white">Club Settings</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">Members &amp; tournaments</p>
                  </div>
                </div>
                <FontAwesomeIcon icon={faArrowRight} className="h-4 w-4 shrink-0 text-gray-400 transition-transform group-hover:translate-x-0.5" />
              </div>
            </Link>
          </div>
        ) : (
          <Link href="/club/new">
            <div className="group flex items-center justify-between rounded-2xl border border-tennis-200 dark:border-tennis-800/50 bg-tennis-50 dark:bg-tennis-900/20 px-5 py-4 transition hover:border-tennis-400 hover:bg-tennis-100 dark:hover:bg-tennis-900/30">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-tennis-600 text-white">
                  <FontAwesomeIcon icon={faShield} className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-sm font-bold text-gray-900 dark:text-white">Manage a Tennis Club?</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">Create a club — run tournaments, manage players</p>
                </div>
              </div>
              <FontAwesomeIcon icon={faArrowRight} className="h-4 w-4 text-tennis-500 transition-transform group-hover:translate-x-0.5" />
            </div>
          </Link>
        )}

        {/* Performance analytics */}
        {completedMatches.length > 1 && (
          <div>
            <h2 className="mb-4 text-lg font-black text-gray-900 dark:text-white">Performance</h2>
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="sm:col-span-2 rounded-2xl border border-gray-100 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
                <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-gray-400">Win / Loss by Month</p>
                <PerformanceChart data={chartData} />
              </div>
              <div className="flex flex-col items-center justify-center rounded-2xl border border-gray-100 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
                <p className="mb-2 text-[10px] font-semibold uppercase tracking-widest text-gray-400">Set Win Rate</p>
                <p className="font-score text-5xl font-black text-gray-900 dark:text-white">{setWinPct}%</p>
                <p className="mt-2 text-xs text-gray-400">{setsWon} of {totalSets} sets</p>
              </div>
            </div>
          </div>
        )}

        {/* Match history */}
        <div>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-black text-gray-900 dark:text-white">Match History</h2>
            {completedMatches.length > 0 && (
              <div className="flex gap-1 rounded-lg border border-gray-100 bg-white p-1 shadow-sm dark:border-gray-800 dark:bg-gray-900">
                {(["all", "won", "lost"] as const).map((f) => (
                  <button
                    key={f}
                    onClick={() => setFilter(f)}
                    className={`rounded-md px-3 py-1 text-xs font-semibold capitalize transition-all ${
                      filter === f
                        ? "bg-tennis-600 text-white shadow-sm"
                        : "text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
            )}
          </div>

          {matchesLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="flex items-center gap-4 rounded-xl border border-gray-100 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
                  <Skeleton className="h-10 w-10 shrink-0 rounded-xl" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-4 w-40" />
                    <Skeleton className="h-3 w-24" />
                  </div>
                  <Skeleton className="h-8 w-12 rounded-lg" />
                </div>
              ))}
            </div>
          ) : displayedMatches.length > 0 ? (
            <div className="space-y-2">
              {displayedMatches.map((match) => (
                <MatchCard key={match._id} match={match} />
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-gray-200 bg-white py-16 text-center dark:border-gray-700 dark:bg-gray-900">
              <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-gray-50 dark:bg-gray-800">
                <TennisBall className="h-8 w-8 text-gray-300 dark:text-gray-600" />
              </div>
              <p className="mb-1 text-sm font-semibold text-gray-600 dark:text-gray-300">
                {filter === "all" ? "No matches yet" : `No ${filter} matches`}
              </p>
              <p className="mb-6 text-xs text-gray-400">
                {filter === "all" ? "Create your first match to get started" : `Try a different filter`}
              </p>
              {filter === "all" && (
                <Link href="/match/new">
                  <Button size="sm" className="gap-2 rounded-full bg-tennis-600 font-semibold hover:bg-tennis-700">
                    <FontAwesomeIcon icon={faCirclePlus} className="h-4 w-4" />
                    Create Match
                  </Button>
                </Link>
              )}
            </div>
          )}
        </div>
      </div>
      <InviteModal open={showInvite} onClose={() => setShowInvite(false)} />
    </div>
  );
}
