"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { QRCodeSVG } from "qrcode.react";
import { Button } from "@/components/ui/button";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faTrophy,
  faUsers,
  faBolt,
  faCheckCircle,
  faHourglassHalf,
  faCrown,
  faQrcode,
  faXmark,
  faArrowLeft,
  faPlus,
} from "@fortawesome/free-solid-svg-icons";

const GAME_TYPES: Record<string, string> = {
  mens_singles: "Men's S",
  womens_singles: "Women's S",
  mens_doubles: "Men's D",
  womens_doubles: "Women's D",
  mixed_doubles: "Mixed D",
};

interface ClubMember {
  player: {
    _id: string;
    fullName: string;
    inviteEmail?: string;
    gender?: string;
  };
  role: "player" | "manager";
}

interface Club {
  _id: string;
  name: string;
  subscriptionStatus: string;
  adminUser: string;
  members: ClubMember[];
}

interface TMatch {
  _id: string;
  team1: { _id: string; name: string } | string;
  team2: { _id: string; name: string } | string;
  round: number;
  gameType?: string;
  status: string;
  team1GamesWon: number;
  team2GamesWon: number;
  team1Confirmed: boolean;
  team2Confirmed: boolean;
  timerExpiresAt?: string;
}

interface Tournament {
  _id: string;
  name: string;
  date: string;
  status: string;
  gameTypes: string[];
  matches: TMatch[];
}

