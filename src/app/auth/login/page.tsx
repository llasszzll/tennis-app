"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { TennisBall } from "@/components/icons/TennisBall";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faEye, faEyeSlash, faSpinner, faArrowRight } from "@fortawesome/free-solid-svg-icons";
import { toast } from "sonner";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const result = await signIn("credentials", {
        email,
        password,
        redirect: false,
      });

      if (result?.error) {
        setError("Invalid email or password. Please try again.");
        return;
      }

      router.push("/dashboard");
      router.refresh();
    } catch {
      toast.error("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-[calc(100vh-60px)] bg-gray-50 dark:bg-[#050f0a]">
      {/* Left decorative panel */}
      <div className="relative hidden flex-1 items-center justify-center overflow-hidden bg-tennis-600 lg:flex">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_30%_50%,rgba(255,255,255,0.15),transparent_60%)]" />
        <div className="relative z-10 max-w-sm p-12 text-white">
          <TennisBall className="mb-8 h-12 w-12 opacity-90" />
          <h2 className="mb-4 text-3xl font-black leading-tight">
            Track every point.<br />Own every match.
          </h2>
          <p className="text-sm leading-relaxed text-tennis-100">
            Real-time scoring with proper tennis rules built in — deuce, advantage, tiebreaks, and more.
          </p>
          {/* Mock set score */}
          <div className="mt-10 rounded-xl border border-tennis-500 bg-tennis-700/40 p-4 backdrop-blur-sm">
            <p className="mb-2 text-[10px] font-black uppercase tracking-widest text-tennis-200">Last match</p>
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-white">You</span>
              <span className="font-score text-2xl font-black text-[#00ffa0]">6–4, 7–5</span>
              <span className="text-sm font-bold text-tennis-200">Opp.</span>
            </div>
            <p className="mt-1.5 text-[10px] text-tennis-300">Won · Best of 3</p>
          </div>
        </div>
        {/* Background pattern */}
        <div className="absolute inset-0 opacity-5"
          style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='1'%3E%3Ccircle cx='30' cy='30' r='2'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E\")" }}
        />
      </div>

      {/* Right form panel */}
      <div className="flex flex-1 flex-col items-center justify-center px-6 py-12">
        <div className="w-full max-w-sm">
          {/* Logo mobile */}
          <div className="mb-8 flex items-center gap-2 lg:hidden">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-tennis-600 text-white">
              <TennisBall className="h-5 w-5" />
            </div>
            <span className="text-lg font-black text-gray-900 dark:text-white">
              Tennis<span className="text-tennis-600">Score</span>
            </span>
          </div>

          <h1 className="text-2xl font-black text-gray-900 dark:text-white">Welcome back</h1>
          <p className="mt-1.5 text-sm text-gray-500 dark:text-gray-400">
            Sign in to your account to continue
          </p>

          <form onSubmit={handleSubmit} className="mt-8 space-y-5">
            <div className="space-y-1.5">
              <Label htmlFor="email" className="text-sm font-medium text-gray-700 dark:text-gray-300">
                Email address
              </Label>
              <Input
                id="email"
                type="email"
                placeholder="name@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="email"
                className="h-11 border-gray-200 bg-white focus-visible:ring-tennis-500 dark:border-gray-700 dark:bg-gray-900"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="password" className="text-sm font-medium text-gray-700 dark:text-gray-300">
                Password
              </Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  autoComplete="current-password"
                  className="h-11 border-gray-200 bg-white pr-10 focus-visible:ring-tennis-500 dark:border-gray-700 dark:bg-gray-900"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 transition-colors hover:text-gray-600 dark:hover:text-gray-300"
                >
                  {showPassword ? <FontAwesomeIcon icon={faEyeSlash} className="h-4 w-4" /> : <FontAwesomeIcon icon={faEye} className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {error && (
              <div className="rounded-lg border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-600 dark:border-red-900/30 dark:bg-red-900/20 dark:text-red-400">
                {error}
              </div>
            )}

            <Button
              type="submit"
              className="h-11 w-full gap-2 rounded-lg bg-tennis-600 font-semibold hover:bg-tennis-700"
              disabled={loading}
            >
              {loading ? (
                <FontAwesomeIcon icon={faSpinner} className="h-4 w-4 animate-spin" />
              ) : (
                <>
                  Sign In
                  <FontAwesomeIcon icon={faArrowRight} className="h-4 w-4" />
                </>
              )}
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-gray-500 dark:text-gray-400">
            Don&apos;t have an account?{" "}
            <Link
              href="/auth/register"
              className="font-semibold text-tennis-600 hover:text-tennis-700 dark:text-tennis-400"
            >
              Create one free
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
