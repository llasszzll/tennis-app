"use client";

import { useState, useEffect, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faArrowRight,
  faArrowLeft,
  faTrophy,
  faXmark,
  faPlus,
  faUsers,
  faUser,
  faMagnifyingGlass,
  faCircleCheck,
  faTrash,
  faShield,
} from "@fortawesome/free-solid-svg-icons";

const GAME_TYPES = [
  { value: "mens_singles", label: "Men's Singles" },
  { value: "womens_singles", label: "Women's Singles" },
  { value: "mens_doubles", label: "Men's Doubles" },
  { value: "womens_doubles", label: "Women's Doubles" },
  { value: "mixed_doubles", label: "Mixed Doubles" },
];

// ── Types ─────────────────────────────────────────────────────────────────────

interface ClubMember {
  player: { _id: string; fullName: string; gender: string; userRef?: string };
  role: string;
}

interface ClubResult {
  _id: string;
  name: string;
}

interface UserSearchResult {
  userId: string;
  name: string;
  surname: string;
  username?: string;
  player: { _id: string; fullName: string; gender: string } | null;
}

interface TeamPlayerDraft {
  playerId?: string;
  name: string;
  email?: string;
  gender: "male" | "female";
  isLead: boolean;
  verified: boolean; // has a platform account
}

interface TeamDraft {
  name: string;
  players: TeamPlayerDraft[];
  entryMode: "club" | "opponent" | "manual";
}

// ── Step 1: Tournament details ─────────────────────────────────────────────────

