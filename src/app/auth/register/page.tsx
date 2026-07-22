"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { TennisBall } from "@/components/icons/TennisBall";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faSpinner, faArrowRight, faCircleCheck } from "@fortawesome/free-solid-svg-icons";
import { toast } from "sonner";

const perks = [
  "Real-time point-by-point scoring",
  "Proper deuce, advantage & tiebreak rules",
  "Match history & player stats",
  "Share scores with opponents by email",
];

function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const inviteToken = searchParams.get("token") || undefined;

  const [form, setForm] = useState({
    name: "",
    surname: "",
    username: "",
    email: "",
    password: "",
    confirmPassword: "",
  });
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    setForm((prev) => ({ ...prev, [e.target.id]: e.target.value }));
    setErrors((prev) => ({ ...prev, [e.target.id]: "" }));
  }

  function validate() {
    const errs: Record<string, string> = {};
    if (!form.name.trim()) errs.name = "First name is required";
    if (!form.surname.trim()) errs.surname = "Last name is required";
    if (form.username && !/^[a-z0-9_]{3,20}$/.test(form.username.toLowerCase())) {
      errs.username = "3–20 chars, letters/numbers/underscore only";
    }
    if (!form.email.includes("@")) errs.email = "Enter a valid email";
    if (form.password.length < 6) errs.password = "Min. 6 characters";
    if (form.password !== form.confirmPassword) errs.confirmPassword = "Passwords don't match";
    return errs;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name,
          surname: form.surname,
          username: form.username.trim() || undefined,
          email: form.email,
          password: form.password,
          inviteToken,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Registration failed");
        return;
      }

      toast.success("Account created! Please sign in.");
      router.push("/auth/login");
    } catch {
      toast.error("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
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

      <h1 className="text-2xl font-black text-gray-900 dark:text-white">
        {inviteToken ? "Complete your profile" : "Create your account"}
      </h1>
      <p className="mt-1.5 text-sm text-gray-500 dark:text-gray-400">
        {inviteToken ? "You were invited — finish signing up to see your match." : "Free forever. No credit card needed."}
      </p>

      <form onSubmit={handleSubmit} className="mt-8 space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="name" className="text-sm font-medium text-gray-700 dark:text-gray-300">First name</Label>
            <Input
              id="name"
              placeholder="John"
              value={form.name}
              onChange={handleChange}
              required
              autoComplete="given-name"
              className="h-11 border-gray-200 bg-white focus-visible:ring-tennis-500 dark:border-gray-700 dark:bg-gray-900"
            />
            {errors.name && <p className="text-xs text-red-500">{errors.name}</p>}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="surname" className="text-sm font-medium text-gray-700 dark:text-gray-300">Last name</Label>
            <Input
              id="surname"
              placeholder="Doe"
              value={form.surname}
              onChange={handleChange}
              required
              autoComplete="family-name"
              className="h-11 border-gray-200 bg-white focus-visible:ring-tennis-500 dark:border-gray-700 dark:bg-gray-900"
            />
            {errors.surname && <p className="text-xs text-red-500">{errors.surname}</p>}
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="username" className="text-sm font-medium text-gray-700 dark:text-gray-300">
            Username <span className="font-normal text-gray-400">(optional)</span>
          </Label>
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-gray-400">@</span>
            <input
              id="username"
              className="h-11 w-full rounded-lg border border-gray-200 bg-white pl-7 pr-4 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tennis-500 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
              placeholder="yourhandle"
              value={form.username}
              onChange={handleChange}
              autoComplete="username"
              autoCapitalize="none"
            />
          </div>
          {errors.username && <p className="text-xs text-red-500">{errors.username}</p>}
          <p className="text-[11px] text-gray-400">Used to find you when adding players to teams.</p>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="email" className="text-sm font-medium text-gray-700 dark:text-gray-300">Email address</Label>
          <Input
            id="email"
            type="email"
            placeholder="name@example.com"
            value={form.email}
            onChange={handleChange}
            required
            autoComplete="email"
            className="h-11 border-gray-200 bg-white focus-visible:ring-tennis-500 dark:border-gray-700 dark:bg-gray-900"
          />
          {errors.email && <p className="text-xs text-red-500">{errors.email}</p>}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="password" className="text-sm font-medium text-gray-700 dark:text-gray-300">Password</Label>
          <Input
            id="password"
            type="password"
            placeholder="Min. 6 characters"
            value={form.password}
            onChange={handleChange}
            required
            autoComplete="new-password"
            className="h-11 border-gray-200 bg-white focus-visible:ring-tennis-500 dark:border-gray-700 dark:bg-gray-900"
          />
          {errors.password && <p className="text-xs text-red-500">{errors.password}</p>}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="confirmPassword" className="text-sm font-medium text-gray-700 dark:text-gray-300">Confirm password</Label>
          <Input
            id="confirmPassword"
            type="password"
            placeholder="Repeat your password"
            value={form.confirmPassword}
            onChange={handleChange}
            required
            autoComplete="new-password"
            className="h-11 border-gray-200 bg-white focus-visible:ring-tennis-500 dark:border-gray-700 dark:bg-gray-900"
          />
          {errors.confirmPassword && <p className="text-xs text-red-500">{errors.confirmPassword}</p>}
        </div>

        <Button
          type="submit"
          className="h-11 w-full gap-2 rounded-lg bg-tennis-600 font-semibold hover:bg-tennis-700"
          disabled={loading}
        >
          {loading ? (
            <FontAwesomeIcon icon={faSpinner} className="h-4 w-4 animate-spin" />
          ) : (
            <>
              Create Account
              <FontAwesomeIcon icon={faArrowRight} className="h-4 w-4" />
            </>
          )}
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-gray-500 dark:text-gray-400">
        Already have an account?{" "}
        <Link href="/auth/login" className="font-semibold text-tennis-600 hover:text-tennis-700 dark:text-tennis-400">
          Sign in
        </Link>
      </p>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <div className="flex min-h-[calc(100vh-60px)] bg-gray-50 dark:bg-[#050f0a]">
      {/* Right form */}
      <div className="flex flex-1 flex-col items-center justify-center px-6 py-12">
        <Suspense fallback={<FontAwesomeIcon icon={faSpinner} className="h-8 w-8 animate-spin text-tennis-500" />}>
          <RegisterForm />
        </Suspense>
      </div>

      {/* Left decorative panel */}
      <div className="relative hidden flex-1 items-center justify-center overflow-hidden bg-gray-900 lg:flex">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_60%_40%,rgba(34,197,94,0.2),transparent_60%)]" />
        <div className="relative z-10 max-w-sm p-12">
          <div className="mb-8 flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-tennis-600 text-white">
              <TennisBall className="h-6 w-6" />
            </div>
            <span className="text-xl font-black text-white">
              Tennis<span className="text-tennis-400">Score</span>
            </span>
          </div>
          <h2 className="mb-6 text-2xl font-black leading-snug text-white">
            Everything you need to track your game
          </h2>
          <ul className="space-y-3">
            {perks.map((perk) => (
              <li key={perk} className="flex items-start gap-3 text-sm text-gray-300">
                <FontAwesomeIcon icon={faCircleCheck} className="mt-0.5 h-4 w-4 shrink-0 text-tennis-400" />
                {perk}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
