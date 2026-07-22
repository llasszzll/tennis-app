"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faPlus,
  faUsers,
  faTrophy,
  faEnvelope,
  faTrash,
  faCrown,
  faCalendar,
  faBolt,
} from "@fortawesome/free-solid-svg-icons";

interface ClubMember {
  player: { _id: string; fullName: string; inviteEmail?: string };
  role: "player" | "manager";
  joinedAt: string;
}

interface Club {
  _id: string;
  name: string;
  description?: string;
  plan: string;
  subscriptionStatus: string;
  adminUser: string;
  members: ClubMember[];
}

interface Tournament {
  _id: string;
  name: string;
  date: string;
  gameTypes: string[];
  status: string;
}

export default function ClubDashboardPage() {
  const { id } = useParams<{ id: string }>();
  const [club, setClub] = useState<Club | null>(null);
  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [loading, setLoading] = useState(true);

  // Invite state
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteGender, setInviteGender] = useState<"male" | "female">("male");
  const [inviting, setInviting] = useState(false);
  const [inviteMsg, setInviteMsg] = useState("");

  useEffect(() => {
    async function load() {
      const [clubRes, tRes] = await Promise.all([
        fetch(`/api/clubs/${id}`),
        fetch(`/api/clubs/${id}/tournaments`),
      ]);
      if (clubRes.ok) setClub(await clubRes.json().then((d) => d.club));
      if (tRes.ok) setTournaments(await tRes.json().then((d) => d.tournaments));
      setLoading(false);
    }
    load();
  }, [id]);

  async function inviteMember() {
    setInviting(true);
    setInviteMsg("");
    const res = await fetch(`/api/clubs/${id}/members`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: inviteEmail, gender: inviteGender }),
    });
    const data = await res.json();
    setInviteMsg(res.ok ? "Invitation sent!" : data.error ?? "Failed to send invite");
    if (res.ok) setInviteEmail("");
    setInviting(false);
  }

  async function removeMember(playerId: string) {
    if (!confirm("Remove this member?")) return;
    await fetch(`/api/clubs/${id}/members/${playerId}`, { method: "DELETE" });
    setClub((prev) =>
      prev ? { ...prev, members: prev.members.filter((m) => m.player._id !== playerId) } : prev
    );
  }

  if (loading) return <div className="flex min-h-screen items-center justify-center"><div className="h-8 w-8 animate-spin rounded-full border-4 border-tennis-400 border-t-transparent" /></div>;
  if (!club) return <div className="p-8 text-center text-gray-500">Club not found.</div>;

  const gameTypeLabel: Record<string, string> = {
    mens_singles: "Men's Singles",
    womens_singles: "Women's Singles",
    mens_doubles: "Men's Doubles",
    womens_doubles: "Women's Doubles",
    mixed_doubles: "Mixed Doubles",
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-[#050f0a] px-4 py-8">
      <div className="mx-auto max-w-5xl space-y-8">

        {/* Header */}
        <div className="flex items-start justify-between">
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-2xl font-black text-gray-900 dark:text-white">{club.name}</h1>
              <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase tracking-widest ${club.subscriptionStatus === "active" ? "bg-tennis-100 text-tennis-700" : club.subscriptionStatus === "trial" ? "bg-yellow-100 text-yellow-700" : "bg-gray-100 text-gray-500"}`}>
                {club.subscriptionStatus === "active" ? "Club Plan" : club.subscriptionStatus === "trial" ? "Trial" : "Free"}
              </span>
            </div>
            {club.description && <p className="mt-1 text-sm text-gray-500">{club.description}</p>}
          </div>
          <div className="flex items-center gap-2">
            <Link href={`/club/${id}/admin`}>
              <Button size="sm" variant="outline" className="gap-1.5 rounded-full border-tennis-300 text-tennis-700 hover:bg-tennis-50 dark:border-tennis-700 dark:text-tennis-400">
                <FontAwesomeIcon icon={faBolt} className="h-3.5 w-3.5" />
                Tournament Day
              </Button>
            </Link>
            <Link href={`/club/${id}/tournament/new`}>
              <Button size="sm" className="gap-1.5 rounded-full bg-tennis-600 text-white hover:bg-tennis-700">
                <FontAwesomeIcon icon={faPlus} className="h-3.5 w-3.5" />
                New Tournament
              </Button>
            </Link>
          </div>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          {/* Members */}
          <div className="rounded-2xl border border-gray-100 dark:border-gray-800 bg-white dark:bg-[#070f0a] p-6">
            <div className="mb-4 flex items-center gap-2">
              <FontAwesomeIcon icon={faUsers} className="h-4 w-4 text-tennis-500" />
              <h2 className="font-bold text-gray-900 dark:text-white">Members <span className="text-sm font-normal text-gray-400">({club.members.length})</span></h2>
            </div>

            <div className="space-y-2 mb-5">
              {club.members.length === 0 && <p className="text-sm text-gray-400">No members yet.</p>}
              {club.members.map((m) => (
                <div key={m.player._id} className="flex items-center justify-between rounded-xl bg-gray-50 dark:bg-[#0a1a0f] px-3 py-2.5">
                  <div>
                    <p className="text-sm font-semibold text-gray-800 dark:text-white">{m.player.fullName}</p>
                    {m.player.inviteEmail && <p className="text-[11px] text-gray-400">{m.player.inviteEmail}</p>}
                  </div>
                  <div className="flex items-center gap-2">
                    {m.role === "manager" && <FontAwesomeIcon icon={faCrown} className="h-3 w-3 text-yellow-500" />}
                    <button onClick={() => removeMember(m.player._id)} className="text-red-400 hover:text-red-600">
                      <FontAwesomeIcon icon={faTrash} className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Invite form */}
            <div className="border-t border-gray-100 dark:border-gray-800 pt-4">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-400">Invite by email</p>
              <div className="flex gap-2">
                <input
                  className="flex-1 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-[#0a1a0f] px-3 py-2 text-sm text-gray-900 dark:text-white focus:border-tennis-400 focus:outline-none"
                  placeholder="player@email.com"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                />
                <select
                  className="rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-[#0a1a0f] px-2 py-2 text-sm text-gray-900 dark:text-white focus:outline-none"
                  value={inviteGender}
                  onChange={(e) => setInviteGender(e.target.value as "male" | "female")}
                >
                  <option value="male">M</option>
                  <option value="female">F</option>
                </select>
                <Button size="sm" onClick={inviteMember} disabled={inviting || !inviteEmail} className="gap-1 rounded-xl bg-tennis-600 text-white hover:bg-tennis-700">
                  <FontAwesomeIcon icon={faEnvelope} className="h-3.5 w-3.5" />
                </Button>
              </div>
              {inviteMsg && <p className="mt-1.5 text-xs text-tennis-600">{inviteMsg}</p>}
            </div>
          </div>

          {/* Tournaments */}
          <div className="rounded-2xl border border-gray-100 dark:border-gray-800 bg-white dark:bg-[#070f0a] p-6">
            <div className="mb-4 flex items-center gap-2">
              <FontAwesomeIcon icon={faTrophy} className="h-4 w-4 text-tennis-500" />
              <h2 className="font-bold text-gray-900 dark:text-white">Tournaments</h2>
            </div>

            <div className="space-y-2">
              {tournaments.length === 0 && <p className="text-sm text-gray-400">No tournaments yet.</p>}
              {tournaments.map((t) => (
                <Link key={t._id} href={`/club/${id}/tournament/${t._id}`}>
                  <div className="group flex items-center justify-between rounded-xl bg-gray-50 dark:bg-[#0a1a0f] px-3 py-3 transition hover:bg-tennis-50 dark:hover:bg-tennis-900/20">
                    <div>
                      <p className="text-sm font-semibold text-gray-800 dark:text-white group-hover:text-tennis-700 dark:group-hover:text-tennis-300">{t.name}</p>
                      <p className="text-[11px] text-gray-400">{(t.gameTypes ?? []).map((g) => gameTypeLabel[g] ?? g).join(", ")} · {new Date(t.date).toLocaleDateString()}</p>
                    </div>
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${t.status === "active" ? "bg-green-100 text-green-700" : t.status === "completed" ? "bg-gray-100 text-gray-500" : "bg-yellow-100 text-yellow-700"}`}>
                      {t.status}
                    </span>
                  </div>
                </Link>
              ))}
            </div>

            <div className="mt-4 border-t border-gray-100 dark:border-gray-800 pt-4">
              <Link href={`/club/${id}/tournament/new`}>
                <Button variant="outline" size="sm" className="w-full gap-1.5 rounded-xl">
                  <FontAwesomeIcon icon={faCalendar} className="h-3.5 w-3.5" />
                  Create Tournament
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
