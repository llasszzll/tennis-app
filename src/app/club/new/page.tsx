"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faArrowRight, faShield } from "@fortawesome/free-solid-svg-icons";

export default function NewClubPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/clubs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, description }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error ?? "Failed to create club"); return; }
      router.push(`/club/${data.club._id}/dashboard`);
    } catch {
      setError("Network error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-[#050f0a] px-4 py-16">
      <div className="mx-auto max-w-lg">
        <div className="mb-8 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-tennis-600 text-white">
            <FontAwesomeIcon icon={faShield} className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-black text-gray-900 dark:text-white">Create a Tennis Club</h1>
            <p className="text-sm text-gray-500 dark:text-gray-400">Club plan: R30/month — manage players &amp; tournaments</p>
          </div>
        </div>

        <form onSubmit={handleCreate} className="space-y-5 rounded-2xl border border-gray-100 dark:border-gray-800 bg-white dark:bg-[#070f0a] p-8 shadow-sm">
          <div>
            <label className="mb-1.5 block text-sm font-semibold text-gray-700 dark:text-gray-300">Club name</label>
            <input
              className="w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-[#0a1a0f] px-4 py-3 text-sm text-gray-900 dark:text-white focus:border-tennis-400 focus:outline-none focus:ring-2 focus:ring-tennis-400/20"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Sandton Tennis Club"
              required
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-semibold text-gray-700 dark:text-gray-300">Description <span className="font-normal text-gray-400">(optional)</span></label>
            <textarea
              className="w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-[#0a1a0f] px-4 py-3 text-sm text-gray-900 dark:text-white focus:border-tennis-400 focus:outline-none focus:ring-2 focus:ring-tennis-400/20 resize-none"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Tell players about your club..."
              rows={3}
            />
          </div>

          {error && <p className="rounded-lg bg-red-50 dark:bg-red-950/30 px-4 py-2.5 text-sm text-red-600 dark:text-red-400">{error}</p>}

          <Button
            type="submit"
            disabled={loading || !name.trim()}
            className="w-full gap-2 rounded-xl bg-tennis-600 text-white hover:bg-tennis-700"
          >
            {loading ? "Creating..." : "Create Club"}
            <FontAwesomeIcon icon={faArrowRight} className="h-4 w-4" />
          </Button>
        </form>
      </div>
    </div>
  );
}
