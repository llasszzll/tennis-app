"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faSpinner,
  faTrophy,
  faCircle,
  faCheckCircle,
  faHourglassHalf,
  faCalendar,
  faLock,
} from "@fortawesome/free-solid-svg-icons";
import { TennisScoreLogo } from "@/components/TennisScoreLogo";

interface LiveScore { team1Raw: number; team2Raw: number }
interface MatchRow {
  _id: string;
  round: number;
  gameType?: string;
  status: string;
  team1: { id: string; name: string };
  team2: { id: string; name: string };
  team1GamesWon: number;
  team2GamesWon: number;
  winner?: string | null;
  liveScore?: LiveScore | null;
  timerExpiresAt?: string | null;
}
interface TournamentInfo {
  _id: string;
  name: string;
  date: string;
  status: string;
  gameTypes: string[];
}

const GAME_TYPES: Record<string, string> = {
  mens_singles: "Men's Singles", womens_singles: "Women's Singles",
  mens_doubles: "Men's Doubles", womens_doubles: "Women's Doubles",
  mixed_doubles: "Mixed Doubles",
};
const RAW: Record<number, string> = { 0: "0", 1: "15", 2: "30", 3: "40" };

function gameLabel(t1: number, t2: number): string {
  if (t1 >= 3 && t2 >= 3) {
    if (t1 === t2) return "Deuce";
    return t1 > t2 ? "Adv–40" : "40–Adv";
  }
  return `${RAW[t1] ?? t1}–${RAW[t2] ?? t2}`;
}

function StatusBadge({ status }: { status: string }) {
  if (status === "in_progress") {
    return (
      <span className="flex items-center gap-1 rounded-full bg-yellow-100 px-2 py-0.5 text-[10px] font-bold uppercase text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400">
        <FontAwesomeIcon icon={faHourglassHalf} className="h-2.5 w-2.5 animate-pulse" /> Live
      </span>
    );
  }
  if (status === "completed") {
    return (
      <span className="flex items-center gap-1 rounded-full bg-green-100 px-2 py-0.5 text-[10px] font-bold uppercase text-green-700 dark:bg-green-900/30 dark:text-green-400">
        <FontAwesomeIcon icon={faCheckCircle} className="h-2.5 w-2.5" /> Done
      </span>
    );
  }
  if (status === "pending_confirmation") {
    return (
      <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold uppercase text-amber-700 dark:bg-amber-900/30 dark:text-amber-400">
        Confirming
      </span>
    );
  }
  return (
    <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[10px] font-bold uppercase text-gray-500 dark:bg-gray-800 dark:text-gray-400">
      Scheduled
    </span>
  );
}

