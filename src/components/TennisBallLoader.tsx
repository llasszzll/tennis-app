"use client";

import { useRef, useEffect, forwardRef } from "react";
import { gsap } from "gsap";

const TennisBallSVG = forwardRef<SVGSVGElement, React.SVGProps<SVGSVGElement>>(
  function TennisBallSVG(props, ref) {
    return (
      <svg
        ref={ref}
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        {...props}
      >
        <circle cx="12" cy="12" r="10" />
        <path d="M12 2a14.5 14.5 0 0 1 0 20 14.5 14.5 0 0 1 0-20z" />
        <path d="M2 12h20" />
        <path d="M5.5 5.5A10.5 10.5 0 0 0 8 12a10.5 10.5 0 0 0-2.5 6.5" />
        <path d="M18.5 5.5A10.5 10.5 0 0 1 16 12a10.5 10.5 0 0 1 2.5 6.5" />
      </svg>
    );
  }
);

export function TennisBallLoader({ onComplete }: { onComplete: () => void }) {
  const ballRef = useRef<SVGSVGElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const tl = gsap.timeline({
      onComplete: () => {
        gsap.to(overlayRef.current, {
          opacity: 0,
          duration: 0.4,
          ease: "power2.in",
          onComplete,
        });
      },
    });

    tl.fromTo(
      ballRef.current,
      { scale: 0, opacity: 0 },
      { scale: 1, opacity: 1, duration: 0.3, ease: "back.out(2)" }
    );
    tl.to(ballRef.current, {
      rotation: 720,
      duration: 1,
      ease: "power2.inOut",
    });
    tl.to({}, { duration: 0.15 });

    return () => { tl.kill(); };
  }, [onComplete]);

  return (
    <div
      ref={overlayRef}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#050f0a]"
    >
      <TennisBallSVG ref={ballRef} className="h-16 w-16 text-tennis-400" />
    </div>
  );
}
