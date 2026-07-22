"use client";

import Link from "next/link";
import { useSession, signOut } from "next-auth/react";
import { usePathname } from "next/navigation";
import { Button } from "@/components/ui/button";
import { TennisScoreLogo } from "@/components/TennisScoreLogo";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faGauge,
  faRightFromBracket,
  faRightToBracket,
  faUserPlus,
  faCirclePlus,
  faChevronDown,
  faGear,
  faShield,
} from "@fortawesome/free-solid-svg-icons";
import { useState, useRef, useEffect } from "react";

interface MyClub { _id: string; name: string; subscriptionStatus: string; }

function UserMenu({ name }: { name: string }) {
  const [open, setOpen] = useState(false);
  const [myClub, setMyClub] = useState<MyClub | null>(null);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch("/api/me/clubs")
      .then((r) => r.json())
      .then((d) => setMyClub(d.clubs?.[0] ?? null))
      .catch(() => {});
  }, []);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  const initials = name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-2 rounded-full border border-gray-200 bg-white py-1 pl-1 pr-3 text-sm font-medium text-gray-700 shadow-sm transition-all hover:border-tennis-300 hover:shadow dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200 dark:hover:border-tennis-600"
      >
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-tennis-600 text-xs font-bold text-white">
          {initials}
        </span>
        <span className="hidden max-w-[120px] truncate sm:block">{name}</span>
        <FontAwesomeIcon icon={faChevronDown} className={`h-3.5 w-3.5 text-gray-400 transition-transform duration-200 ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div className="absolute right-0 z-50 mt-2 w-48 overflow-hidden rounded-xl border border-gray-100 bg-white shadow-lg dark:border-gray-800 dark:bg-gray-900">
          <div className="border-b border-gray-50 px-4 py-3 dark:border-gray-800">
            <p className="text-xs text-gray-400">Signed in as</p>
            <p className="mt-0.5 truncate text-sm font-semibold text-gray-800 dark:text-gray-200">{name}</p>
          </div>
          <div className="py-1">
            {myClub ? (
              <Link
                href={`/club/${myClub._id}/dashboard`}
                onClick={() => setOpen(false)}
                className="flex items-center gap-2 px-4 py-2 text-sm text-gray-600 transition-colors hover:bg-gray-50 hover:text-tennis-600 dark:text-gray-300 dark:hover:bg-gray-800"
              >
                <FontAwesomeIcon icon={faShield} className="h-4 w-4 text-tennis-500" />
                <span className="truncate max-w-[120px]">{myClub.name}</span>
              </Link>
            ) : (
              <Link
                href="/club/new"
                onClick={() => setOpen(false)}
                className="flex items-center gap-2 px-4 py-2 text-sm text-gray-600 transition-colors hover:bg-gray-50 hover:text-tennis-600 dark:text-gray-300 dark:hover:bg-gray-800"
              >
                <FontAwesomeIcon icon={faShield} className="h-4 w-4" />
                Create Club
              </Link>
            )}
            <Link
              href="/dashboard"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2 px-4 py-2 text-sm text-gray-600 transition-colors hover:bg-gray-50 hover:text-tennis-600 dark:text-gray-300 dark:hover:bg-gray-800"
            >
              <FontAwesomeIcon icon={faGauge} className="h-4 w-4" />
              Dashboard
            </Link>
            <Link
              href="/settings"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2 px-4 py-2 text-sm text-gray-600 transition-colors hover:bg-gray-50 hover:text-tennis-600 dark:text-gray-300 dark:hover:bg-gray-800"
            >
              <FontAwesomeIcon icon={faGear} className="h-4 w-4" />
              Settings
            </Link>
            <button
              onClick={() => { setOpen(false); signOut({ callbackUrl: "/" }); }}
              className="flex w-full items-center gap-2 px-4 py-2 text-sm text-gray-600 transition-colors hover:bg-gray-50 hover:text-red-500 dark:text-gray-300 dark:hover:bg-gray-800"
            >
              <FontAwesomeIcon icon={faRightFromBracket} className="h-4 w-4" />
              Sign Out
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export function Navbar() {
  const { data: session, status } = useSession();
  const pathname = usePathname();
  const isLoading = status === "loading";

  const isActive = (href: string) => pathname === href;

  return (
    <nav className="sticky top-0 z-50 border-b border-gray-100 bg-white/90 backdrop-blur-md dark:border-gray-800 dark:bg-[#050f0a]/90">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        {/* Logo */}
        <Link
          href="/"
          className="flex items-center gap-2.5 text-lg font-black tracking-tight text-gray-900 transition-opacity hover:opacity-80 dark:text-white"
        >
          <TennisScoreLogo variant="compact" />
        </Link>

        {/* Right side */}
        <div className="flex items-center gap-2">
          {isLoading ? (
            <div className="h-8 w-24 animate-pulse rounded-full bg-gray-100 dark:bg-gray-800" />
          ) : session?.user ? (
            <>
              <Link href="/match/new">
                <Button
                  size="sm"
                  className={`hidden gap-1.5 rounded-full bg-tennis-600 text-xs font-semibold hover:bg-tennis-700 sm:flex ${
                    isActive("/match/new") ? "ring-2 ring-tennis-400 ring-offset-1" : ""
                  }`}
                >
                  <FontAwesomeIcon icon={faCirclePlus} className="h-3.5 w-3.5" />
                  New Match
                </Button>
              </Link>
              <Link href="/dashboard" className="sm:hidden">
                <Button
                  variant="ghost"
                  size="sm"
                  className={`gap-1.5 rounded-full text-xs ${isActive("/dashboard") ? "bg-tennis-50 text-tennis-700 dark:bg-tennis-950 dark:text-tennis-400" : ""}`}
                >
                  <FontAwesomeIcon icon={faGauge} className="h-4 w-4" />
                </Button>
              </Link>
              <UserMenu name={session.user.name ?? session.user.email ?? "User"} />
            </>
          ) : (
            <>
              <Link href="/auth/login">
                <Button
                  variant="ghost"
                  size="sm"
                  className={`gap-1.5 rounded-full text-sm ${isActive("/auth/login") ? "bg-gray-100 dark:bg-gray-800" : ""}`}
                >
                  <FontAwesomeIcon icon={faRightToBracket} className="h-4 w-4" />
                  <span className="hidden sm:inline">Sign In</span>
                </Button>
              </Link>
              <Link href="/auth/register">
                <Button
                  size="sm"
                  className="gap-1.5 rounded-full bg-tennis-600 text-sm font-semibold hover:bg-tennis-700"
                >
                  <FontAwesomeIcon icon={faUserPlus} className="h-4 w-4" />
                  <span className="hidden sm:inline">Sign Up</span>
                </Button>
              </Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}
