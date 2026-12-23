"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowRight, Eye, EyeOff, Loader2, ShieldCheck } from "lucide-react";

export default function AdminLoginPage() {
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;
    setLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/auth/sign-in-identifier", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: identifier.trim().toLowerCase(), password, expectedKind: "STAFF" }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(result.error || "Unable to sign in. Check your credentials.");
        return;
      }
      window.location.replace("/admin");
    } catch (cause) {
      console.error("Admin sign-in failed:", cause);
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#0B2029] px-5 py-12 text-white">
      <div className="w-full max-w-md">
        <Link href="/" className="mb-10 inline-flex items-center gap-3">
          <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#168477] text-xl font-bold">C</span>
          <span className="text-lg font-bold tracking-[0.12em]">CHOPERZ <span className="text-[#70BBA9]">FRESH</span></span>
        </Link>
        <section className="rounded-3xl border border-white/10 bg-[#122F3A] p-8 shadow-2xl sm:p-10">
          <div className="mb-8 flex h-12 w-12 items-center justify-center rounded-xl bg-[#1A665F] text-[#A8E0D1]">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#80C8B8]">Restricted access</p>
          <h1 className="mt-3 text-3xl font-bold tracking-tight">Admin workspace</h1>
          <p className="mt-3 text-sm leading-6 text-white/60">Sign in with your staff username and password.</p>

          <form onSubmit={handleSubmit} className="mt-8 space-y-5">
            <div>
              <label htmlFor="admin-identifier" className="mb-2 block text-sm font-semibold text-white/85">Username</label>
              <input id="admin-identifier" autoComplete="username" required value={identifier} onChange={(event) => setIdentifier(event.target.value)} placeholder="Enter your staff username" className="h-14 w-full rounded-xl border border-white/15 bg-[#0B2029] px-4 text-white outline-none placeholder:text-white/30 focus:border-[#70BBA9] focus:ring-2 focus:ring-[#70BBA9]/15" />
            </div>
            <div>
              <label htmlFor="admin-password" className="mb-2 block text-sm font-semibold text-white/85">Password</label>
              <div className="relative">
                <input id="admin-password" type={showPassword ? "text" : "password"} autoComplete="current-password" minLength={8} required value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Your password" className="h-14 w-full rounded-xl border border-white/15 bg-[#0B2029] px-4 pr-12 text-white outline-none placeholder:text-white/30 focus:border-[#70BBA9] focus:ring-2 focus:ring-[#70BBA9]/15" />
                <button type="button" onClick={() => setShowPassword((visible) => !visible)} aria-label={showPassword ? "Hide password" : "Show password"} aria-pressed={showPassword} className="absolute inset-y-0 right-0 flex w-12 items-center justify-center rounded-r-xl text-white/60 transition hover:text-[#A8E0D1] focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#70BBA9]">
                  {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
              </div>
            </div>
            {error && <p role="alert" className="rounded-xl border border-red-400/20 bg-red-500/10 px-4 py-3 text-sm text-red-200">{error}</p>}
            <button type="submit" disabled={loading || !identifier.trim() || !password} className="flex h-14 w-full items-center justify-center gap-2 rounded-xl bg-[#168477] px-6 font-semibold text-white transition hover:bg-[#1B9A88] disabled:cursor-not-allowed disabled:opacity-50">
              {loading ? <><Loader2 className="h-5 w-5 animate-spin" />Verifying access...</> : <>Sign in to workspace<ArrowRight className="h-4 w-4" /></>}
            </button>
          </form>
          <p className="mt-8 border-t border-white/10 pt-6 text-center text-xs leading-6 text-white/45">Staff accounts are provisioned by the Super Admin. Customer registration is not available here.</p>
        </section>
        <Link href="/" className="mt-6 block text-center text-sm text-white/50 transition hover:text-white">Return to storefront</Link>
      </div>
    </main>
  );
}
