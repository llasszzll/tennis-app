"use client";

import { useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { TennisBall } from "@/components/icons/TennisBall";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faSpinner, faArrowLeft, faArrowRight, faCheck, faUsers, faUser, faBolt, faTrophy } from "@fortawesome/free-solid-svg-icons";
import { toast } from "sonner";

type Step = "players" | "config" | "confirm";

const STEPS: { id: Step; label: string }[] = [
  { id: "players", label: "Players" },
  { id: "config", label: "Format" },
  { id: "confirm", label: "Review" },
];

function StepIndicator({ current }: { current: Step }) {
  const currentIndex = STEPS.findIndex((s) => s.id === current);
  return (
    <div className="flex items-center gap-0">
      {STEPS.map((step, i) => {
        const done = i < currentIndex;
        const active = i === currentIndex;
        return (
          <div key={step.id} className="flex items-center">
            <div className="flex flex-col items-center gap-1.5">
              <div
                className={`flex h-8 w-8 items-center justify-center rounded-full border-2 text-xs font-bold transition-all duration-300 ${
                  done
                    ? "border-tennis-600 bg-tennis-600 text-white"
                    : active
                    ? "border-tennis-600 bg-white text-tennis-600 shadow-[0_0_0_4px_rgba(22,163,74,0.15)] dark:bg-gray-900"
                    : "border-gray-200 bg-white text-gray-400 dark:border-gray-700 dark:bg-gray-900"
                }`}
              >
                {done ? <FontAwesomeIcon icon={faCheck} className="h-3.5 w-3.5" /> : i + 1}
              </div>
              <span className={`text-[10px] font-semibold uppercase tracking-wider ${active ? "text-tennis-600" : done ? "text-tennis-500" : "text-gray-400"}`}>
                {step.label}
              </span>
            </div>
            {i < STEPS.length - 1 && (
              <div className={`mx-2 mb-5 h-px w-10 transition-colors duration-300 sm:w-16 ${done ? "bg-tennis-400" : "bg-gray-200 dark:bg-gray-700"}`} />
            )}
          </div>
        );
      })}
    </div>
  );
}

