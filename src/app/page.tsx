"use client";

import { useState, useRef, useCallback } from "react";
import Link from "next/link";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { Button } from "@/components/ui/button";
import { TennisBall } from "@/components/icons/TennisBall";
import { TennisBallLoader } from "@/components/TennisBallLoader";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faChartBar,
  faUsers,
  faBullseye,
  faArrowRight,
  faMedal,
  faBolt,
  faShield,
  faStar,
} from "@fortawesome/free-solid-svg-icons";

gsap.registerPlugin(ScrollTrigger);

const SLAMS = [
  {
    name: "Australian Open",
    city: "Melbourne",
    surface: "Hard Court",
    from: "#1e3a8a",
    via: "#1e3a5f",
    to: "#0f172a",
    accent: "#60a5fa",
    lineColor: "rgba(96,165,250,0.08)",
  },
  {
    name: "Roland Garros",
    city: "Paris",
    surface: "Clay Court",
    from: "#9a3412",
    via: "#7f1d1d",
    to: "#3b0d0d",
    accent: "#fb923c",
    lineColor: "rgba(251,146,60,0.08)",
  },
  {
    name: "Wimbledon",
    city: "London",
    surface: "Grass Court",
    from: "#14532d",
    via: "#052e16",
    to: "#021810",
    accent: "#4ade80",
    lineColor: "rgba(74,222,128,0.08)",
  },
  {
    name: "US Open",
    city: "New York",
    surface: "Hard Court",
    from: "#164e63",
    via: "#1e3a8a",
    to: "#0c1445",
    accent: "#22d3ee",
    lineColor: "rgba(34,211,238,0.08)",
  },
];

