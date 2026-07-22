"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faPlus,
  faTrophy,
  faBolt,
  faUsers,
  faCheckCircle,
  faHourglassHalf,
  faShareNodes,
  faCopy,
  faCheck,
  faLock,
  faGlobe,
} from "@fortawesome/free-solid-svg-icons";

interface TeamPlayer {
  player: { _id: string; fullName: string; gender: string };
  gender: string;
  isLead: boolean;
}
interface Team { _id: string; name: string; players: TeamPlayer[]; totalGamesWon: number; totalGamesAgainst: number; }
interface LiveScore { team1Raw: number; team2Raw: number }
interface TMatch { _id: string; team1: string | Team; team2: string | Team; round: number; gameType?: string; status: string; team1GamesWon: number; team2GamesWon: number; winner?: string; liveScore?: LiveScore | null; }

const RAW: Record<number, string> = { 0: "0", 1: "15", 2: "30", 3: "40" };
function gameLabel(t1: number, t2: number): string {
  if (t1 >= 3 && t2 >= 3) {
    if (t1 === t2) return "Deuce";
    return t1 > t2 ? "Adv–40" : "40–Adv";
  }
  return `${RAW[t1] ?? t1}–${RAW[t2] ?? t2}`;
}
interface Tournament { _id: string; name: string; date: string; gameTypes: string[]; status: string; timerMinutes: number; publicSharing?: boolean; }

const GAME_TYPES: Record<string, string> = {
  mens_singles: "Men's Singles", womens_singles: "Women's Singles",
  mens_doubles: "Men's Doubles", womens_doubles: "Women's Doubles",
  mixed_doubles: "Mixed Doubles",
};