function FormatCard({
  selected,
  onClick,
  icon,
  title,
  subtitle,
}: {
  selected: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  title: string;
  subtitle: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`relative flex w-full flex-col items-center gap-2 rounded-xl border-2 p-5 text-center transition-all duration-200 ${
        selected
          ? "border-tennis-500 bg-tennis-50 shadow-[0_0_0_3px_rgba(22,163,74,0.15)] dark:bg-tennis-950/40"
          : "border-gray-100 bg-white hover:border-gray-200 hover:shadow-sm dark:border-gray-800 dark:bg-gray-900"
      }`}
    >
      {selected && (
        <div className="absolute right-2.5 top-2.5 flex h-5 w-5 items-center justify-center rounded-full bg-tennis-600 text-white">
          <FontAwesomeIcon icon={faCheck} className="h-3 w-3" />
        </div>
      )}
      <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${selected ? "bg-tennis-600 text-white" : "bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400"}`}>
        {icon}
      </div>
      <div>
        <p className={`text-sm font-bold ${selected ? "text-tennis-700 dark:text-tennis-300" : "text-gray-700 dark:text-gray-300"}`}>{title}</p>
        <p className="mt-0.5 text-xs text-gray-400">{subtitle}</p>
      </div>
    </button>
  );
}

export default function NewMatchPage() {
  const { status } = useSession();
  const router = useRouter();

  const [step, setStep] = useState<Step>("players");
  const [loading, setLoading] = useState(false);
  const [isDoubles, setIsDoubles] = useState(false);
  const [players, setPlayers] = useState<string[]>(["", ""]);
  const [bestOf, setBestOf] = useState("3");
  const [gamesPerSet, setGamesPerSet] = useState("6");

  if (status === "loading") {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-tennis-100 border-t-tennis-600" />
      </div>
    );
  }

  if (status === "unauthenticated") {
    router.push("/auth/login");
    return null;
  }

  function handlePlayerChange(index: number, value: string) {
    setPlayers((prev) => {
      const next = [...prev];
      next[index] = value;
      return next;
    });
  }

  function toggleDoubles() {
    if (isDoubles) {
      setPlayers(["", ""]);
    } else {
      setPlayers(["", "", "", ""]);
    }
    setIsDoubles(!isDoubles);
  }

  function canProceedToConfig() {
    return players.every((p) => p.trim().length >= 2);
  }

  async function handleCreateMatch() {
    setLoading(true);
    try {
      const res = await fetch("/api/matches", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          playerNames: players.map((name, i) => ({
            name: name.trim(),
            side: i < (isDoubles ? 2 : 1) ? "team1" : "team2",
          })),
          isDoubles,
          config: {
            bestOf: parseInt(bestOf),
            gamesPerSet: parseInt(gamesPerSet),
          },
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed to create match");
        return;
      }

      toast.success("Match created! Let's play.");
      router.push(`/match/live/${data.matchId}`);
    } catch {
      toast.error("Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  const slideVariants = {
    enter: { opacity: 0, x: 24 },
    center: { opacity: 1, x: 0 },
    exit: { opacity: 0, x: -24 },
  };

  return (
    <div className="min-h-[calc(100vh-60px)] bg-gray-50 px-4 py-10 dark:bg-[#050f0a]">
      <div className="mx-auto max-w-lg">
        {/* Header */}
        <div className="mb-8">
          <div className="mb-1 flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-tennis-600 text-white">
              <TennisBall className="h-4 w-4" />
            </div>
            <span className="text-xs font-semibold uppercase tracking-widest text-tennis-600 dark:text-tennis-400">New Match</span>
          </div>
          <h1 className="text-2xl font-black tracking-tight text-gray-900 dark:text-white">
            Set up your match
          </h1>
        </div>

        {/* Step indicator */}
        <div className="mb-8 flex justify-center">
          <StepIndicator current={step} />
        </div>

        {/* Card */}
        <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900">
          <AnimatePresence mode="wait">
            {/* Step 1: Players */}
            {step === "players" && (
              <motion.div
                key="players"
                variants={slideVariants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ duration: 0.2 }}
                className="p-6"
              >
                <div className="mb-6">
                  <h2 className="text-base font-bold text-gray-900 dark:text-white">Match type</h2>
                  <p className="mt-0.5 text-sm text-gray-400">Choose singles or doubles</p>
                </div>

                <div className="mb-6 grid grid-cols-2 gap-3">
                  <FormatCard
                    selected={!isDoubles}
                    onClick={() => { if (isDoubles) toggleDoubles(); }}
                    icon={<FontAwesomeIcon icon={faUser} className="h-5 w-5" />}
                    title="Singles"
                    subtitle="1 vs 1"
                  />
                  <FormatCard
                    selected={isDoubles}
                    onClick={() => { if (!isDoubles) toggleDoubles(); }}
                    icon={<FontAwesomeIcon icon={faUsers} className="h-5 w-5" />}
                    title="Doubles"
                    subtitle="2 vs 2"
                  />
                </div>

                <div className="mb-6 space-y-4">
                  {isDoubles ? (
                    <>
                      <div className="rounded-xl border border-tennis-100 bg-tennis-50/50 p-4 dark:border-tennis-800/50 dark:bg-tennis-950/20">
                        <p className="mb-3 text-xs font-bold uppercase tracking-widest text-tennis-600 dark:text-tennis-400">Team 1</p>
                        <div className="grid grid-cols-2 gap-3">
                          {[0, 1].map((i) => (
                            <Input
                              key={i}
                              placeholder={`Player ${i + 1} name`}
                              value={players[i]}
                              onChange={(e) => handlePlayerChange(i, e.target.value)}
                              className="h-10 border-gray-200 bg-white text-sm dark:border-gray-700 dark:bg-gray-800"
                            />
                          ))}
                        </div>
                      </div>
                      <div className="rounded-xl border border-gray-100 bg-gray-50/50 p-4 dark:border-gray-800 dark:bg-gray-800/20">
                        <p className="mb-3 text-xs font-bold uppercase tracking-widest text-gray-500">Team 2</p>
                        <div className="grid grid-cols-2 gap-3">
                          {[2, 3].map((i) => (
                            <Input
                              key={i}
                              placeholder={`Player ${i - 1} name`}
                              value={players[i]}
                              onChange={(e) => handlePlayerChange(i, e.target.value)}
                              className="h-10 border-gray-200 bg-white text-sm dark:border-gray-700 dark:bg-gray-800"
                            />
                          ))}
                        </div>
                      </div>
                    </>
                  ) : (
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <p className="mb-2 text-xs font-bold uppercase tracking-widest text-tennis-600 dark:text-tennis-400">Player 1</p>
                        <Input
                          placeholder="Name Surname"
                          value={players[0]}
                          onChange={(e) => handlePlayerChange(0, e.target.value)}
                          className="h-11 border-gray-200 bg-white focus-visible:ring-tennis-500 dark:border-gray-700 dark:bg-gray-800"
                        />
                      </div>
                      <div>
                        <p className="mb-2 text-xs font-bold uppercase tracking-widest text-gray-500">Player 2</p>
                        <Input
                          placeholder="Name Surname"
                          value={players[1]}
                          onChange={(e) => handlePlayerChange(1, e.target.value)}
                          className="h-11 border-gray-200 bg-white focus-visible:ring-tennis-500 dark:border-gray-700 dark:bg-gray-800"
                        />
                      </div>
                    </div>
                  )}
                </div>

                {!canProceedToConfig() && players.some((p) => p.length > 0) && (
                  <p className="mb-4 text-xs text-amber-600 dark:text-amber-400">All player names must be at least 2 characters.</p>
                )}

                <Button
                  onClick={() => setStep("config")}
                  disabled={!canProceedToConfig()}
                  className="w-full gap-2 rounded-xl bg-tennis-600 font-semibold hover:bg-tennis-700 disabled:opacity-50"
                >
                  Next: Match Format
                  <FontAwesomeIcon icon={faArrowRight} className="h-4 w-4" />
                </Button>
              </motion.div>
            )}

            {/* Step 2: Config */}
            {step === "config" && (
              <motion.div
                key="config"
                variants={slideVariants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ duration: 0.2 }}
                className="p-6"
              >
                <div className="mb-6">
                  <h2 className="text-base font-bold text-gray-900 dark:text-white">Match format</h2>
                  <p className="mt-0.5 text-sm text-gray-400">Configure how the match is played</p>
                </div>

                <div className="mb-6 space-y-5">
                  <div>
                    <p className="mb-3 text-sm font-semibold text-gray-700 dark:text-gray-300">Number of sets</p>
                    <div className="grid grid-cols-2 gap-3">
                      <FormatCard
                        selected={bestOf === "3"}
                        onClick={() => setBestOf("3")}
                        icon={<FontAwesomeIcon icon={faTrophy} className="h-5 w-5" />}
                        title="Best of 3"
                        subtitle="First to 2 sets"
                      />
                      <FormatCard
                        selected={bestOf === "5"}
                        onClick={() => setBestOf("5")}
                        icon={<FontAwesomeIcon icon={faTrophy} className="h-5 w-5" />}
                        title="Best of 5"
                        subtitle="First to 3 sets"
                      />
                    </div>
                  </div>

                  <div>
                    <p className="mb-3 text-sm font-semibold text-gray-700 dark:text-gray-300">Games per set</p>
                    <div className="grid grid-cols-2 gap-3">
                      <FormatCard
                        selected={gamesPerSet === "4"}
                        onClick={() => setGamesPerSet("4")}
                        icon={<FontAwesomeIcon icon={faBolt} className="h-5 w-5" />}
                        title="Fast set"
                        subtitle="First to 4 games"
                      />
                      <FormatCard
                        selected={gamesPerSet === "6"}
                        onClick={() => setGamesPerSet("6")}
                        icon={<TennisBall className="h-5 w-5" />}
                        title="Standard"
                        subtitle="First to 6 games"
                      />
                    </div>
                  </div>
                </div>

                <div className="flex gap-3">
                  <Button
                    variant="outline"
                    onClick={() => setStep("players")}
                    className="gap-2 rounded-xl border-gray-200 dark:border-gray-700"
                  >
                    <FontAwesomeIcon icon={faArrowLeft} className="h-4 w-4" />
                    Back
                  </Button>
                  <Button
                    onClick={() => setStep("confirm")}
                    className="flex-1 gap-2 rounded-xl bg-tennis-600 font-semibold hover:bg-tennis-700"
                  >
                    Review Match
                    <FontAwesomeIcon icon={faArrowRight} className="h-4 w-4" />
                  </Button>
                </div>
              </motion.div>
            )}

            {/* Step 3: Confirm */}
            {step === "confirm" && (
              <motion.div
                key="confirm"
                variants={slideVariants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ duration: 0.2 }}
                className="p-6"
              >
                <div className="mb-6">
                  <h2 className="text-base font-bold text-gray-900 dark:text-white">Ready to play?</h2>
                  <p className="mt-0.5 text-sm text-gray-400">Review your match setup</p>
                </div>

                {/* Summary */}
                <div className="mb-6 space-y-3">
                  {/* Players vs */}
                  <div className="overflow-hidden rounded-xl border border-gray-100 bg-gray-50 dark:border-gray-800 dark:bg-gray-800/50">
                    <div className="border-b border-gray-100 px-4 py-3 dark:border-gray-800">
                      <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400">
                        {isDoubles ? "Doubles" : "Singles"} Match
                      </p>
                    </div>
                    {isDoubles ? (
                      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 px-4 py-4">
                        <div className="text-center">
                          <p className="text-[9px] font-bold uppercase tracking-widest text-tennis-600 mb-1">Team 1</p>
                          <p className="text-sm font-bold text-gray-900 dark:text-white">{players[0]}</p>
                          <p className="text-sm font-bold text-gray-900 dark:text-white">{players[1]}</p>
                        </div>
                        <div className="flex h-8 w-8 items-center justify-center rounded-full border border-gray-200 bg-white text-xs font-black text-gray-400 dark:border-gray-700 dark:bg-gray-900">
                          vs
                        </div>
                        <div className="text-center">
                          <p className="text-[9px] font-bold uppercase tracking-widest text-gray-400 mb-1">Team 2</p>
                          <p className="text-sm font-bold text-gray-900 dark:text-white">{players[2]}</p>
                          <p className="text-sm font-bold text-gray-900 dark:text-white">{players[3]}</p>
                        </div>
                      </div>
                    ) : (
                      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 px-4 py-5">
                        <div className="text-center">
                          <p className="text-[9px] font-bold uppercase tracking-widest text-tennis-600 mb-1">Player 1</p>
                          <p className="text-sm font-bold text-gray-900 dark:text-white">{players[0]}</p>
                        </div>
                        <div className="flex h-8 w-8 items-center justify-center rounded-full border border-gray-200 bg-white text-xs font-black text-gray-400 dark:border-gray-700 dark:bg-gray-900">
                          vs
                        </div>
                        <div className="text-center">
                          <p className="text-[9px] font-bold uppercase tracking-widest text-gray-400 mb-1">Player 2</p>
                          <p className="text-sm font-bold text-gray-900 dark:text-white">{players[1]}</p>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Format pills */}
                  <div className="flex gap-2">
                    <div className="flex-1 rounded-xl border border-gray-100 bg-gray-50 px-4 py-3 text-center dark:border-gray-800 dark:bg-gray-800/50">
                      <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400">Format</p>
                      <p className="mt-1 text-sm font-bold text-gray-900 dark:text-white">Best of {bestOf}</p>
                    </div>
                    <div className="flex-1 rounded-xl border border-gray-100 bg-gray-50 px-4 py-3 text-center dark:border-gray-800 dark:bg-gray-800/50">
                      <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400">Games / Set</p>
                      <p className="mt-1 text-sm font-bold text-gray-900 dark:text-white">
                        {gamesPerSet} {gamesPerSet === "4" ? "(Fast)" : "(Standard)"}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex gap-3">
                  <Button
                    variant="outline"
                    onClick={() => setStep("config")}
                    className="gap-2 rounded-xl border-gray-200 dark:border-gray-700"
                  >
                    <FontAwesomeIcon icon={faArrowLeft} className="h-4 w-4" />
                    Back
                  </Button>
                  <Button
                    onClick={handleCreateMatch}
                    disabled={loading}
                    className="flex-1 gap-2 rounded-xl bg-tennis-600 font-semibold shadow-md shadow-tennis-500/20 hover:bg-tennis-700"
                  >
                    {loading ? (
                      <FontAwesomeIcon icon={faSpinner} className="h-4 w-4 animate-spin" />
                    ) : (
                      <TennisBall className="h-4 w-4" />
                    )}
                    Start Match
                  </Button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