export default function LandingPage() {
  const [loaded, setLoaded] = useState(false);
  const [activeSlam, setActiveSlam] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const slamTimerRef = useRef<gsap.core.Tween | null>(null);
  const slideBgRef = useRef<HTMLDivElement>(null);

  const handleLoaderComplete = useCallback(() => {
    setLoaded(true);
  }, []);

  const goToSlam = useCallback((index: number) => {
    if (slamTimerRef.current) slamTimerRef.current.kill();

    gsap.to(slideBgRef.current, {
      opacity: 0,
      duration: 0.35,
      ease: "power2.in",
      onComplete: () => {
        setActiveSlam(index);
        gsap.to(slideBgRef.current, {
          opacity: 1,
          duration: 0.5,
          ease: "power2.out",
        });
      },
    });
  }, []);

  useGSAP(
    () => {
      if (!loaded) return;

      // Hero entrance
      const tl = gsap.timeline();
      tl.fromTo(".hero-badge", { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.45, ease: "power2.out" })
        .fromTo(".hero-title", { opacity: 0, y: 44 }, { opacity: 1, y: 0, duration: 0.55, ease: "power3.out" }, "-=0.2")
        .fromTo(".hero-subtitle", { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.45, ease: "power2.out" }, "-=0.25")
        .fromTo(".hero-cta", { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.4, ease: "power2.out" }, "-=0.2")
        .fromTo(".hero-scorecard", { opacity: 0, y: 48, scale: 0.96 }, { opacity: 1, y: 0, scale: 1, duration: 0.6, ease: "power3.out" }, "-=0.15")
        .fromTo(".slam-dots", { opacity: 0 }, { opacity: 1, duration: 0.3 }, "-=0.3");

      // Auto-advance carousel
      const advance = () => {
        slamTimerRef.current = gsap.delayedCall(5, () => {
          setActiveSlam((prev) => {
            const next = (prev + 1) % SLAMS.length;
            gsap.to(slideBgRef.current, {
              opacity: 0, duration: 0.35, ease: "power2.in",
              onComplete: () => {
                gsap.to(slideBgRef.current, { opacity: 1, duration: 0.5, ease: "power2.out" });
              },
            });
            return next;
          });
          advance();
        });
      };
      advance();

      // Feature cards
      ScrollTrigger.batch(".feature-card", {
        onEnter: (els) =>
          gsap.fromTo(els,
            { opacity: 0, y: 32 },
            { opacity: 1, y: 0, stagger: 0.08, duration: 0.5, ease: "power2.out" }
          ),
        once: true,
        start: "top 85%",
      });

      // Steps
      gsap.fromTo(".step-item",
        { opacity: 0, y: 28 },
        {
          opacity: 1, y: 0, stagger: 0.15, duration: 0.5, ease: "power2.out",
          scrollTrigger: { trigger: ".steps-section", start: "top 78%" },
        }
      );

      // CTA
      gsap.fromTo(".cta-block",
        { opacity: 0, scale: 0.95 },
        {
          opacity: 1, scale: 1, duration: 0.6, ease: "back.out(1.4)",
          scrollTrigger: { trigger: ".cta-block", start: "top 82%" },
        }
      );

      return () => {
        if (slamTimerRef.current) slamTimerRef.current.kill();
        ScrollTrigger.getAll().forEach((t) => t.kill());
      };
    },
    { scope: containerRef, dependencies: [loaded] }
  );

  const slam = SLAMS[activeSlam];

  return (
    <>
      {!loaded && <TennisBallLoader onComplete={handleLoaderComplete} />}

      <div ref={containerRef} className="relative overflow-hidden bg-white dark:bg-[#050f0a]">

        {/* ── HERO ─────────────────────────────────────────────────── */}
        <section className="relative flex min-h-[96vh] flex-col items-center justify-center px-4 pt-16 pb-24 overflow-hidden">

          {/* Animated Grand Slam background */}
          <div
            ref={slideBgRef}
            className="absolute inset-0 transition-none"
            style={{
              background: `linear-gradient(135deg, ${slam.from} 0%, ${slam.via} 50%, ${slam.to} 100%)`,
            }}
          >
            {/* Court line pattern */}
            <div
              className="absolute inset-0"
              style={{
                backgroundImage: `
                  repeating-linear-gradient(0deg, ${slam.lineColor} 0px, ${slam.lineColor} 1px, transparent 1px, transparent 60px),
                  repeating-linear-gradient(90deg, ${slam.lineColor} 0px, ${slam.lineColor} 1px, transparent 1px, transparent 60px)
                `,
              }}
            />
            {/* Vignette */}
            <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-black/20 to-black/60" />
          </div>

          {/* Content */}
          <div className="relative z-10 mx-auto max-w-5xl text-center">

            {/* Venue badge */}
            <div className="hero-badge mb-5 inline-flex items-center gap-2.5 rounded-full border px-4 py-1.5"
              style={{ borderColor: `${slam.accent}40`, backgroundColor: `${slam.accent}15` }}>
              <span className="h-1.5 w-1.5 rounded-full animate-pulse" style={{ backgroundColor: slam.accent }} />
              <span className="text-xs font-bold uppercase tracking-widest" style={{ color: slam.accent }}>
                {slam.name} · {slam.city} · {slam.surface}
              </span>
            </div>

            <h1 className="hero-title text-5xl font-black tracking-tight text-white sm:text-7xl lg:text-8xl drop-shadow-lg">
              Score Every{" "}
              <span className="relative inline-block">
                <span
                  className="relative z-10 bg-clip-text text-transparent"
                  style={{ backgroundImage: `linear-gradient(135deg, ${slam.accent}, #ffffff)` }}
                >
                  Point
                </span>
                <span
                  className="absolute bottom-1 left-0 right-0 h-3 -skew-x-3 opacity-30"
                  style={{ backgroundColor: slam.accent }}
                />
              </span>
            </h1>

            <p className="hero-subtitle mx-auto mt-6 max-w-2xl text-lg text-white/70 sm:text-xl drop-shadow">
              The modern way to track tennis matches. Real-time scoring with proper tennis rules, match history, and player stats — all in one place.
            </p>

            <div className="hero-cta mt-10 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
              <Link href="/auth/register">
                <Button
                  size="lg"
                  className="h-12 gap-2 rounded-full px-8 text-base font-semibold shadow-xl transition-all hover:scale-105"
                  style={{ backgroundColor: slam.accent, color: slam.to }}
                >
                  Start Tracking Free
                  <FontAwesomeIcon icon={faArrowRight} className="h-5 w-5" />
                </Button>
              </Link>
              <Link href="/auth/login">
                <Button
                  variant="outline"
                  size="lg"
                  className="h-12 gap-2 rounded-full border-white/30 bg-white/10 px-8 text-base text-white backdrop-blur-sm hover:bg-white/20"
                >
                  Sign In
                </Button>
              </Link>
            </div>

            <div className="hero-cta mt-6 flex items-center justify-center gap-1 text-sm text-white/50">
              {[...Array(5)].map((_, i) => (
                <FontAwesomeIcon key={i} icon={faStar} className="h-3.5 w-3.5 text-yellow-400/80" />
              ))}
              <span className="ml-2">Trusted by tennis players everywhere</span>
            </div>
          </div>

          {/* Score card */}
          <div className="hero-scorecard relative z-10 mx-auto mt-14 w-full max-w-2xl opacity-0">
            <div className="overflow-hidden rounded-2xl border-[3px] shadow-2xl"
              style={{ borderColor: slam.accent + "80", backgroundColor: slam.accent + "15", backdropFilter: "blur(16px)" }}>
              <div className="flex items-center justify-between border-b px-5 py-3"
                style={{ borderColor: slam.accent + "40" }}>
                <div className="flex items-center gap-2.5">
                  <span className="flex h-7 w-7 items-center justify-center rounded-md border-2 border-white/20 bg-white/10 text-sm">🎾</span>
                  <span className="text-xs font-black uppercase tracking-widest text-white">Live Match</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full animate-pulse" style={{ backgroundColor: slam.accent }} />
                  <span className="text-[10px] font-black uppercase tracking-wider text-white/60">Recording</span>
                </div>
              </div>

              <div className="grid grid-cols-3 divide-x" style={{ borderColor: slam.accent + "30" }}>
                <div className="bg-white/10 px-5 py-6 text-center backdrop-blur-sm">
                  <p className="mb-3 text-sm font-black uppercase tracking-tight text-white">
                    R. Federer <span className="ml-1 inline-block h-2 w-2 rounded-full" style={{ backgroundColor: slam.accent }} />
                  </p>
                  <div className="flex items-center justify-center gap-5">
                    <div>
                      <div className="text-[9px] font-black uppercase tracking-widest text-white/40">Sets</div>
                      <div className="font-score text-4xl font-black text-white">1</div>
                    </div>
                    <div className="h-8 w-px bg-white/10" />
                    <div>
                      <div className="text-[9px] font-black uppercase tracking-widest text-white/40">Games</div>
                      <div className="font-score text-4xl font-black text-white">4</div>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col items-center justify-center px-4 py-6" style={{ backgroundColor: slam.accent + "25" }}>
                  <div className="text-[9px] font-black uppercase tracking-widest text-white/60">Points</div>
                  <div className="font-score mt-1 text-5xl font-black text-white">40</div>
                  <div className="mt-2 flex gap-1">
                    {[1, 1, 1].map((_, i) => (
                      <span key={i} className="h-2 w-2 rounded-full border-2 border-white/30" style={{ backgroundColor: slam.accent }} />
                    ))}
                    <span className="mx-1 text-[8px] font-black text-white/30">vs</span>
                    {[1, 1].map((_, i) => (
                      <span key={i} className="h-2 w-2 rounded-full border-2 border-white/30 bg-white/20" />
                    ))}
                  </div>
                </div>

                <div className="bg-white/10 px-5 py-6 text-center backdrop-blur-sm">
                  <p className="mb-3 text-sm font-black uppercase tracking-tight text-white">N. Djokovic</p>
                  <div className="flex items-center justify-center gap-5">
                    <div>
                      <div className="text-[9px] font-black uppercase tracking-widest text-white/40">Sets</div>
                      <div className="font-score text-4xl font-black text-white">1</div>
                    </div>
                    <div className="h-8 w-px bg-white/10" />
                    <div>
                      <div className="text-[9px] font-black uppercase tracking-widest text-white/40">Games</div>
                      <div className="font-score text-4xl font-black text-white">3</div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="border-t px-5 py-2" style={{ borderColor: slam.accent + "40" }}>
                <div className="flex items-center gap-4 text-[10px] font-black uppercase tracking-widest text-white/40">
                  <span>Set 1: 6 — 4</span>
                  <span className="text-white/20">|</span>
                  <span>Set 2: In progress</span>
                </div>
              </div>
            </div>
          </div>

          {/* Slam dot indicators */}
          <div className="slam-dots absolute bottom-8 left-0 right-0 flex items-center justify-center gap-2.5 opacity-0">
            {SLAMS.map((s, i) => (
              <button
                key={s.name}
                onClick={() => goToSlam(i)}
                className="h-2 rounded-full transition-all duration-300 focus:outline-none"
                style={{
                  width: i === activeSlam ? "28px" : "8px",
                  backgroundColor: i === activeSlam ? slam.accent : "rgba(255,255,255,0.3)",
                }}
                aria-label={`Go to ${s.name}`}
              />
            ))}
          </div>
        </section>

        {/* ── FEATURES ─────────────────────────────────────────────── */}
        <section className="relative bg-gray-50 px-4 py-24 dark:bg-[#070f0a]">
          <div className="mx-auto max-w-6xl">
            <div className="text-center">
              <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-tennis-600 dark:text-tennis-400">
                Everything you need
              </p>
              <h2 className="text-3xl font-black tracking-tight text-gray-900 dark:text-white sm:text-5xl">
                Built for tennis players
              </h2>
              <p className="mx-auto mt-4 max-w-xl text-gray-500 dark:text-gray-400">
                From your first point to the final set — track every match with proper tennis rules built in.
              </p>
            </div>

            <div className="mt-16 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {features.map((feature) => (
                <div
                  key={feature.title}
                  className="feature-card group relative overflow-hidden rounded-2xl border border-gray-100 bg-white p-8 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-tennis-200 hover:shadow-md dark:border-gray-800 dark:bg-gray-900/50 dark:hover:border-tennis-700 opacity-0"
                >
                  <div className="absolute right-0 top-0 h-24 w-24 translate-x-8 -translate-y-8 rounded-full bg-tennis-50 opacity-60 transition-transform group-hover:scale-125 dark:bg-tennis-950/40" />
                  <div className="relative">
                    <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-tennis-50 text-tennis-600 dark:bg-tennis-950 dark:text-tennis-400">
                      {feature.icon}
                    </div>
                    <h3 className="mb-2 text-base font-bold text-gray-900 dark:text-white">{feature.title}</h3>
                    <p className="text-sm leading-relaxed text-gray-500 dark:text-gray-400">{feature.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── HOW IT WORKS ─────────────────────────────────────────── */}
        <section className="steps-section px-4 py-24">
          <div className="mx-auto max-w-4xl">
            <div className="mb-16 text-center">
              <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-tennis-600 dark:text-tennis-400">
                Get started in minutes
              </p>
              <h2 className="text-3xl font-black tracking-tight text-gray-900 dark:text-white sm:text-4xl">
                Simple to use
              </h2>
            </div>

            <div className="relative grid gap-8 md:grid-cols-3">
              <div className="absolute left-0 right-0 top-6 hidden h-px bg-gradient-to-r from-transparent via-tennis-200 to-transparent md:block dark:via-tennis-800" />
              {steps.map((step, i) => (
                <div key={step.title} className="step-item relative text-center opacity-0">
                  <div className="relative z-10 mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-full border-2 border-tennis-200 bg-white text-sm font-black text-tennis-600 dark:border-tennis-700 dark:bg-gray-900 dark:text-tennis-400">
                    {i + 1}
                  </div>
                  <h3 className="mb-2 text-base font-bold text-gray-900 dark:text-white">{step.title}</h3>
                  <p className="text-sm text-gray-500 dark:text-gray-400">{step.description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── CTA ──────────────────────────────────────────────────── */}
        <section className="relative overflow-hidden px-4 py-24">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_80%_80%_at_50%_50%,rgba(34,197,94,0.08),transparent)]" />
          <div className="cta-block relative mx-auto max-w-2xl text-center opacity-0">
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
                className="mt-8 h-12 gap-2 rounded-full bg-tennis-600 px-10 text-base font-semibold shadow-lg shadow-tennis-500/25 hover:bg-tennis-700 hover:scale-105 transition-all"
              >
                Create Free Account
                <FontAwesomeIcon icon={faArrowRight} className="h-5 w-5" />
              </Button>
            </Link>
          </div>
        </section>

        {/* ── FOOTER ───────────────────────────────────────────────── */}
        <footer className="border-t border-gray-100 px-4 py-8 dark:border-gray-800">
          <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 sm:flex-row">
            <div className="flex items-center gap-2 text-sm font-bold text-gray-600 dark:text-gray-400">
              <TennisBall className="h-4 w-4 text-tennis-500" />
              TennisScore
            </div>
            <p className="text-xs text-gray-400">
              &copy; {new Date().getFullYear()} TennisScore. Built for players, by players.
            </p>
            <div className="flex gap-4 text-xs text-gray-400">
              <Link href="/auth/login" className="hover:text-tennis-600 transition-colors">Sign In</Link>
              <Link href="/auth/register" className="hover:text-tennis-600 transition-colors">Sign Up</Link>
            </div>
          </div>
        </footer>
      </div>
    </>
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
