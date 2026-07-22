"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { TennisScoreLogo } from "@/components/TennisScoreLogo";
import { Button } from "@/components/ui/button";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faSpinner, faArrowRight } from "@fortawesome/free-solid-svg-icons";
import Link from "next/link";

function extractMatchId(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith("http")) {
    const parts = trimmed.split("/").filter(Boolean);
    return parts[parts.length - 1];
  }
  return trimmed;
}

export default function TrackMatchPage() {
  const { status } = useRequireAuth();
  const router = useRouter();
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const id = extractMatchId(input);
    if (!id) return;
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/matches/${id}`);
      if (!res.ok) {
        setError("Match not found. Check the ID and try again.");
        return;
      }
      const { match } = await res.json();
      if (match.status === "completed") {
        setError("This match has already finished.");
        return;
      }
      router.push(`/match/live/${id}`);
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  if (status === "loading") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f5f5f0] dark:bg-[#050f0a]">
        <FontAwesomeIcon icon={faSpinner} className="h-8 w-8 animate-spin text-tennis-600" />
      </div>
    );
  }

  if (status === "unauthenticated") return null;

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#f5f5f0] px-4 dark:bg-[#050f0a]">
      <div className="w-full max-w-sm space-y-6">
        <div className="text-center">
          <Link href="/" className="inline-block mb-6">
            <TennisScoreLogo variant="compact" animate={false} />
          </Link>
          <h1 className="text-2xl font-black text-gray-900 dark:text-white">Track a Match</h1>
          <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
            Enter the match ID or link shared with you
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <input
              type="text"
              value={input}
              onChange={(e) => { setInput(e.target.value); setError(""); }}
              placeholder="Paste match link or ID…"
              className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-gray-900 placeholder-gray-400 shadow-sm outline-none focus:border-tennis-400 focus:ring-2 focus:ring-tennis-100 dark:border-gray-700 dark:bg-gray-900 dark:text-white dark:placeholder-gray-500 dark:focus:border-tennis-500"
              autoFocus
              disabled={loading}
            />
            {error && (
              <p className="mt-2 text-xs font-medium text-red-500">{error}</p>
            )}
          </div>

          <Button
            type="submit"
            className="w-full gap-2"
            disabled={!input.trim() || loading}
          >
            {loading ? (
              <FontAwesomeIcon icon={faSpinner} className="h-4 w-4 animate-spin" />
            ) : (
              <>
                Track Match
                <FontAwesomeIcon icon={faArrowRight} className="h-4 w-4" />
              </>
            )}
          </Button>
        </form>

        <p className="text-center text-xs text-gray-400 dark:text-gray-600">
          The match creator shares their link or ID with you
        </p>
      </div>
    </div>
  );
}
