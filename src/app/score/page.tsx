"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faSpinner } from "@fortawesome/free-solid-svg-icons";

function LoadingSpinner() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#050f0a]">
      <FontAwesomeIcon icon={faSpinner} className="mb-4 h-10 w-10 animate-spin text-tennis-400" />
      <p className="text-sm text-gray-400">Finding match…</p>
    </div>
  );
}

function ScoreRedirect() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const playerId = searchParams.get("player");
  const clubId = searchParams.get("club");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!playerId) { setError("No player specified in QR code."); return; }

    const url = clubId
      ? `/api/players/${playerId}/active-match?clubId=${encodeURIComponent(clubId)}`
      : `/api/players/${playerId}/active-match`;

    fetch(url)
      .then((r) => r.json())
      .then((data) => {
        const m = data.match;
        if (!m) { setError("No active match found for this player."); return; }
        router.push(`/club/${m.clubId}/tournament/${m.tournamentId}/match/${m._id}`);
      })
      .catch(() => setError("Could not find this player's match. Please try again."));
  }, [playerId, clubId, router]);

  if (error) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#050f0a] px-4 text-center">
        <p className="mb-6 text-gray-400">{error}</p>
        <Link href="/" className="rounded-xl bg-tennis-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-tennis-700">
          Go home
        </Link>
      </div>
    );
  }

  return <LoadingSpinner />;
}

export default function ScorePage() {
  return (
    <Suspense fallback={<LoadingSpinner />}>
      <ScoreRedirect />
    </Suspense>
  );
}
