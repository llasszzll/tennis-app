"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { TennisBall } from "@/components/icons/TennisBall";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faChartBar, faUsers, faBullseye, faArrowRight, faMedal, faBolt, faShield, faStar } from "@fortawesome/free-solid-svg-icons";

const fadeInUp = {
  initial: { opacity: 0, y: 32 },
  animate: { opacity: 1, y: 0 },
};

const stagger = { transition: { staggerChildren: 0.08 } };

export default function LandingPage() {
  return (
    <div className="relative overflow-hidden bg-white dark:bg-[#050f0a]">
      {/* Hero */}
      <section className="relative flex min-h-[92vh] flex-col items-center justify-center px-4 pt-16 pb-24">
        {/* Background mesh */}
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_60%_at_50%_-10%,rgba(34,197,94,0.15),transparent)]" />
          <div className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-tennis-200 to-transparent dark:via-tennis-800" />
        </div>

        <motion.div
          className="relative z-10 mx-auto max-w-5xl text-center"
          initial="initial"
          animate="animate"
          variants={stagger}
        >
          {/* Badge */}
          <motion.div variants={fadeInUp} className="mb-6 inline-flex items-center gap-2 rounded-full border border-tennis-200 bg-tennis-50 px-4 py-1.5 dark:border-tennis-800 dark:bg-tennis-950">
            <span className="h-1.5 w-1.5 rounded-full bg-tennis-500 animate-pulse" />
            <span className="text-xs font-semibold uppercase tracking-wider text-tennis-700 dark:text-tennis-400">
              Live Match Scoring
            </span>
          </motion.div>

          <motion.h1
            variants={fadeInUp}
            className="text-5xl font-black tracking-tight text-gray-900 dark:text-white sm:text-7xl lg:text-8xl"
          >
            Score Every{" "}
            <span className="relative inline-block">
              <span className="relative z-10 bg-gradient-to-r from-tennis-600 to-tennis-400 bg-clip-text text-transparent">
                Point
              </span>
              <span className="absolute bottom-1 left-0 right-0 h-3 -skew-x-3 bg-tennis-100 dark:bg-tennis-900/60" />
            </span>
          </motion.h1>

          <motion.p
            variants={fadeInUp}
            className="mx-auto mt-6 max-w-2xl text-lg text-gray-500 dark:text-gray-400 sm:text-xl"
          >
            The modern way to track tennis matches. Real-time scoring with proper tennis rules, match history, and player stats — all in one place.
          </motion.p>

          <motion.div
            variants={fadeInUp}
            className="mt-10 flex flex-col items-center gap-3 sm:flex-row sm:justify-center"
          >
            <Link href="/auth/register">
              <Button
                size="lg"
                className="h-12 gap-2 rounded-full bg-tennis-600 px-8 text-base font-semibold shadow-lg shadow-tennis-500/25 hover:bg-tennis-700 hover:shadow-tennis-500/40 transition-all"
              >
                Start Tracking Free
                <FontAwesomeIcon icon={faArrowRight} className="h-5 w-5" />
              </Button>
            </Link>
            <Link href="/auth/login">
              <Button
                variant="outline"
                size="lg"
                className="h-12 gap-2 rounded-full border-gray-200 px-8 text-base dark:border-gray-700"
              >
                Sign In
              </Button>
            </Link>
          </motion.div>

          {/* Trust line */}
          <motion.div variants={fadeInUp} className="mt-8 flex items-center justify-center gap-1 text-sm text-gray-400">
            {[...Array(5)].map((_, i) => (
              <FontAwesomeIcon key={i} icon={faStar} className="h-3.5 w-3.5 text-yellow-400" />
            ))}
            <span className="ml-2">Trusted by tennis players everywhere</span>
          </motion.div>
        </motion.div>

        {/* Mock Score Card */}
        <motion.div
          className="relative z-10 mx-auto mt-16 w-full max-w-2xl"
          initial={{ opacity: 0, y: 40, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ delay: 0.5, duration: 0.6, ease: "easeOut" }}
        >
          <div className="overflow-hidden rounded-2xl border-[3px] border-[#05060f] bg-[#00ffa0] shadow-[0.4rem_0.4rem_#05060f]">
            {/* Header bar */}
            <div className="flex items-center justify-between border-b-[3px] border-[#05060f] px-5 py-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-7 w-7 items-center justify-center rounded-md border-[2px] border-[#05060f] bg-white text-sm">🎾</span>
                <span className="text-xs font-black uppercase tracking-widest text-[#05060f]">Live Match</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[#05060f] animate-pulse" />
                <span className="text-[10px] font-black uppercase tracking-wider text-[#05060f]/70">Recording</span>
              </div>
            </div>

            {/* Score grid */}
            <div className="grid grid-cols-3 divide-x-[3px] divide-[#05060f]">
              {/* Player 1 */}
              <div className="bg-white px-5 py-6 text-center">
                <p className="mb-3 text-sm font-black uppercase tracking-tight text-[#05060f]">
                  R. Federer <span className="ml-1 inline-block h-2 w-2 rounded-full bg-[#00ffa0]" />
                </p>
                <div className="flex items-center justify-center gap-5">
                  <div>
                    <div className="text-[9px] font-black uppercase tracking-widest text-[#05060f]/40">Sets</div>
                    <div className="font-score text-4xl font-black text-[#05060f]">1</div>
                  </div>
                  <div className="h-8 w-px bg-[#05060f]/10" />
                  <div>
                    <div className="text-[9px] font-black uppercase tracking-widest text-[#05060f]/40">Games</div>
                    <div className="font-score text-4xl font-black text-[#05060f]">4</div>
                  </div>
                </div>
              </div>

              {/* Center score */}
              <div className="flex flex-col items-center justify-center bg-[#00ffa0] px-4 py-6">
                <div className="text-[9px] font-black uppercase tracking-widest text-[#05060f]/60">Points</div>
                <div className="font-score mt-1 text-5xl font-black text-[#05060f]">40</div>
                <div className="mt-2 flex gap-1">
                  {[1,1,1].map((_, i) => (
                    <span key={i} className="h-2 w-2 rounded-full border-[2px] border-[#05060f] bg-[#00ffa0]" />
                  ))}
                  <span className="mx-1 text-[8px] font-black text-[#05060f]/40">vs</span>
                  {[1,1].map((_, i) => (
                    <span key={i} className="h-2 w-2 rounded-full border-[2px] border-[#05060f] bg-[#00ffa0]" />
                  ))}
                </div>
              </div>

              {/* Player 2 */}
              <div className="bg-white px-5 py-6 text-center">
                <p className="mb-3 text-sm font-black uppercase tracking-tight text-[#05060f]">N. Djokovic</p>
                <div className="flex items-center justify-center gap-5">
                  <div>
                    <div className="text-[9px] font-black uppercase tracking-widest text-[#05060f]/40">Sets</div>
                    <div className="font-score text-4xl font-black text-[#05060f]">1</div>
                  </div>
                  <div className="h-8 w-px bg-[#05060f]/10" />
                  <div>
                    <div className="text-[9px] font-black uppercase tracking-widest text-[#05060f]/40">Games</div>
                    <div className="font-score text-4xl font-black text-[#05060f]">3</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Set history */}
            <div className="border-t-[3px] border-[#05060f] px-5 py-2">
              <div className="flex items-center gap-4 text-[10px] font-black uppercase tracking-widest text-[#05060f]/50">
                <span>Set 1: 6 — 4</span>
                <span className="text-[#05060f]/20">|</span>
                <span>Set 2: In progress</span>
              </div>
            </div>
          </div>

          {/* Caption */}
          <p className="mt-3 text-center text-xs text-gray-400">
            Live match scoreboard — tap a player name to score a point
          </p>
        </motion.div>
      </section>

      {/* Features */}
      <section className="relative bg-gray-50 px-4 py-24 dark:bg-[#070f0a]">
        <div className="mx-auto max-w-6xl">
          <motion.div
            className="text-center"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-tennis-600 dark:text-tennis-400">
              Everything you need
            </p>
            <h2 className="text-3xl font-black tracking-tight text-gray-900 dark:text-white sm:text-5xl">
              Built for tennis players
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-gray-500 dark:text-gray-400">
              From your first point to the final set — track every match with proper tennis rules built in.
            </p>
          </motion.div>

          <div className="mt-16 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((feature, i) => (
              <motion.div
                key={feature.title}
                className="group relative overflow-hidden rounded-2xl border border-gray-100 bg-white p-8 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-tennis-200 hover:shadow-md dark:border-gray-800 dark:bg-gray-900/50 dark:hover:border-tennis-700"
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.07 }}
              >
                <div className="absolute right-0 top-0 h-24 w-24 translate-x-8 -translate-y-8 rounded-full bg-tennis-50 opacity-60 transition-transform group-hover:scale-125 dark:bg-tennis-950/40" />
                <div className="relative">
                  <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-tennis-50 text-tennis-600 dark:bg-tennis-950 dark:text-tennis-400">
                    {feature.icon}
                  </div>
                  <h3 className="mb-2 text-base font-bold text-gray-900 dark:text-white">
                    {feature.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-gray-500 dark:text-gray-400">
                    {feature.description}
                  </p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="px-4 py-24">
        <div className="mx-auto max-w-4xl">
          <motion.div
            className="mb-16 text-center"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-tennis-600 dark:text-tennis-400">
              Get started in minutes
            </p>
            <h2 className="text-3xl font-black tracking-tight text-gray-900 dark:text-white sm:text-4xl">
              Simple to use
            </h2>
          </motion.div>

          <div className="relative grid gap-8 md:grid-cols-3">
            {/* Connecting line */}
            <div className="absolute left-0 right-0 top-6 hidden h-px bg-gradient-to-r from-transparent via-tennis-200 to-transparent md:block dark:via-tennis-800" />

            {steps.map((step, i) => (
              <motion.div
                key={step.title}
                className="relative text-center"
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.15 }}
              >
                <div className="relative z-10 mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-full border-2 border-tennis-200 bg-white text-sm font-black text-tennis-600 dark:border-tennis-700 dark:bg-gray-900 dark:text-tennis-400">
                  {i + 1}
                </div>
                <h3 className="mb-2 text-base font-bold text-gray-900 dark:text-white">{step.title}</h3>
                <p className="text-sm text-gray-500 dark:text-gray-400">{step.description}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="relative overflow-hidden px-4 py-24">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_80%_80%_at_50%_50%,rgba(34,197,94,0.08),transparent)]" />
        <motion.div
          className="relative mx-auto max-w-2xl text-center"
          initial={{ opacity: 0, scale: 0.97 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
        >
          <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl border border-tennis-200 bg-tennis-50 dark:border-tennis-800 dark:bg-tennis-950">
            <TennisBall className="h-8 w-8 text-tennis-600 dark:text-tennis-400" />
          </div>
          <h2 className="text-3xl font-black tracking-tight text-gray-900 dark:text-white sm:text-5xl">
            Ready to play?
          </h2>
          <p className="mt-4 text-gray-500 dark:text-gray-400">
            Create your free account and start tracking your first match in under a minute.
          </p>
          <Link href="/auth/register">
            <Button
              size="lg"
              className="mt-8 h-12 gap-2 rounded-full bg-tennis-600 px-10 text-base font-semibold shadow-lg shadow-tennis-500/25 hover:bg-tennis-700 transition-all"
            >
              Create Free Account
              <FontAwesomeIcon icon={faArrowRight} className="h-5 w-5" />
            </Button>
          </Link>
        </motion.div>
      </section>

      {/* Footer */}
      <footer className="border-t border-gray-100 px-4 py-8 dark:border-gray-800">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 sm:flex-row">
          <div className="flex items-center gap-2 text-sm font-bold text-gray-600 dark:text-gray-400">
            <TennisBall className="h-4 w-4 text-tennis-500" />
            Tennis App
          </div>
          <p className="text-xs text-gray-400">
            &copy; {new Date().getFullYear()} Tennis App. Built for players, by players.
          </p>
          <div className="flex gap-4 text-xs text-gray-400">
            <Link href="/auth/login" className="hover:text-tennis-600 transition-colors">Sign In</Link>
            <Link href="/auth/register" className="hover:text-tennis-600 transition-colors">Sign Up</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

const features = [
  {
    icon: <FontAwesomeIcon icon={faBolt} className="h-6 w-6" />,
    title: "Live Point Scoring",
    description: "Tap to score points in real-time. The app handles deuce, advantage, tiebreaks, and all tennis rules automatically.",
  },
  {
    icon: <FontAwesomeIcon icon={faUsers} className="h-6 w-6" />,
    title: "Singles & Doubles",
    description: "Full support for both singles and doubles matches with 2 or 4 players across all standard formats.",
  },
  {
    icon: <FontAwesomeIcon icon={faChartBar} className="h-6 w-6" />,
    title: "Match History",
    description: "Every match is saved with complete point-by-point history. Review your results and track your progress over time.",
  },
  {
    icon: <FontAwesomeIcon icon={faBullseye} className="h-6 w-6" />,
    title: "Double Fault Tracking",
    description: "Log double faults during play. See your fault statistics per match and track improvements over your season.",
  },
  {
    icon: <FontAwesomeIcon icon={faMedal} className="h-6 w-6" />,
    title: "Player Profiles",
    description: "Build your tennis profile with win/loss records, set win percentages, and head-to-head records against opponents.",
  },
  {
    icon: <FontAwesomeIcon icon={faShield} className="h-6 w-6" />,
    title: "Flexible Formats",
    description: "Best of 3 or 5 sets, 4 or 6 games per set. Configure your match exactly how you play on your court.",
  },
];

const steps = [
  {
    title: "Create an account",
    description: "Sign up in seconds. No credit card required — it's completely free.",
  },
  {
    title: "Set up your match",
    description: "Enter player names, choose singles or doubles, and pick your format.",
  },
  {
    title: "Score live",
    description: "Tap a player's button every time they win a point. The app takes care of the rest.",
  },
];