export default function ClubAdminPage() {
  const { id: clubId } = useParams<{ id: string }>();
  const router = useRouter();
  const [club, setClub] = useState<Club | null>(null);
  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [loading, setLoading] = useState(true);
  const [qrMember, setQrMember] = useState<ClubMember | null>(null);

  const load = useCallback(async () => {
    const res = await fetch(`/api/clubs/${clubId}/admin`);
    if (res.status === 401) {
      router.push("/auth/login");
      return;
    }
    if (res.status === 403) {
      router.push(`/club/${clubId}/dashboard`);
      return;
    }
    if (res.ok) {
      const d = await res.json();
      setClub(d.club);
      setTournaments(d.tournaments ?? []);
    }
    setLoading(false);
  }, [clubId, router]);

  useEffect(() => {
    load();
  }, [load]);

  const liveMatchCount = tournaments
    .flatMap((t) => t.matches)
    .filter((m) => m.status === "in_progress").length;
  const activeTournaments = tournaments.filter(
    (t) => t.status === "active",
  ).length;

  function teamName(t: TMatch["team1"]) {
    return typeof t === "object" ? t.name : "TBD";
  }

  const statusColor: Record<string, string> = {
    draft:
      "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400",
    active:
      "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400",
    completed: "bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400",
    scheduled: "bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400",
    in_progress:
      "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400",
    pending_confirmation:
      "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-tennis-400 border-t-transparent" />
      </div>
    );
  }

  if (!club)
    return <div className="p-8 text-center text-gray-500">Access denied.</div>;

  const qrUrl = qrMember
    ? `${typeof window !== "undefined" ? window.location.origin : ""}/score?player=${qrMember.player._id}&club=${clubId}`
    : "";

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-[#050f0a] px-4 py-8">
      <div className="mx-auto max-w-6xl space-y-8">
        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <Link
                href={`/club/${clubId}/dashboard`}
                className="mr-1 text-gray-400 hover:text-tennis-500"
              >
                <FontAwesomeIcon icon={faArrowLeft} className="h-4 w-4" />
              </Link>
              <h1 className="text-2xl font-black text-gray-900 dark:text-white">
                {club.name}
              </h1>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase tracking-widest ${club.subscriptionStatus === "active" ? "bg-tennis-100 text-tennis-700 dark:bg-tennis-900/30 dark:text-tennis-400" : "bg-yellow-100 text-yellow-700"}`}
              >
                {club.subscriptionStatus === "active"
                  ? "Club Plan"
                  : club.subscriptionStatus}
              </span>
            </div>
            <p className="mt-1 text-sm text-gray-500">
              Tournament Day · Admin View
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Link href={`/club/${clubId}/tournament/new`}>
              <Button
                size="sm"
                className="gap-1.5 rounded-full bg-tennis-600 text-white hover:bg-tennis-700"
              >
                <FontAwesomeIcon icon={faPlus} className="h-3.5 w-3.5" />
                New Tournament
              </Button>
            </Link>
          </div>
        </div>

        {/* Stats row */}
        <div className="grid grid-cols-3 gap-4">
          {[
            {
              label: "Active Tournaments",
              value: activeTournaments,
              icon: faTrophy,
              color: "text-tennis-500",
            },
            {
              label: "Live Matches",
              value: liveMatchCount,
              icon: faBolt,
              color: "text-yellow-500",
            },
            {
              label: "Members",
              value: club.members.length,
              icon: faUsers,
              color: "text-blue-500",
            },
          ].map((s) => (
            <div
              key={s.label}
              className="rounded-2xl border border-gray-100 dark:border-gray-800 bg-white dark:bg-[#070f0a] px-5 py-4"
            >
              <div className="flex items-center gap-2 text-sm text-gray-500">
                {s.label}
              </div>
              <div className="mt-1 flex items-end gap-2">
                <span className="text-3xl font-black text-gray-900 dark:text-white">
                  {s.value}
                </span>
                <FontAwesomeIcon
                  icon={s.icon}
                  className={`mb-1 h-4 w-4 ${s.color}`}
                />
              </div>
            </div>
          ))}
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          {/* Tournaments + Matches — main panel */}
          <div className="lg:col-span-2 space-y-4">
            {tournaments.length === 0 && (
              <div className="rounded-2xl border border-dashed border-gray-200 dark:border-gray-700 p-8 text-center text-sm text-gray-400">
                No tournaments yet.{" "}
                <Link
                  href={`/club/${clubId}/tournament/new`}
                  className="text-tennis-500 hover:underline"
                >
                  Create one
                </Link>
              </div>
            )}
            {tournaments.map((t) => (
              <div
                key={t._id}
                className="rounded-2xl border border-gray-100 dark:border-gray-800 bg-white dark:bg-[#070f0a] p-5"
              >
                <div className="mb-3 flex items-center justify-between">
                  <div>
                    <Link
                      href={`/club/${clubId}/tournament/${t._id}`}
                      className="font-bold text-gray-900 dark:text-white hover:text-tennis-600 dark:hover:text-tennis-400"
                    >
                      {t.name}
                    </Link>
                    <p className="text-[11px] text-gray-400">
                      {new Date(t.date).toLocaleDateString()} ·{" "}
                      {(t.gameTypes ?? [])
                        .map((g) => GAME_TYPES[g] ?? g)
                        .join(", ")}
                    </p>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${statusColor[t.status]}`}
                  >
                    {t.status}
                  </span>
                </div>

                {t.matches.length === 0 && (
                  <p className="text-sm text-gray-400">
                    No matches generated yet.
                  </p>
                )}

                <div className="space-y-1.5">
                  {t.matches.map((m) => (
                    <div
                      key={m._id}
                      className="flex items-center justify-between rounded-xl bg-gray-50 dark:bg-[#0a1a0f] px-3 py-2.5"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="shrink-0 text-[10px] font-bold text-gray-400">
                          R{m.round}
                        </span>
                        {m.gameType && (
                          <span className="shrink-0 rounded bg-gray-200 dark:bg-gray-700 px-1.5 py-0.5 text-[9px] font-bold text-gray-500 dark:text-gray-400">
                            {GAME_TYPES[m.gameType] ?? m.gameType}
                          </span>
                        )}
                        <span className="truncate text-sm font-semibold text-gray-800 dark:text-white">
                          {teamName(m.team1)}
                        </span>
                        <span className="shrink-0 text-xs font-black text-tennis-600">
                          {m.team1GamesWon}–{m.team2GamesWon}
                        </span>
                        <span className="truncate text-sm font-semibold text-gray-800 dark:text-white">
                          {teamName(m.team2)}
                        </span>
                        {m.status === "in_progress" && (
                          <span className="relative flex h-2 w-2 shrink-0">
                            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-yellow-400 opacity-75" />
                            <span className="relative inline-flex h-2 w-2 rounded-full bg-yellow-400" />
                          </span>
                        )}
                        {m.status === "pending_confirmation" && (
                          <div className="flex items-center gap-0.5">
                            <FontAwesomeIcon
                              icon={faCheckCircle}
                              className={`h-3 w-3 ${m.team1Confirmed ? "text-green-500" : "text-gray-300 dark:text-gray-600"}`}
                            />
                            <FontAwesomeIcon
                              icon={faCheckCircle}
                              className={`h-3 w-3 ${m.team2Confirmed ? "text-green-500" : "text-gray-300 dark:text-gray-600"}`}
                            />
                          </div>
                        )}
                      </div>
                      <div className="ml-2 flex items-center gap-2 shrink-0">
                        {m.status === "completed" ? (
                          <FontAwesomeIcon
                            icon={faCheckCircle}
                            className="h-4 w-4 text-green-500"
                          />
                        ) : m.status === "in_progress" ? (
                          <FontAwesomeIcon
                            icon={faHourglassHalf}
                            className="h-4 w-4 animate-pulse text-yellow-500"
                          />
                        ) : null}
                        {m.status !== "completed" && (
                          <Link
                            href={`/club/${clubId}/tournament/${t._id}/match/${m._id}`}
                          >
                            <Button
                              size="sm"
                              className="h-7 rounded-lg bg-tennis-600 px-2.5 text-[11px] font-bold text-white hover:bg-tennis-700"
                            >
                              Score
                            </Button>
                          </Link>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>

          {/* Members + QR */}
          <div className="rounded-2xl border border-gray-100 dark:border-gray-800 bg-white dark:bg-[#070f0a] p-5">
            <div className="mb-4 flex items-center gap-2">
              <FontAwesomeIcon
                icon={faUsers}
                className="h-4 w-4 text-tennis-500"
              />
              <h2 className="font-bold text-gray-900 dark:text-white">
                Members
              </h2>
            </div>
            <div className="space-y-2">
              {club.members.length === 0 && (
                <p className="text-sm text-gray-400">No members yet.</p>
              )}
              {club.members.map((m) => (
                <div
                  key={m.player._id}
                  className="flex items-center justify-between rounded-xl bg-gray-50 dark:bg-[#0a1a0f] px-3 py-2"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      {m.role === "manager" && (
                        <FontAwesomeIcon
                          icon={faCrown}
                          className="h-3 w-3 shrink-0 text-yellow-500"
                        />
                      )}
                      <p className="truncate text-sm font-semibold text-gray-800 dark:text-white">
                        {m.player.fullName}
                      </p>
                    </div>
                    {m.player.gender && (
                      <p className="text-[10px] text-gray-400 capitalize">
                        {m.player.gender}
                      </p>
                    )}
                  </div>
                  <button
                    onClick={() => setQrMember(m)}
                    className="ml-2 shrink-0 rounded-lg bg-gray-100 dark:bg-gray-800 p-1.5 text-gray-500 hover:bg-tennis-100 hover:text-tennis-600 dark:hover:bg-tennis-900/20 dark:hover:text-tennis-400"
                    title="Show QR code"
                  >
                    <FontAwesomeIcon icon={faQrcode} className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
            <p className="mt-3 text-[10px] text-gray-400">
              Scan a member&apos;s QR code to jump directly to their active
              match.
            </p>
          </div>
        </div>
      </div>

      {/* QR Modal */}
      {qrMember && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
          onClick={() => setQrMember(null)}
        >
          <div
            className="relative w-full max-w-xs rounded-2xl bg-white dark:bg-[#0a1a0f] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setQrMember(null)}
              className="absolute right-4 top-4 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
            >
              <FontAwesomeIcon icon={faXmark} className="h-5 w-5" />
            </button>
            <p className="mb-1 text-center text-xs font-bold uppercase tracking-widest text-gray-400">
              Scan to Score
            </p>
            <p className="mb-5 text-center text-lg font-black text-gray-900 dark:text-white">
              {qrMember.player.fullName}
            </p>
            <div className="flex justify-center">
              <div className="rounded-xl bg-white p-3 shadow-inner">
                <QRCodeSVG value={qrUrl} size={200} level="M" />
              </div>
            </div>
            <p className="mt-4 text-center text-[11px] text-gray-400">
              Scan with any phone camera to open this player&apos;s active match
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
