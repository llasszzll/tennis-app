"use client";

import { useRef, useEffect } from "react";
import { gsap } from "gsap";

interface TennisScoreLogoProps {
  variant?: "full" | "compact";
  className?: string;
  animate?: boolean;
}

export function TennisScoreLogo({
  variant = "compact",
  className = "",
  animate = true,
}: TennisScoreLogoProps) {
  const ballRef = useRef<SVGGElement>(null);

  useEffect(() => {
    if (!animate || !ballRef.current) return;

    const ctx = gsap.context(() => {
      gsap.to(ballRef.current, {
        rotationY: 360,
        duration: 3,
        repeat: -1,
        ease: "none",
        transformOrigin: "center center",
        transformPerspective: 500,
      });
      gsap.to(ballRef.current, {
        rotationX: 22,
        duration: 1.8,
        repeat: -1,
        yoyo: true,
        ease: "sine.inOut",
      });
      gsap.to(ballRef.current, {
        rotationZ: 10,
        duration: 2.6,
        repeat: -1,
        yoyo: true,
        ease: "sine.inOut",
      });
    });

    return () => ctx.revert();
  }, [animate]);

  if (variant === "compact") {
    return (
      <div className={`flex items-center gap-2 ${className}`}>
        <svg
          viewBox="0 0 48 48"
          width="32"
          height="32"
          xmlns="http://www.w3.org/2000/svg"
          style={{ overflow: "visible" }}
        >
          <defs>
            <radialGradient id="ballGradCompact" cx="38%" cy="32%" r="60%">
              <stop offset="0%" stopColor="#d9f99d" />
              <stop offset="55%" stopColor="#a3e635" />
              <stop offset="100%" stopColor="#65a30d" />
            </radialGradient>
          </defs>
          <g ref={ballRef}>
            <circle cx="24" cy="24" r="20" fill="url(#ballGradCompact)" />
            <path
              d="M24 4 C10 4 4 14 4 24 C4 34 10 44 24 44"
              fill="none"
              stroke="white"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
            <path
              d="M24 4 C38 4 44 14 44 24 C44 34 38 44 24 44"
              fill="none"
              stroke="white"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
            <path
              d="M4 24 Q24 20 44 24"
              fill="none"
              stroke="white"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
          </g>
        </svg>
        <span className="text-lg font-black tracking-tight text-gray-900 dark:text-white">
          Tennis<span className="text-tennis-400">Score</span>
        </span>
      </div>
    );
  }

  // Full variant — mirrors reference image
  return (
    <div className={className}>
      <svg
        viewBox="0 0 300 220"
        xmlns="http://www.w3.org/2000/svg"
        style={{ overflow: "visible" }}
      >
        <defs>
          <radialGradient id="ballGradFull" cx="35%" cy="30%" r="65%">
            <stop offset="0%" stopColor="#ecfccb" />
            <stop offset="40%" stopColor="#bef264" />
            <stop offset="100%" stopColor="#65a30d" />
          </radialGradient>
          <radialGradient id="ballSheen" cx="35%" cy="30%" r="50%">
            <stop offset="0%" stopColor="rgba(255,255,255,0.35)" />
            <stop offset="100%" stopColor="rgba(255,255,255,0)" />
          </radialGradient>
        </defs>

        {/* Comet swoosh trails (behind ball) */}
        <path
          d="M20 95 Q55 65 115 82"
          fill="none"
          stroke="#e879f9"
          strokeWidth="18"
          strokeLinecap="round"
          opacity="0.85"
        />
        <path
          d="M10 115 Q55 88 115 95"
          fill="none"
          stroke="#c026d3"
          strokeWidth="10"
          strokeLinecap="round"
          opacity="0.6"
        />
        <path
          d="M25 130 Q65 110 115 108"
          fill="none"
          stroke="#a855f7"
          strokeWidth="7"
          strokeLinecap="round"
          opacity="0.5"
        />

        {/* Stars */}
        {/* Star 1 — top left */}
        <polygon
          points="55,28 58,38 68,38 60,44 63,54 55,48 47,54 50,44 42,38 52,38"
          fill="#bef264"
        />
        {/* Star 2 — mid left */}
        <polygon
          points="30,75 32.5,82 40,82 34,86.5 36.5,93.5 30,89 23.5,93.5 26,86.5 20,82 27.5,82"
          fill="#bef264"
        />
        {/* Star 3 — upper mid */}
        <polygon
          points="80,18 82,24.5 88.5,24.5 83.5,28 85.5,34.5 80,31 74.5,34.5 76.5,28 71.5,24.5 78,24.5"
          fill="#a3e635"
        />

        {/* Tennis ball group — GSAP target */}
        <g ref={ballRef} style={{ transformBox: "fill-box", transformOrigin: "center" }}>
          {/* Ball shadow */}
          <ellipse cx="133" cy="148" rx="22" ry="6" fill="rgba(0,0,0,0.18)" />
          {/* Ball body */}
          <circle cx="133" cy="100" r="46" fill="url(#ballGradFull)" />
          {/* Ball sheen highlight */}
          <circle cx="133" cy="100" r="46" fill="url(#ballSheen)" />
          {/* Seam — vertical S-curve */}
          <path
            d="M133 54 C110 60 118 90 133 100 C148 110 156 130 133 146"
            fill="none"
            stroke="white"
            strokeWidth="3"
            strokeLinecap="round"
          />
          {/* Seam — opposite S-curve */}
          <path
            d="M133 54 C156 60 148 90 133 100 C118 110 110 130 133 146"
            fill="none"
            stroke="white"
            strokeWidth="3"
            strokeLinecap="round"
          />
          {/* Horizontal equator seam */}
          <path
            d="M87 100 Q110 93 133 100 Q156 107 179 100"
            fill="none"
            stroke="white"
            strokeWidth="3"
            strokeLinecap="round"
          />
        </g>

        {/* "TENNIS SCORE" wordmark */}
        <text
          x="150"
          y="175"
          textAnchor="middle"
          fontFamily="'Arial Black', 'Impact', sans-serif"
          fontWeight="900"
          fontSize="30"
          letterSpacing="2"
          fill="#3f5900"
        >
          TENNIS SCORE
        </text>

        {/* "SINCE 2026" subtitle */}
        <text
          x="150"
          y="198"
          textAnchor="middle"
          fontFamily="'Arial', sans-serif"
          fontWeight="700"
          fontSize="13"
          letterSpacing="3"
          fill="#6b7c3a"
        >
          SINCE 2026
        </text>
      </svg>
    </div>
  );
}