function StepDetails({
  onNext,
}: {
  onNext: (data: { name: string; date: string; gameTypes: string[]; timerMinutes: number }) => void;
}) {
  const [name, setName] = useState("");
  const [date, setDate] = useState("");
  const [gameTypes, setGameTypes] = useState<string[]>([]);
  const [timerMinutes, setTimerMinutes] = useState(60);
  const [error, setError] = useState("");

  function handleNext(e: React.FormEvent) {
    e.preventDefault();
    if (gameTypes.length === 0) { setError("Select at least one game type."); return; }
    onNext({ name, date, gameTypes, timerMinutes });
  }

  return (
    <form onSubmit={handleNext} className="space-y-5 rounded-2xl border border-gray-100 dark:border-gray-800 bg-white dark:bg-[#070f0a] p-8 shadow-sm">
      <div>
        <label className="mb-1.5 block text-sm font-semibold text-gray-700 dark:text-gray-300">Tournament name</label>
        <input
          className="w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-[#0a1a0f] px-4 py-3 text-sm text-gray-900 dark:text-white focus:border-tennis-400 focus:outline-none focus:ring-2 focus:ring-tennis-400/20"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. Summer Mixed Doubles 2026"
          required
        />
      </div>

      <div>
        <label className="mb-1.5 block text-sm font-semibold text-gray-700 dark:text-gray-300">Date</label>
        <input
          type="date"
          className="w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-[#0a1a0f] px-4 py-3 text-sm text-gray-900 dark:text-white focus:border-tennis-400 focus:outline-none"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          required
        />
      </div>

      <div>
        <label className="mb-1.5 block text-sm font-semibold text-gray-700 dark:text-gray-300">
          Game types <span className="font-normal text-gray-400">(select in play order)</span>
        </label>
        {gameTypes.length > 0 && (
          <div className="mb-3 space-y-1.5">
            {gameTypes.map((gt, i) => (
              <div key={i} className="flex items-center gap-2 rounded-xl border border-tennis-400 bg-tennis-50 dark:bg-tennis-900/20 px-3 py-2">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-tennis-600 text-[10px] font-black text-white">{i + 1}</span>
                <span className="flex-1 text-sm font-medium text-gray-800 dark:text-white">
                  {GAME_TYPES.find((g) => g.value === gt)?.label ?? gt}
                </span>
                <button type="button" onClick={() => setGameTypes((p) => p.filter((_, j) => j !== i))} className="text-gray-400 hover:text-red-500">
                  <FontAwesomeIcon icon={faXmark} className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
        <div className="grid grid-cols-1 gap-2">
          {GAME_TYPES.map((gt) => (
            <button
              key={gt.value}
              type="button"
              onClick={() => setGameTypes((p) => [...p, gt.value])}
              className="flex items-center gap-3 rounded-xl border border-gray-200 dark:border-gray-700 px-4 py-2.5 text-left transition hover:border-tennis-400 hover:bg-tennis-50 dark:hover:bg-tennis-900/10"
            >
              <FontAwesomeIcon icon={faPlus} className="h-3 w-3 text-tennis-500" />
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300">{gt.label}</span>
            </button>
          ))}
        </div>
        <p className="mt-2 text-[11px] text-gray-400">Each type runs a full round-robin in the order listed above.</p>
      </div>

      <div>
        <label className="mb-1.5 block text-sm font-semibold text-gray-700 dark:text-gray-300">
          Match timer <span className="font-normal text-gray-400">({timerMinutes} minutes)</span>
        </label>
        <input
          type="range" min="15" max="120" step="15"
          value={timerMinutes}
          onChange={(e) => setTimerMinutes(Number(e.target.value))}
          className="w-full accent-tennis-600"
        />
        <div className="mt-1 flex justify-between text-[10px] text-gray-400">
          <span>15 min</span><span>60 min</span><span>120 min</span>
        </div>
      </div>

      {error && <p className="rounded-lg bg-red-50 dark:bg-red-950/30 px-4 py-2.5 text-sm text-red-600 dark:text-red-400">{error}</p>}

      <Button
        type="submit"
        disabled={!name.trim() || !date || gameTypes.length === 0}
        className="w-full gap-2 rounded-xl bg-tennis-600 text-white hover:bg-tennis-700"
      >
        Next: Add Teams
        <FontAwesomeIcon icon={faArrowRight} className="h-4 w-4" />
      </Button>
    </form>
  );
}

// ── Player row within a team ───────────────────────────────────────────────────

function PlayerRow({
  p,
  index,
  onRemove,
  onToggleLead,
}: {
  p: TeamPlayerDraft;
  index: number;
  onRemove: (i: number) => void;
  onToggleLead: (i: number) => void;
}) {
  return (
    <div className="flex items-center gap-2 rounded-xl border border-gray-100 dark:border-gray-700 bg-gray-50 dark:bg-[#0a1a0f] px-3 py-2">
      {p.verified && (
        <FontAwesomeIcon icon={faCircleCheck} className="h-3.5 w-3.5 shrink-0 text-tennis-500" title="Verified platform user" />
      )}
      <span className="flex-1 truncate text-sm text-gray-800 dark:text-white">{p.name}</span>
      <span className="text-[10px] text-gray-400">{p.gender}</span>
      <button
        type="button"
        onClick={() => onToggleLead(index)}
        title={p.isLead ? "Team lead" : "Set as lead"}
        className={`rounded px-1.5 py-0.5 text-[10px] font-bold transition ${p.isLead ? "bg-yellow-400/20 text-yellow-600 dark:text-yellow-400" : "text-gray-300 hover:text-yellow-500"}`}
      >
        LEAD
      </button>
      <button type="button" onClick={() => onRemove(index)} className="text-gray-300 hover:text-red-500">
        <FontAwesomeIcon icon={faXmark} className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

// ── Team card ──────────────────────────────────────────────────────────────────

function TeamCard({
  clubId,
  team,
  index,
  onChange,
  onRemove,
}: {
  clubId: string;
  team: TeamDraft;
  index: number;
  onChange: (updated: TeamDraft) => void;
  onRemove: () => void;
}) {
  const [clubMembers, setClubMembers] = useState<ClubMember[]>([]);
  const [clubSearch, setClubSearch] = useState("");
  const [clubResults, setClubResults] = useState<ClubResult[]>([]);
  const [opponentMembers, setOpponentMembers] = useState<ClubMember[]>([]);
  const [selectedClubId, setSelectedClubId] = useState("");
  const [userSearch, setUserSearch] = useState("");
  const [userResults, setUserResults] = useState<UserSearchResult[]>([]);
  const [manualName, setManualName] = useState("");
  const [manualEmail, setManualEmail] = useState("");
  const [manualGender, setManualGender] = useState<"male" | "female">("male");
  const debounceRef = useRef<NodeJS.Timeout>();

  // Load this club's members once
  useEffect(() => {
    if (team.entryMode !== "club") return;
    fetch(`/api/clubs/${clubId}/members`)
      .then((r) => r.json())
      .then((d) => setClubMembers(d.members ?? []))
      .catch(() => {});
  }, [clubId, team.entryMode]);

  // Debounced club search
  useEffect(() => {
    if (team.entryMode !== "opponent" || clubSearch.length < 2) { setClubResults([]); return; }
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      fetch(`/api/clubs?search=${encodeURIComponent(clubSearch)}`)
        .then((r) => r.json())
        .then((d) => setClubResults(d.clubs ?? []))
        .catch(() => {});
    }, 300);
  }, [clubSearch, team.entryMode]);

  // Debounced username search
  useEffect(() => {
    clearTimeout(debounceRef.current);
    if (userSearch.length < 2) { setUserResults([]); return; }
    debounceRef.current = setTimeout(() => {
      fetch(`/api/users/search?username=${encodeURIComponent(userSearch)}`)
        .then((r) => r.json())
        .then((d) => setUserResults(d.users ?? []))
        .catch(() => {});
    }, 300);
    return () => clearTimeout(debounceRef.current);
  }, [userSearch]);

  async function loadOpponentMembers(cid: string) {
    setSelectedClubId(cid);
    const res = await fetch(`/api/clubs/${cid}/members`);
    const d = await res.json();
    setOpponentMembers(d.members ?? []);
  }

  function addMemberPlayer(m: ClubMember) {
    const already = team.players.some((p) => p.playerId === m.player._id);
    if (already) return;
    onChange({
      ...team,
      players: [
        ...team.players,
        {
          playerId: m.player._id,
          name: m.player.fullName,
          gender: (m.player.gender as "male" | "female") ?? "male",
          isLead: team.players.length === 0,
          verified: !!m.player.userRef,
        },
      ],
    });
  }

  function addUserSearchResult(u: UserSearchResult) {
    if (!u.player) return;
    const already = team.players.some((p) => p.playerId === u.player!._id);
    if (already) return;
    onChange({
      ...team,
      players: [
        ...team.players,
        {
          playerId: u.player._id,
          name: u.player.fullName,
          gender: (u.player.gender as "male" | "female") ?? "male",
          isLead: team.players.length === 0,
          verified: true,
        },
      ],
    });
    setUserSearch("");
    setUserResults([]);
  }

  function addManualPlayer() {
    if (!manualName.trim()) return;
    onChange({
      ...team,
      players: [
        ...team.players,
        {
          name: manualName.trim(),
          email: manualEmail.trim() || undefined,
          gender: manualGender,
          isLead: team.players.length === 0,
          verified: false,
        },
      ],
    });
    setManualName("");
    setManualEmail("");
  }

  function removePlayer(i: number) {
    const updated = team.players.filter((_, j) => j !== i);
    onChange({ ...team, players: updated });
  }

  function toggleLead(i: number) {
    onChange({
      ...team,
      players: team.players.map((p, j) => ({ ...p, isLead: j === i })),
    });
  }

  const membersToShow = team.entryMode === "club" ? clubMembers : opponentMembers;

  return (
    <div className="rounded-2xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-[#070f0a] p-5 space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-bold text-gray-900 dark:text-white">Team {index + 1}</h3>
        <button type="button" onClick={onRemove} className="text-gray-300 hover:text-red-500">
          <FontAwesomeIcon icon={faTrash} className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Team name */}
      <input
        className="w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-[#0a1a0f] px-4 py-2.5 text-sm text-gray-900 dark:text-white focus:border-tennis-400 focus:outline-none"
        value={team.name}
        onChange={(e) => onChange({ ...team, name: e.target.value })}
        placeholder="Team name (e.g. Green Team)"
        required
      />

      {/* Entry mode */}
      <div className="grid grid-cols-3 gap-2">
        {(["club", "opponent", "manual"] as const).map((mode) => {
          const labels = { club: "This Club", opponent: "Other Club", manual: "Manual" };
          const icons = { club: faShield, opponent: faUsers, manual: faUser };
          return (
            <button
              key={mode}
              type="button"
              onClick={() => onChange({ ...team, entryMode: mode })}
              className={`flex flex-col items-center gap-1 rounded-xl border py-3 text-xs font-semibold transition ${
                team.entryMode === mode
                  ? "border-tennis-400 bg-tennis-50 dark:bg-tennis-900/20 text-tennis-700 dark:text-tennis-300"
                  : "border-gray-200 dark:border-gray-700 text-gray-500 hover:border-tennis-300"
              }`}
            >
              <FontAwesomeIcon icon={icons[mode]} className="h-4 w-4" />
              {labels[mode]}
            </button>
          );
        })}
      </div>

      {/* Username search (available in all modes to find platform users) */}
      <div>
        <p className="mb-1.5 text-xs font-semibold text-gray-500 dark:text-gray-400">Find by username</p>
        <div className="relative">
          <FontAwesomeIcon icon={faMagnifyingGlass} className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gray-400" />
          <input
            className="w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-[#0a1a0f] py-2.5 pl-9 pr-4 text-sm text-gray-900 dark:text-white focus:border-tennis-400 focus:outline-none"
            placeholder="@username"
            value={userSearch}
            onChange={(e) => setUserSearch(e.target.value)}
          />
        </div>
        {userResults.length > 0 && (
          <div className="mt-1 overflow-hidden rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-[#0a1a0f] shadow-lg">
            {userResults.map((u) => (
              <button
                key={u.userId}
                type="button"
                onClick={() => addUserSearchResult(u)}
                disabled={!u.player}
                className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm transition hover:bg-tennis-50 dark:hover:bg-tennis-900/10 disabled:opacity-40"
              >
                <FontAwesomeIcon icon={faCircleCheck} className="h-3.5 w-3.5 text-tennis-500" />
                <span className="font-semibold text-gray-800 dark:text-white">@{u.username}</span>
                <span className="text-gray-400">{u.name} {u.surname}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Club member picker */}
      {(team.entryMode === "club" || team.entryMode === "opponent") && (
        <div>
          {team.entryMode === "opponent" && (
            <div className="mb-2">
              <p className="mb-1.5 text-xs font-semibold text-gray-500 dark:text-gray-400">Search for a club</p>
              <div className="relative">
                <FontAwesomeIcon icon={faMagnifyingGlass} className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gray-400" />
                <input
                  className="w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-[#0a1a0f] py-2.5 pl-9 pr-4 text-sm text-gray-900 dark:text-white focus:border-tennis-400 focus:outline-none"
                  placeholder="Club name"
                  value={clubSearch}
                  onChange={(e) => setClubSearch(e.target.value)}
                />
              </div>
              {clubResults.length > 0 && (
                <div className="mt-1 overflow-hidden rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-[#0a1a0f] shadow-lg">
                  {clubResults.map((c) => (
                    <button
                      key={c._id}
                      type="button"
                      onClick={() => { loadOpponentMembers(c._id); setClubSearch(c.name); setClubResults([]); }}
                      className={`flex w-full items-center gap-2 px-4 py-2.5 text-left text-sm transition hover:bg-tennis-50 dark:hover:bg-tennis-900/10 ${selectedClubId === c._id ? "text-tennis-600" : ""}`}
                    >
                      <FontAwesomeIcon icon={faShield} className="h-3.5 w-3.5 text-gray-400" />
                      {c.name}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {membersToShow.length > 0 && (
            <div>
              <p className="mb-2 text-xs font-semibold text-gray-500 dark:text-gray-400">
                {team.entryMode === "club" ? "Club members" : "Opposition members"} — tap to add
              </p>
              <div className="grid grid-cols-1 gap-1.5 max-h-48 overflow-y-auto pr-1">
                {membersToShow.map((m) => {
                  const added = team.players.some((p) => p.playerId === m.player._id);
                  return (
                    <button
                      key={m.player._id}
                      type="button"
                      onClick={() => addMemberPlayer(m)}
                      disabled={added}
                      className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-left text-sm transition ${
                        added
                          ? "border-tennis-400/40 bg-tennis-50/50 dark:bg-tennis-900/10 text-tennis-600 dark:text-tennis-400"
                          : "border-gray-100 dark:border-gray-700 bg-gray-50 dark:bg-[#0a1a0f] hover:border-tennis-400"
                      }`}
                    >
                      {m.player.userRef && (
                        <FontAwesomeIcon icon={faCircleCheck} className="h-3.5 w-3.5 shrink-0 text-tennis-500" />
                      )}
                      <span className="flex-1 font-medium text-gray-800 dark:text-white">{m.player.fullName}</span>
                      <span className="text-[10px] text-gray-400">{m.player.gender}</span>
                      {added && <FontAwesomeIcon icon={faCircleCheck} className="h-3.5 w-3.5 text-tennis-500" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Manual player entry */}
      {team.entryMode === "manual" && (
        <div className="space-y-2">
          <p className="text-xs font-semibold text-gray-500 dark:text-gray-400">Add player manually</p>
          <input
            className="w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-[#0a1a0f] px-4 py-2.5 text-sm text-gray-900 dark:text-white focus:border-tennis-400 focus:outline-none"
            placeholder="Full name"
            value={manualName}
            onChange={(e) => setManualName(e.target.value)}
          />
          <input
            type="email"
            className="w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-[#0a1a0f] px-4 py-2.5 text-sm text-gray-900 dark:text-white focus:border-tennis-400 focus:outline-none"
            placeholder="Email (optional — for invite after match)"
            value={manualEmail}
            onChange={(e) => setManualEmail(e.target.value)}
          />
          <div className="flex gap-2">
            <select
              value={manualGender}
              onChange={(e) => setManualGender(e.target.value as "male" | "female")}
              className="flex-1 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-[#0a1a0f] px-4 py-2.5 text-sm text-gray-900 dark:text-white focus:border-tennis-400 focus:outline-none"
            >
              <option value="male">Male</option>
              <option value="female">Female</option>
            </select>
            <Button
              type="button"
              onClick={addManualPlayer}
              disabled={!manualName.trim()}
              className="gap-1.5 rounded-xl bg-tennis-600 text-white hover:bg-tennis-700 px-4"
            >
              <FontAwesomeIcon icon={faPlus} className="h-3.5 w-3.5" />
              Add
            </Button>
          </div>
        </div>
      )}

      {/* Player list */}
      {team.players.length > 0 && (
        <div>
          <p className="mb-2 text-xs font-semibold text-gray-500 dark:text-gray-400">Players ({team.players.length})</p>
          <div className="space-y-1.5">
            {team.players.map((p, i) => (
              <PlayerRow key={i} p={p} index={i} onRemove={removePlayer} onToggleLead={toggleLead} />
            ))}
          </div>
          <p className="mt-1.5 text-[10px] text-gray-400">
            <FontAwesomeIcon icon={faCircleCheck} className="mr-1 h-2.5 w-2.5 text-tennis-500" />
            Verified = has platform account. Click LEAD to set the team captain.
          </p>
        </div>
      )}
    </div>
  );
}

// ── Step 2: Team entry ─────────────────────────────────────────────────────────

function StepTeams({
  clubId,
  onSubmit,
  onBack,
  submitting,
  error,
}: {
  clubId: string;
  onSubmit: (teams: TeamDraft[]) => void;
  onBack: () => void;
  submitting: boolean;
  error: string;
}) {
  const [teams, setTeams] = useState<TeamDraft[]>([
    { name: "", players: [], entryMode: "club" },
    { name: "", players: [], entryMode: "opponent" },
  ]);

  function addTeam() {
    setTeams((prev) => [...prev, { name: "", players: [], entryMode: "manual" }]);
  }

  function removeTeam(i: number) {
    setTeams((prev) => prev.filter((_, j) => j !== i));
  }

  function updateTeam(i: number, updated: TeamDraft) {
    setTeams((prev) => prev.map((t, j) => (j === i ? updated : t)));
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    onSubmit(teams);
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-4">
        {teams.map((team, i) => (
          <TeamCard
            key={i}
            clubId={clubId}
            team={team}
            index={i}
            onChange={(updated) => updateTeam(i, updated)}
            onRemove={() => removeTeam(i)}
          />
        ))}
      </div>

      {teams.length < 8 && (
        <button
          type="button"
          onClick={addTeam}
          className="flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-gray-200 dark:border-gray-700 py-4 text-sm font-semibold text-gray-400 transition hover:border-tennis-400 hover:text-tennis-600"
        >
          <FontAwesomeIcon icon={faPlus} className="h-4 w-4" />
          Add Team
        </button>
      )}

      {error && <p className="rounded-lg bg-red-50 dark:bg-red-950/30 px-4 py-2.5 text-sm text-red-600 dark:text-red-400">{error}</p>}

      <div className="flex gap-3">
        <Button
          type="button"
          variant="outline"
          onClick={onBack}
          className="gap-1.5 rounded-xl border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300"
        >
          <FontAwesomeIcon icon={faArrowLeft} className="h-4 w-4" />
          Back
        </Button>
        <Button
          type="submit"
          disabled={submitting || teams.length < 2}
          className="flex-1 gap-2 rounded-xl bg-tennis-600 text-white hover:bg-tennis-700"
        >
          {submitting ? "Creating..." : "Create Tournament"}
          <FontAwesomeIcon icon={faTrophy} className="h-4 w-4" />
        </Button>
      </div>
      <p className="text-center text-xs text-gray-400">You need at least 2 teams. You can add more teams later from the tournament page.</p>
    </form>
  );
}

// ── Main wizard page ───────────────────────────────────────────────────────────

export default function NewTournamentPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [step, setStep] = useState<1 | 2>(1);
  const [details, setDetails] = useState<{ name: string; date: string; gameTypes: string[]; timerMinutes: number } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  async function handleCreate(teams: TeamDraft[]) {
    if (!details) return;
    setSubmitting(true);
    setError("");
    try {
      // 1. Create the tournament
      const tRes = await fetch(`/api/clubs/${id}/tournaments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(details),
      });
      const tData = await tRes.json();
      if (!tRes.ok) { setError(tData.error ?? "Failed to create tournament"); return; }
      const tid = tData.tournament._id;

      // 2. Create teams sequentially
      for (const team of teams) {
        if (!team.name.trim() || team.players.length === 0) continue;
        const teamRes = await fetch(`/api/tournaments/${tid}/teams`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: team.name,
            players: team.players.map((p) => ({
              playerId: p.playerId,
              name: p.playerId ? undefined : p.name,
              email: p.email,
              gender: p.gender,
              isLead: p.isLead,
            })),
          }),
        });
        const teamData = await teamRes.json();
        if (!teamRes.ok) { setError(teamData.error ?? "Failed to create a team"); return; }
      }

      router.push(`/club/${id}/tournament/${tid}`);
    } catch {
      setError("Network error");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-[#050f0a] px-4 py-16">
      <div className="mx-auto max-w-lg">
        <div className="mb-8 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-tennis-600 text-white">
            <FontAwesomeIcon icon={faTrophy} className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-black text-gray-900 dark:text-white">New Tournament</h1>
            <p className="text-sm text-gray-500">Step {step} of 2 — {step === 1 ? "Tournament details" : "Add teams"}</p>
          </div>
        </div>

        {/* Step indicator */}
        <div className="mb-6 flex gap-2">
          {([1, 2] as const).map((s) => (
            <div
              key={s}
              className={`h-1.5 flex-1 rounded-full transition-all ${s <= step ? "bg-tennis-600" : "bg-gray-200 dark:bg-gray-700"}`}
            />
          ))}
        </div>

        {step === 1 ? (
          <StepDetails
            onNext={(data) => { setDetails(data); setStep(2); }}
          />
        ) : (
          <StepTeams
            clubId={id}
            onSubmit={handleCreate}
            onBack={() => setStep(1)}
            submitting={submitting}
            error={error}
          />
        )}
      </div>
    </div>
  );
}