export default function TournamentPage() {
  const { id: clubId, tid } = useParams<{ id: string; tid: string }>();
  const [tournament, setTournament] = useState<Tournament | null>(null);
  const [teams, setTeams] = useState<Team[]>([]);
  const [matches, setMatches] = useState<TMatch[]>([]);
  const [leaderboard, setLeaderboard] = useState<Team[]>([]);
  const [loading, setLoading] = useState(true);
  const [sharingToggling, setSharingToggling] = useState(false);
  const [copied, setCopied] = useState(false);

  // Add team form
  const [showAddTeam, setShowAddTeam] = useState(false);
  const [teamName, setTeamName] = useState("");
  const [addingTeam, setAddingTeam] = useState(false);

  const load = useCallback(async () => {
    const [tRes, lbRes] = await Promise.all([
      fetch(`/api/tournaments/${tid}`),
      fetch(`/api/tournaments/${tid}/leaderboard`),
    ]);
    if (tRes.ok) {
      const d = await tRes.json();
      setTournament(d.tournament);
      setTeams(d.tournament.teams ?? []);
      // Enrich matches with live score from the last incomplete game
      const enriched = (d.tournament.matches ?? []).map((m: TMatch & { games?: Array<{ team1RawPoints: number; team2RawPoints: number; isComplete: boolean }> }) => {
        const lastGame = m.games?.[m.games.length - 1];
        const liveScore = (lastGame && !lastGame.isComplete)
          ? { team1Raw: lastGame.team1RawPoints, team2Raw: lastGame.team2RawPoints }
          : null;
        return { ...m, liveScore };
      });
      setMatches(enriched);
    }
    if (lbRes.ok) setLeaderboard(await lbRes.json().then((d: { leaderboard: Team[] }) => d.leaderboard));
    setLoading(false);
  }, [tid]);

  useEffect(() => {
    load();
    const interval = setInterval(() => {
      if (tournament?.status === "active") load();
    }, 15000);
    return () => clearInterval(interval);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [load]);

  async function generateSchedule() {
    if (!confirm("Generate round-robin schedule? This cannot be undone.")) return;
    const res = await fetch(`/api/tournaments/${tid}/generate`, { method: "POST" });
    if (res.ok) load();
  }

  async function toggleSharing() {
    if (!tournament) return;
    setSharingToggling(true);
    const res = await fetch(`/api/tournaments/${tid}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ publicSharing: !tournament.publicSharing }),
    });
    if (res.ok) load();
    setSharingToggling(false);
  }

  function copyShareLink() {
    if (typeof window === "undefined") return;
    const url = `${window.location.origin}/public/tournament/${tid}/scores`;
    navigator.clipboard.writeText(url).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  async function addTeam(e: React.FormEvent) {
    e.preventDefault();
    setAddingTeam(true);
    const res = await fetch(`/api/tournaments/${tid}/teams`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: teamName, players: [] }),
    });
    if (res.ok) { setTeamName(""); setShowAddTeam(false); load(); }
    setAddingTeam(false);
  }

  if (loading) return <div className="flex min-h-screen items-center justify-center"><div className="h-8 w-8 animate-spin rounded-full border-4 border-tennis-400 border-t-transparent" /></div>;
  if (!tournament) return <div className="p-8 text-center text-gray-500">Tournament not found.</div>;

  const statusColor: Record<string, string> = { draft: "bg-yellow-100 text-yellow-700", active: "bg-green-100 text-green-700", completed: "bg-gray-100 text-gray-500" };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-[#050f0a] px-4 py-8">
      <div className="mx-auto max-w-5xl space-y-8">

        {/* Header */}
        <div className="flex items-start justify-between">
          <div>
            <div className="flex items-center gap-2.5">
              <FontAwesomeIcon icon={faTrophy} className="h-5 w-5 text-tennis-500" />
              <h1 className="text-2xl font-black text-gray-900 dark:text-white">{tournament.name}</h1>
              <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase tracking-widest ${statusColor[tournament.status]}`}>{tournament.status}</span>
            </div>
            <p className="mt-1 text-sm text-gray-500">
              {(tournament.gameTypes ?? []).map((gt) => GAME_TYPES[gt]).join(" · ")} · {new Date(tournament.date).toLocaleDateString()} · {tournament.timerMinutes}min timer · First to 4 games
            </p>
          </div>
          {tournament.status === "draft" && (
            <Button size="sm" onClick={generateSchedule} disabled={teams.length < 2} className="gap-1.5 rounded-full bg-tennis-600 text-white hover:bg-tennis-700">
              <FontAwesomeIcon icon={faBolt} className="h-3.5 w-3.5" />
              Generate Schedule
            </Button>
          )}
        </div>

        {/* Live score sharing panel */}
        <div className="rounded-2xl border border-gray-100 dark:border-gray-800 bg-white dark:bg-[#070f0a] p-5">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <FontAwesomeIcon
                icon={tournament.publicSharing ? faGlobe : faLock}
                className={`h-4 w-4 ${tournament.publicSharing ? "text-tennis-500" : "text-gray-400"}`}
              />
              <div>
                <p className="text-sm font-bold text-gray-900 dark:text-white">Live Score Sharing</p>
                <p className="text-xs text-gray-400">
                  {tournament.publicSharing
                    ? "Scores are publicly visible — anyone with the link can follow live."
                    : "Scores are private. Enable to share a public live-score link."}
                </p>
              </div>
            </div>
            <button
              onClick={toggleSharing}
              disabled={sharingToggling}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors focus:outline-none disabled:opacity-50 ${tournament.publicSharing ? "bg-tennis-500" : "bg-gray-200 dark:bg-gray-700"}`}
            >
              <span className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${tournament.publicSharing ? "translate-x-6" : "translate-x-1"}`} />
            </button>
          </div>
          {tournament.publicSharing && (
            <div className="mt-3 flex items-center gap-2">
              <input
                readOnly
                value={typeof window !== "undefined" ? `${window.location.origin}/public/tournament/${tid}/scores` : ""}
                className="flex-1 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 px-3 py-1.5 text-xs font-mono text-gray-500 dark:text-gray-400"
              />
              <button
                onClick={copyShareLink}
                className="flex shrink-0 items-center gap-1.5 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-1.5 text-xs font-semibold text-gray-600 hover:border-tennis-300 hover:text-tennis-600"
              >
                <FontAwesomeIcon icon={copied ? faCheck : faCopy} className="h-3 w-3" />
                {copied ? "Copied!" : "Copy"}
              </button>
              <Link href={`/public/tournament/${tid}/scores`} target="_blank" rel="noopener noreferrer">
                <button className="flex shrink-0 items-center gap-1.5 rounded-lg border border-tennis-200 bg-tennis-50 px-3 py-1.5 text-xs font-semibold text-tennis-700 hover:bg-tennis-100 dark:border-tennis-800 dark:bg-tennis-900/20 dark:text-tennis-400">
                  <FontAwesomeIcon icon={faShareNodes} className="h-3 w-3" />
                  Open
                </button>
              </Link>
            </div>
          )}
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          {/* Teams */}
          <div className="rounded-2xl border border-gray-100 dark:border-gray-800 bg-white dark:bg-[#070f0a] p-6">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FontAwesomeIcon icon={faUsers} className="h-4 w-4 text-tennis-500" />
                <h2 className="font-bold text-gray-900 dark:text-white">Teams ({teams.length})</h2>
              </div>
              {tournament.status === "draft" && (
                <button onClick={() => setShowAddTeam(!showAddTeam)} className="text-tennis-600 hover:text-tennis-700">
                  <FontAwesomeIcon icon={faPlus} className="h-4 w-4" />
                </button>
              )}
            </div>

            {showAddTeam && (
              <form onSubmit={addTeam} className="mb-4 flex gap-2">
                <input
                  className="flex-1 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-[#0a1a0f] px-3 py-2 text-sm text-gray-900 dark:text-white focus:border-tennis-400 focus:outline-none"
                  placeholder="Team name"
                  value={teamName}
                  onChange={(e) => setTeamName(e.target.value)}
                  required
                />
                <Button size="sm" type="submit" disabled={addingTeam} className="rounded-xl bg-tennis-600 text-white">Add</Button>
              </form>
            )}

            <div className="space-y-2">
              {teams.length === 0 && <p className="text-sm text-gray-400">No teams yet.</p>}
              {teams.map((t) => (
                <div key={t._id} className="rounded-xl bg-gray-50 dark:bg-[#0a1a0f] px-3 py-2.5">
                  <p className="text-sm font-semibold text-gray-800 dark:text-white">{t.name}</p>
                  <p className="text-[11px] text-gray-400">{t.players.length} player{t.players.length !== 1 ? "s" : ""}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Schedule */}
          <div className="lg:col-span-2 rounded-2xl border border-gray-100 dark:border-gray-800 bg-white dark:bg-[#070f0a] p-6">
            <h2 className="mb-4 font-bold text-gray-900 dark:text-white">Match Schedule</h2>
            {matches.length === 0 ? (
              <p className="text-sm text-gray-400">
                {tournament.status === "draft" ? "Add at least 2 teams then generate the schedule." : "No matches yet."}
              </p>
            ) : (
              <div className="space-y-2">
                {matches.map((m) => {
                  const t1 = typeof m.team1 === "object" ? m.team1 as Team : teams.find((t) => t._id === m.team1);
                  const t2 = typeof m.team2 === "object" ? m.team2 as Team : teams.find((t) => t._id === m.team2);
                  return (
                    <Link key={m._id} href={`/club/${clubId}/tournament/${tid}/match/${m._id}`}>
                      <div className="group flex items-center justify-between rounded-xl bg-gray-50 dark:bg-[#0a1a0f] px-4 py-3 transition hover:bg-tennis-50 dark:hover:bg-tennis-900/20">
                        <div className="flex items-center gap-3 flex-wrap">
                          <span className="text-[11px] font-bold text-gray-400">R{m.round}</span>
                          {m.gameType && <span className="rounded-full bg-gray-100 dark:bg-gray-800 px-2 py-0.5 text-[10px] font-bold text-gray-500 dark:text-gray-400">{GAME_TYPES[m.gameType]}</span>}
                          <span className="text-sm font-semibold text-gray-800 dark:text-white">{t1?.name ?? "TBD"}</span>
                          <span className="text-xs font-black text-tennis-600">{m.team1GamesWon} – {m.team2GamesWon}</span>
                          <span className="text-sm font-semibold text-gray-800 dark:text-white">{t2?.name ?? "TBD"}</span>
                          {m.status === "in_progress" && m.liveScore && (
                            <span className="rounded-full bg-yellow-100 dark:bg-yellow-900/30 px-2 py-0.5 text-[10px] font-black text-yellow-700 dark:text-yellow-400">
                              {gameLabel(m.liveScore.team1Raw, m.liveScore.team2Raw)}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5">
                          {m.status === "completed" && <FontAwesomeIcon icon={faCheckCircle} className="h-3.5 w-3.5 text-green-500" />}
                          {m.status === "in_progress" && <FontAwesomeIcon icon={faHourglassHalf} className="h-3.5 w-3.5 text-yellow-500 animate-pulse" />}
                          <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${statusColor[m.status] ?? "bg-gray-100 text-gray-500"}`}>{m.status.replace("_", " ")}</span>
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Leaderboard */}
        {leaderboard.length > 0 && (
          <div className="rounded-2xl border border-gray-100 dark:border-gray-800 bg-white dark:bg-[#070f0a] p-6">
            <div className="mb-4 flex items-center gap-2">
              <FontAwesomeIcon icon={faTrophy} className="h-4 w-4 text-yellow-500" />
              <h2 className="font-bold text-gray-900 dark:text-white">Leaderboard</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-100 dark:border-gray-800 text-[11px] font-bold uppercase tracking-wider text-gray-400">
                    <th className="pb-2 text-left">Pos</th>
                    <th className="pb-2 text-left">Team</th>
                    <th className="pb-2 text-right">GW</th>
                    <th className="pb-2 text-right">GA</th>
                    <th className="pb-2 text-right">+/-</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50 dark:divide-gray-900">
                  {leaderboard.map((team, i) => (
                    <tr key={team._id} className={i === 0 ? "text-tennis-600 font-semibold" : "text-gray-700 dark:text-gray-300"}>
                      <td className="py-2.5">{i + 1}</td>
                      <td className="py-2.5 font-semibold">{team.name}</td>
                      <td className="py-2.5 text-right">{team.totalGamesWon}</td>
                      <td className="py-2.5 text-right">{team.totalGamesAgainst}</td>
                      <td className="py-2.5 text-right">{team.totalGamesWon - team.totalGamesAgainst >= 0 ? "+" : ""}{team.totalGamesWon - team.totalGamesAgainst}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