export default function PublicTournamentScoresPage() {
  const { id } = useParams<{ id: string }>();
  const [tournament, setTournament] = useState<TournamentInfo | null>(null);
  const [matches, setMatches] = useState<MatchRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [forbidden, setForbidden] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await fetch(`/api/public/tournaments/${id}/scores`);
      if (res.status === 403 || res.status === 404) { setForbidden(true); setLoading(false); return; }
      if (!res.ok) return;
      const data = await res.json();
      setTournament(data.tournament);
      setMatches(data.matches);
      setLastUpdated(new Date());
    } catch {
      // network error — keep showing stale data
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
    const interval = setInterval(load, 15000);
    return () => clearInterval(interval);
  }, [load]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50 dark:bg-[#050f0a]">
        <FontAwesomeIcon icon={faSpinner} className="h-8 w-8 animate-spin text-tennis-500" />
      </div>
    );
  }

  if (forbidden || !tournament) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-gray-50 px-4 text-center dark:bg-[#050f0a]">
        <FontAwesomeIcon icon={faLock} className="h-10 w-10 text-gray-300" />
        <p className="text-lg font-bold text-gray-700 dark:text-gray-300">Scores not available</p>
        <p className="text-sm text-gray-400">The organiser hasn&apos;t enabled public score sharing for this tournament.</p>
      </div>
    );
  }

  const live = matches.filter((m) => m.status === "in_progress");
  const scheduled = matches.filter((m) => m.status === "scheduled");
  const done = matches.filter((m) => m.status === "completed" || m.status === "pending_confirmation");

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-[#050f0a]">
      {/* Header */}
      <div className="border-b border-gray-200 bg-white dark:border-gray-800 dark:bg-[#070f0a] px-4 py-4">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-4">
          <TennisScoreLogo variant="compact" animate={false} />
          <div className="flex items-center gap-1.5 rounded-full bg-tennis-50 px-3 py-1 text-xs font-bold text-tennis-700 dark:bg-tennis-900/20 dark:text-tennis-400">
            <FontAwesomeIcon icon={faCircle} className="h-2 w-2 animate-pulse text-tennis-500" />
            Live Scores
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-3xl px-4 py-6 space-y-6">
        {/* Tournament info */}
        <div>
          <div className="flex items-start justify-between gap-2">
            <div>
              <h1 className="text-2xl font-black text-gray-900 dark:text-white">{tournament.name}</h1>
              <div className="mt-1 flex items-center gap-3 text-sm text-gray-500">
                <span className="flex items-center gap-1">
                  <FontAwesomeIcon icon={faCalendar} className="h-3.5 w-3.5" />
                  {new Date(tournament.date).toLocaleDateString()}
                </span>
                <span>{(tournament.gameTypes ?? []).map((gt) => GAME_TYPES[gt] ?? gt).join(" · ")}</span>
              </div>
            </div>
            {lastUpdated && (
              <p className="shrink-0 text-[10px] text-gray-300 dark:text-gray-600">
                Updated {lastUpdated.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
              </p>
            )}
          </div>
        </div>

        {/* Live matches */}
        {live.length > 0 && (
          <section>
            <h2 className="mb-3 text-xs font-bold uppercase tracking-widest text-yellow-600 dark:text-yellow-400">
              ⚡ Playing Now
            </h2>
            <div className="space-y-2">
              {live.map((m) => <MatchCard key={m._id} match={m} />)}
            </div>
          </section>
        )}

        {/* Scheduled */}
        {scheduled.length > 0 && (
          <section>
            <h2 className="mb-3 text-xs font-bold uppercase tracking-widest text-gray-400">Upcoming</h2>
            <div className="space-y-2">
              {scheduled.map((m) => <MatchCard key={m._id} match={m} />)}
            </div>
          </section>
        )}

        {/* Completed */}
        {done.length > 0 && (
          <section>
            <h2 className="mb-3 text-xs font-bold uppercase tracking-widest text-gray-400">Results</h2>
            <div className="space-y-2">
              {done.map((m) => <MatchCard key={m._id} match={m} />)}
            </div>
          </section>
        )}

        {matches.length === 0 && (
          <p className="py-12 text-center text-sm text-gray-400">No matches scheduled yet.</p>
        )}

        {/* Footer */}
        <div className="pt-4 text-center text-xs text-gray-300 dark:text-gray-700">
          Powered by TennisScore · refreshes every 15 seconds
        </div>
      </div>
    </div>
  );
}

function MatchCard({ match }: { match: MatchRow }) {
  return (
    <div className="rounded-2xl border border-gray-100 bg-white shadow-sm dark:border-gray-800 dark:bg-[#070f0a]">
      <div className="flex items-center justify-between px-4 py-3">
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <span className="shrink-0 text-[11px] font-bold text-gray-400">R{match.round}</span>
          {match.gameType && (
            <span className="shrink-0 rounded-full bg-gray-100 dark:bg-gray-800 px-2 py-0.5 text-[10px] font-bold text-gray-500 dark:text-gray-400">
              {GAME_TYPES[match.gameType] ?? match.gameType}
            </span>
          )}
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span className={`truncate text-sm font-semibold ${match.winner === match.team1.name ? "text-tennis-700 dark:text-tennis-400" : "text-gray-800 dark:text-white"}`}>
                {match.team1.name}
              </span>
              <span className="font-score shrink-0 text-sm font-black text-tennis-600">
                {match.team1GamesWon}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className={`truncate text-sm font-semibold ${match.winner === match.team2.name ? "text-tennis-700 dark:text-tennis-400" : "text-gray-800 dark:text-white"}`}>
                {match.team2.name}
              </span>
              <span className="font-score shrink-0 text-sm font-black text-tennis-600">
                {match.team2GamesWon}
              </span>
            </div>
          </div>
        </div>
        <div className="ml-3 flex shrink-0 flex-col items-end gap-1.5">
          <StatusBadge status={match.status} />
          {match.status === "in_progress" && match.liveScore && (
            <span className="rounded-full bg-yellow-50 px-2 py-0.5 text-[11px] font-black text-yellow-700 dark:bg-yellow-900/20 dark:text-yellow-400">
              {gameLabel(match.liveScore.team1Raw, match.liveScore.team2Raw)}
            </span>
          )}
          {match.winner && (
            <div className="flex items-center gap-1 text-[10px] font-semibold text-gray-400">
              <FontAwesomeIcon icon={faTrophy} className="h-2.5 w-2.5 text-yellow-500" />
              {match.winner}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

