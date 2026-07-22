"use client";

import { useState, useRef } from "react";
import Link from "next/link";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { Button } from "@/components/ui/button";
import { TennisBall } from "@/components/icons/TennisBall";
import { TennisBallLoader } from "@/components/TennisBallLoader";
import { TennisScoreLogo } from "@/components/TennisScoreLogo";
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
    image: "/img/centre-court-rod-laver-img.jpg",
    accent: "#60a5fa",
    overlay: "rgba(15,23,42,0.55)",
  },
  {
    name: "Roland Garros",
    city: "Paris",
    surface: "Clay Court",
    image: "/img/roland-garros-img.jpg",
    accent: "#fb923c",
    overlay: "rgba(59,13,13,0.55)",
  },
  {
    name: "Wimbledon",
    city: "London",
    surface: "Grass Court",
    image: "/img/Wimbledon-Centre-Court-img.jpg",
    accent: "#4ade80",
    overlay: "rgba(2,24,16,0.55)",
  },
  {
    name: "US Open",
    city: "New York",
    surface: "Hard Court",
    image: "/img/AP_US_Open_img.jfif",
    accent: "#22d3ee",
    overlay: "rgba(12,20,69,0.55)",
  },
];

export default function LandingPage() {
  const [loaded, setLoaded] = useState(false);
  const [activeSlam, setActiveSlam] = useState(0);

  const containerRef = useRef<HTMLDivElement>(null);
  const bgLayerRefs = useRef<(HTMLDivElement | null)[]>([]);
  const heroSectionRef = useRef<HTMLElement>(null);
  const featuresSectionRef = useRef<HTMLElement>(null);
  const stepsSectionRef = useRef<HTMLElement>(null);
  const ctaSectionRef = useRef<HTMLElement>(null);
  const currentSlamRef = useRef(0);

  useGSAP(
    () => {
      if (!loaded) return;

      // ── Fixed background crossfade per section ───────────────────
      const crossfadeTo = (nextIdx: number) => {
        const prev = currentSlamRef.current;
        if (prev === nextIdx) return;
        gsap.to(bgLayerRefs.current[prev], {
          opacity: 0,
          duration: 0.7,
          ease: "power2.inOut",
        });
        gsap.to(bgLayerRefs.current[nextIdx], {
          opacity: 1,
          duration: 0.7,
          ease: "power2.inOut",
        });
        currentSlamRef.current = nextIdx;
        setActiveSlam(nextIdx);
      };

      const sectionMap: {
        ref: React.RefObject<HTMLElement | null>;
        idx: number;
      }[] = [
        { ref: heroSectionRef, idx: 0 },
        { ref: featuresSectionRef, idx: 1 },
        { ref: stepsSectionRef, idx: 2 },
        { ref: ctaSectionRef, idx: 3 },
      ];

      sectionMap.forEach(({ ref, idx }) => {
        ScrollTrigger.create({
          trigger: ref.current,
          start: "top 55%",
          onEnter: () => crossfadeTo(idx),
          onEnterBack: () => crossfadeTo(idx),
        });
      });

      // ── Hero entrance ────────────────────────────────────────────
      gsap
        .timeline()
        .fromTo(
          ".hero-badge",
          { opacity: 0, y: 18 },
          { opacity: 1, y: 0, duration: 0.45, ease: "power2.out" },
        )
        .fromTo(
          ".hero-title",
          { opacity: 0, y: 44 },
          { opacity: 1, y: 0, duration: 0.55, ease: "power3.out" },
          "-=0.2",
        )
        .fromTo(
          ".hero-subtitle",
          { opacity: 0, y: 24 },
          { opacity: 1, y: 0, duration: 0.45, ease: "power2.out" },
          "-=0.25",
        )
        .fromTo(
          ".hero-cta",
          { opacity: 0, y: 20 },
          { opacity: 1, y: 0, duration: 0.4, ease: "power2.out" },
          "-=0.2",
        )
        .fromTo(
          ".hero-scorecard",
          { opacity: 0, y: 48, scale: 0.96 },
          { opacity: 1, y: 0, scale: 1, duration: 0.6, ease: "power3.out" },
          "-=0.15",
        );

      // Bounce scroll hint, then fade it out once user scrolls
      gsap.to(".scroll-dot", {
        y: 12,
        repeat: -1,
        yoyo: true,
        ease: "sine.inOut",
        duration: 0.85,
      });
      ScrollTrigger.create({
        trigger: featuresSectionRef.current,
        start: "top bottom",
        once: true,
        onEnter: () => gsap.to(".scroll-hint", { opacity: 0, duration: 0.4 }),
      });

      // ── Below-fold animations ────────────────────────────────────
      ScrollTrigger.batch(".feature-card", {
        onEnter: (els) =>
          gsap.fromTo(
            els,
            { opacity: 0, y: 32 },
            {
              opacity: 1,
              y: 0,
              stagger: 0.08,
              duration: 0.5,
              ease: "power2.out",
            },
          ),
        once: true,
        start: "top 85%",
      });

      gsap.fromTo(
        ".step-item",
        { opacity: 0, y: 28 },
        {
          opacity: 1,
          y: 0,
          stagger: 0.15,
          duration: 0.5,
          ease: "power2.out",
          scrollTrigger: { trigger: stepsSectionRef.current, start: "top 78%" },
        },
      );

      gsap.fromTo(
        ".cta-block",
        { opacity: 0, scale: 0.95 },
        {
          opacity: 1,
          scale: 1,
          duration: 0.6,
          ease: "back.out(1.4)",
          scrollTrigger: { trigger: ctaSectionRef.current, start: "top 82%" },
        },
      );

      return () => {
        ScrollTrigger.getAll().forEach((t) => t.kill());
      };
    },
    { scope: containerRef, dependencies: [loaded] },
  );

  const slam = SLAMS[activeSlam];

  return (
    <>
      {!loaded && <TennisBallLoader onComplete={() => setLoaded(true)} />}

      {/* Fixed background — sits behind the entire page */}
      <div className="fixed inset-0 -z-10">
        {SLAMS.map((s, i) => (
          <div
            key={s.name}
            ref={(el) => {
              bgLayerRefs.current[i] = el;
            }}
            className="absolute inset-0"
            style={{ opacity: i === 0 ? 1 : 0 }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={s.image}
              alt={s.name}
              className="h-full w-full object-cover"
            />
            <div
              className="absolute inset-0"
              style={{ background: s.overlay }}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-black/10 to-black/20" />
          </div>
        ))}
      </div>

      {/* Fixed left-side slam indicator */}
      <div className="fixed left-4 top-1/2 z-50 hidden -translate-y-1/2 flex-col gap-3 lg:flex">
        {SLAMS.map((s, i) => (
          <div key={s.name} className="group relative flex items-center gap-2">
            <div
              className="h-2 w-2 rounded-full transition-all duration-500"
              style={{
                backgroundColor:
                  i === activeSlam ? slam.accent : "rgba(255,255,255,0.3)",
                transform: i === activeSlam ? "scale(1.4)" : "scale(1)",
              }}
            />
            <span
              className="pointer-events-none absolute left-5 whitespace-nowrap rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest opacity-0 transition-opacity group-hover:opacity-100"
              style={{ color: s.accent, backgroundColor: "rgba(0,0,0,0.5)" }}
            >
              {s.name}
            </span>
          </div>
        ))}
      </div>

      <div ref={containerRef} className="relative">
        {/* ── HERO ─────────────────────────────────────────────────── */}
        <section
          ref={heroSectionRef}
          className="relative flex min-h-screen flex-col items-center justify-center px-4 pt-20 pb-24"
        >
          <div className="mx-auto max-w-5xl text-center">
            {/* Venue badge */}
            <div
              className="hero-badge mb-5 inline-flex items-center gap-2.5 rounded-full border px-4 py-1.5"
              style={{
                borderColor: `${slam.accent}50`,
                backgroundColor: `${slam.accent}18`,
              }}
            >
              <span
                className="h-1.5 w-1.5 animate-pulse rounded-full"
                style={{ backgroundColor: slam.accent }}
              />
              <span
                className="text-xs font-bold uppercase tracking-widest"
                style={{ color: slam.accent }}
              >
                {slam.name} · {slam.city} · {slam.surface}
              </span>
            </div>

            <h1 className="hero-title text-5xl font-black tracking-tight text-white drop-shadow-lg sm:text-7xl lg:text-8xl">
              Score Every{" "}
              <span className="relative inline-block">
                <span
                  className="relative z-10 bg-clip-text text-transparent"
                  style={{
                    backgroundImage: `linear-gradient(135deg, ${slam.accent}, #ffffff)`,
                  }}
                >
                  Point
                </span>
                <span
                  className="absolute bottom-1 left-0 right-0 h-3 -skew-x-3 opacity-30"
                  style={{ backgroundColor: slam.accent }}
                />
              </span>
            </h1>

            <p className="hero-subtitle mx-auto mt-6 max-w-2xl text-lg text-white/75 drop-shadow sm:text-xl">
              The modern way to track tennis matches. Real-time scoring with
              proper tennis rules, match history, and player stats — all in one
              place.
            </p>

            <div className="hero-cta mt-10 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
              <Link href="/auth/register">
                <Button
                  size="lg"
                  className="h-12 gap-2 rounded-full px-8 text-base font-semibold shadow-xl transition-all hover:scale-105"
                  style={{ backgroundColor: slam.accent, color: "#050f0a" }}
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

            <div className="hero-cta mt-5 flex items-center justify-center gap-1 text-sm text-white/50">
              {[...Array(5)].map((_, i) => (
                <FontAwesomeIcon
                  key={i}
                  icon={faStar}
                  className="h-3.5 w-3.5 text-yellow-400/70"
                />
              ))}
              <span className="ml-2">Trusted by tennis players everywhere</span>
            </div>
          </div>

          {/* Score card */}
          <div className="hero-scorecard mx-auto mt-12 w-full max-w-2xl opacity-0">
            <div
              className="overflow-hidden rounded-2xl border-[2px] shadow-2xl"
              style={{
                borderColor: `${slam.accent}60`,
                backgroundColor: `${slam.accent}12`,
                backdropFilter: "blur(20px)",
              }}
            >
              <div
                className="flex items-center justify-between border-b px-5 py-3"
                style={{ borderColor: `${slam.accent}30` }}
              >
                <div className="flex items-center gap-2.5">
                  <span className="flex h-7 w-7 items-center justify-center rounded-md border-2 border-white/20 bg-white/10 text-sm">
                    🎾
                  </span>
                  <span className="text-xs font-black uppercase tracking-widest text-white">
                    Live Match
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span
                    className="h-2 w-2 animate-pulse rounded-full"
                    style={{ backgroundColor: slam.accent }}
                  />
                  <span className="text-[10px] font-black uppercase tracking-wider text-white/60">
                    Recording
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-3">
                <div
                  className="px-5 py-6 text-center"
                  style={{ backgroundColor: "rgba(255,255,255,0.06)" }}
                >
                  <p className="mb-3 text-sm font-black uppercase tracking-tight text-white">
                    R. Federer{" "}
                    <span
                      className="ml-1 inline-block h-2 w-2 rounded-full"
                      style={{ backgroundColor: slam.accent }}
                    />
                  </p>
                  <div className="flex items-center justify-center gap-5">
                    <div>
                      <div className="text-[9px] font-black uppercase tracking-widest text-white/40">
                        Sets
                      </div>
                      <div className="text-4xl font-black text-white">1</div>
                    </div>
                    <div className="h-8 w-px bg-white/10" />
                    <div>
                      <div className="text-[9px] font-black uppercase tracking-widest text-white/40">
                        Games
                      </div>
                      <div className="text-4xl font-black text-white">4</div>
                    </div>
                  </div>
                </div>

                <div
                  className="flex flex-col items-center justify-center px-4 py-6"
                  style={{ backgroundColor: `${slam.accent}20` }}
                >
                  <div className="text-[9px] font-black uppercase tracking-widest text-white/60">
                    Points
                  </div>
                  <div className="mt-1 text-5xl font-black text-white">40</div>
                  <div className="mt-2 flex gap-1">
                    {[0, 1, 2].map((i) => (
                      <span
                        key={i}
                        className="h-2 w-2 rounded-full border-2 border-white/30"
                        style={{ backgroundColor: slam.accent }}
                      />
                    ))}
                    <span className="mx-1 text-[8px] font-black text-white/30">
                      vs
                    </span>
                    {[0, 1].map((i) => (
                      <span
                        key={i}
                        className="h-2 w-2 rounded-full border-2 border-white/30 bg-white/20"
                      />
                    ))}
                  </div>
                </div>

                <div
                  className="px-5 py-6 text-center"
                  style={{ backgroundColor: "rgba(255,255,255,0.06)" }}
                >
                  <p className="mb-3 text-sm font-black uppercase tracking-tight text-white">
                    N. Djokovic
                  </p>
                  <div className="flex items-center justify-center gap-5">
                    <div>
                      <div className="text-[9px] font-black uppercase tracking-widest text-white/40">
                        Sets
                      </div>
                      <div className="text-4xl font-black text-white">1</div>
                    </div>
                    <div className="h-8 w-px bg-white/10" />
                    <div>
                      <div className="text-[9px] font-black uppercase tracking-widest text-white/40">
                        Games
                      </div>
                      <div className="text-4xl font-black text-white">3</div>
                    </div>
                  </div>
                </div>
              </div>

              <div
                className="border-t px-5 py-2"
                style={{ borderColor: `${slam.accent}30` }}
              >
                <div className="flex items-center gap-4 text-[10px] font-black uppercase tracking-widest text-white/40">
                  <span>Set 1: 6 — 4</span>
                  <span className="text-white/20">|</span>
                  <span>Set 2: In progress</span>
                </div>
              </div>
            </div>
          </div>

          {/* Scroll hint */}
          <div className="scroll-hint absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-1.5 text-white/35">
            <span className="text-[9px] font-semibold uppercase tracking-widest">
              Scroll
            </span>
            <div className="flex h-8 w-5 items-start justify-center rounded-full border border-white/20 pt-1.5">
              <div className="scroll-dot h-1.5 w-1.5 rounded-full bg-white/60" />
            </div>
          </div>
        </section>

        {/* ── FEATURES ─────────────────────────────────────────────── */}
        <section
          ref={featuresSectionRef}
          className="relative px-4 py-24"
          style={{
            backgroundColor: "rgba(60,20,5,0.72)",
            backdropFilter: "blur(2px)",
          }}
        >
          <div className="mx-auto max-w-6xl">
            <div className="text-center">
              <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-orange-300">
                Everything you need
              </p>
              <h2 className="text-3xl font-black tracking-tight text-white sm:text-5xl">
                Built for tennis players
              </h2>
              <p className="mx-auto mt-4 max-w-xl text-white/70">
                From your first point to the final set — track every match with
                proper tennis rules built in.
              </p>
            </div>

            <div className="mt-16 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {features.map((feature) => (
                <div
                  key={feature.title}
                  className="feature-card group relative overflow-hidden rounded-2xl border border-orange-400/20 bg-black/25 p-8 shadow-sm backdrop-blur-sm transition-all duration-300 hover:-translate-y-1 hover:border-orange-400/40 hover:shadow-md opacity-0"
                >
                  <div className="absolute right-0 top-0 h-24 w-24 translate-x-8 -translate-y-8 rounded-full bg-orange-400/10 opacity-60 transition-transform group-hover:scale-125" />
                  <div className="relative">
                    <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-orange-400/20 text-orange-300">
                      {feature.icon}
                    </div>
                    <h3 className="mb-2 text-base font-bold text-white">
                      {feature.title}
                    </h3>
                    <p className="text-sm leading-relaxed text-white/60">
                      {feature.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── HOW IT WORKS ─────────────────────────────────────────── */}
        <section
          ref={stepsSectionRef}
          className="relative px-4 py-24"
          style={{
            backgroundColor: "rgba(5,40,15,0.70)",
            backdropFilter: "blur(2px)",
          }}
        >
          <div className="mx-auto max-w-4xl">
            <div className="mb-16 text-center">
              <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-green-300">
                Get started in minutes
              </p>
              <h2 className="text-3xl font-black tracking-tight text-white sm:text-4xl">
                Simple to use
              </h2>
            </div>

            <div className="relative grid gap-8 md:grid-cols-3">
              <div className="absolute left-0 right-0 top-6 hidden h-px bg-gradient-to-r from-transparent via-green-400/30 to-transparent md:block" />
              {steps.map((step, i) => (
                <div
                  key={step.title}
                  className="step-item relative text-center opacity-0"
                >
                  <div className="relative z-10 mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-full border-2 border-green-400/50 bg-black/30 text-sm font-black text-green-300">
                    {i + 1}
                  </div>
                  <h3 className="mb-2 text-base font-bold text-white">
                    {step.title}
                  </h3>
                  <p className="text-sm text-white/70">{step.description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── CTA ──────────────────────────────────────────────────── */}
        <section ref={ctaSectionRef} className="relative px-4 py-32">
          <div className="cta-block relative mx-auto max-w-2xl text-center opacity-0">
            <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl border border-white/20 bg-white/10 backdrop-blur-sm">
              <TennisBall className="h-8 w-8 text-white" />
            </div>
            <h2 className="text-3xl font-black tracking-tight text-white drop-shadow sm:text-5xl">
              Ready to play?
            </h2>
            <p className="mt-4 text-white/70">
              Create your free account and start tracking your first match in
              under a minute.
            </p>
            <Link href="/auth/register">
              <Button
                size="lg"
                className="mt-8 h-12 gap-2 rounded-full px-10 text-base font-semibold shadow-xl transition-all hover:scale-105"
                style={{ backgroundColor: slam.accent, color: "#050f0a" }}
              >
                Create Free Account
                <FontAwesomeIcon icon={faArrowRight} className="h-5 w-5" />
              </Button>
            </Link>
          </div>
        </section>

        {/* ── FOOTER ───────────────────────────────────────────────── */}
        <footer
          className="border-t border-white/10 px-4 py-8"
          style={{
            backgroundColor: "rgba(5,15,10,0.92)",
            backdropFilter: "blur(4px)",
          }}
        >
          <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 sm:flex-row">
            <TennisScoreLogo variant="compact" animate={false} />
            <p className="text-xs text-white/30">
              &copy; {new Date().getFullYear()} TennisScore. Built for players,
              by players.
            </p>
            <div className="flex gap-4 text-xs text-white/40">
              <Link
                href="/match/track"
                className="hover:text-tennis-400 transition-colors"
              >
                Track Match
              </Link>
              <Link
                href="/auth/login"
                className="hover:text-tennis-400 transition-colors"
              >
                Sign In
              </Link>
              <Link
                href="/auth/register"
                className="hover:text-tennis-400 transition-colors"
              >
                Sign Up
              </Link>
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
    description:
      "Tap to score points in real-time. The app handles deuce, advantage, tiebreaks, and all tennis rules automatically.",
  },
  {
    icon: <FontAwesomeIcon icon={faUsers} className="h-6 w-6" />,
    title: "Singles & Doubles",
    description:
      "Full support for both singles and doubles matches with 2 or 4 players across all standard formats.",
  },
  {
    icon: <FontAwesomeIcon icon={faChartBar} className="h-6 w-6" />,
    title: "Match History",
    description:
      "Every match is saved with complete point-by-point history. Review your results and track your progress over time.",
  },
  {
    icon: <FontAwesomeIcon icon={faBullseye} className="h-6 w-6" />,
    title: "Double Fault Tracking",
    description:
      "Log double faults during play. See your fault statistics per match and track improvements over your season.",
  },
  {
    icon: <FontAwesomeIcon icon={faMedal} className="h-6 w-6" />,
    title: "Player Profiles",
    description:
      "Build your tennis profile with win/loss records, set win percentages, and head-to-head records against opponents.",
  },
  {
    icon: <FontAwesomeIcon icon={faShield} className="h-6 w-6" />,
    title: "Flexible Formats",
    description:
      "Best of 3 or 5 sets, 4 or 6 games per set. Configure your match exactly how you play on your court.",
  },
];

const steps = [
  {
    title: "Create an account",
    description:
      "Sign up in seconds. No credit card required — it's completely free.",
  },
  {
    title: "Set up your match",
    description:
      "Enter player names, choose singles or doubles, and pick your format.",
  },
  {
    title: "Score live",
    description:
      "Tap a player's button every time they win a point. The app takes care of the rest.",
  },
];
