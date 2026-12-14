"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowRight, Eye, EyeOff, Loader2, LockKeyhole, UserRound } from "lucide-react";
import { authClient } from "@/lib/auth-client";

type CustomerAuthFormProps = { callbackUrl: string };

export function CustomerAuthForm({ callbackUrl }: CustomerAuthFormProps) {
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [email, setEmail] = useState("");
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
      if (mode === "signup") {
        const phoneDigits = phoneNumber.replace(/\D/g, "");
        const normalizedPhone = phoneDigits.length === 10
          ? `+91${phoneDigits}`
          : `+${phoneDigits}`;
        if (!/^\+[1-9]\d{7,14}$/.test(normalizedPhone)) {
          setError("Enter a valid mobile number, including country code.");
          return;
        }

        const result = await authClient.signUp.email({
          name: name.trim(),
          email: email.trim().toLowerCase(),
          password,
          username: username.trim().toLowerCase(),
          phoneNumber: normalizedPhone,
          callbackURL: callbackUrl,
        });

        if (result.error) {
          setError(result.error.message || "Unable to create your account.");
          return;
        }

        window.location.replace(callbackUrl);
        return;
      }

      const response = await fetch("/api/auth/sign-in-identifier", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: username.trim().toLowerCase(),
          password,
          expectedKind: "CUSTOMER",
        }),
      });
      const result = await response.json();

      if (!response.ok) {
        setError(result.error || "Sign-in failed. Check your details and try again.");
        return;
      }

      window.location.replace(callbackUrl);
    } catch (cause) {
      console.error("Customer authentication failed:", cause);
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  function switchMode(next: "signin" | "signup") {
    setMode(next);
    setError(null);
  }

  return (
    <main className="grid min-h-screen bg-[#F6F3EA] lg:grid-cols-2">
      <section className="relative hidden min-h-screen overflow-hidden bg-[#102D38] p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="absolute -right-32 -top-32 h-96 w-96 rounded-full bg-[#168477]/20 blur-3xl" />
        <Link href="/" className="relative z-10 inline-flex items-center gap-3">
          <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#168477] text-xl font-bold">C</span>
          <span className="text-xl font-bold tracking-wide">CHOPERZ FRESH</span>
        </Link>
        <div className="relative z-10 max-w-lg">
          <p className="mb-6 text-sm font-medium uppercase tracking-[0.2em] text-[#8AC8B7]">Freshness you can trust</p>
          <h1 className="text-5xl font-bold leading-tight">
            Fresh from the coast.
            <span className="block text-[#70BBA9]">Delivered to your door.</span>
          </h1>
          <p className="mt-6 max-w-md text-lg leading-8 text-white/70">
            Sign in to explore fresh seafood, track your orders, and enjoy a better way to shop.
          </p>
        </div>
        <p className="relative z-10 text-sm text-white/50">© 2026 Choperz Fresh. All rights reserved.</p>
      </section>

      <section className="flex min-h-screen flex-col items-center justify-center px-5 py-12 sm:px-10">
        <div className="mb-10 w-full max-w-md lg:hidden">
          <Link href="/" className="inline-flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#168477] text-lg font-bold text-white">C</span>
            <span className="text-lg font-bold tracking-wide text-[#102D38]">CHOPERZ FRESH</span>
          </Link>
        </div>

        <div className="w-full max-w-md">
          <div className="mb-8">
            <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-[#DCECE5] text-[#168477]">
              {mode === "signin" ? <LockKeyhole className="h-6 w-6" /> : <UserRound className="h-6 w-6" />}
            </div>
            <h2 className="text-3xl font-bold tracking-tight text-[#102D38]">
              {mode === "signin" ? "Welcome back" : "Create your account"}
            </h2>
            <p className="mt-3 text-sm leading-6 text-[#64746F]">
              {mode === "signin"
                ? "Sign in with your username and password."
                : "Create your Choperz account with your contact details and a password."}
            </p>
          </div>

          <div className="mb-7 grid grid-cols-2 rounded-xl bg-[#E9E9DF] p-1">
            <button type="button" onClick={() => switchMode("signin")} className={`rounded-lg px-4 py-3 text-sm font-semibold transition ${mode === "signin" ? "bg-white text-[#102D38] shadow-sm" : "text-[#64746F]"}`}>Sign in</button>
            <button type="button" onClick={() => switchMode("signup")} className={`rounded-lg px-4 py-3 text-sm font-semibold transition ${mode === "signup" ? "bg-white text-[#102D38] shadow-sm" : "text-[#64746F]"}`}>Create account</button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            {mode === "signup" && (
              <>
                <Field id="name" label="Full name" value={name} onChange={setName} placeholder="Your name" autoComplete="name" />
                <Field id="new-username" label="Choose a username" value={username} onChange={setUsername} placeholder="e.g. shahid_01" autoComplete="username" />
                <Field id="phone" label="Mobile number" value={phoneNumber} onChange={setPhoneNumber} placeholder="+919876543210" autoComplete="tel" type="tel" />
                <Field id="email" label="Email address" value={email} onChange={setEmail} placeholder="you@example.com" autoComplete="email" type="email" />
              </>
            )}
            {mode === "signin" && (
              <Field id="identifier" label="Username" value={username} onChange={setUsername} placeholder="Enter your username" autoComplete="username" />
            )}
            <div>
              <label htmlFor="password" className="mb-2 block text-sm font-semibold text-[#102D38]">Password</label>
              <div className="relative">
                <input id="password" name="password" type={showPassword ? "text" : "password"} autoComplete={mode === "signin" ? "current-password" : "new-password"} minLength={8} maxLength={128} required value={password} onChange={(event) => setPassword(event.target.value)} placeholder="At least 8 characters" className="h-14 w-full rounded-xl border border-[#D7DFD9] bg-white px-4 pr-12 text-base text-[#102D38] outline-none transition placeholder:text-[#A0AAA4] focus:border-[#168477] focus:ring-2 focus:ring-[#168477]/15" />
                <button type="button" onClick={() => setShowPassword((visible) => !visible)} aria-label={showPassword ? "Hide password" : "Show password"} aria-pressed={showPassword} className="absolute inset-y-0 right-0 flex w-12 items-center justify-center rounded-r-xl text-[#64746F] transition hover:text-[#168477] focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#168477]">
                  {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
              </div>
            </div>

            {error && <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-600">{error}</p>}

            <button type="submit" disabled={loading || !password || (mode === "signin" ? !username.trim() : !name.trim() || !username.trim() || !phoneNumber.trim() || !email.trim())} className="flex h-14 w-full items-center justify-center gap-2 rounded-xl bg-[#168477] px-6 font-semibold text-white transition hover:bg-[#126E63] disabled:cursor-not-allowed disabled:bg-[#AABCB6]">
              {loading ? <><Loader2 className="h-5 w-5 animate-spin" />Please wait...</> : <>{mode === "signin" ? "Sign in securely" : "Create account"}<ArrowRight className="h-4 w-4" /></>}
            </button>
          </form>

          <div className="mt-10 border-t border-[#E1E5DE] pt-6 text-center">
            <p className="text-xs leading-6 text-[#87928B]">By continuing, you agree to our Terms of Service and Privacy Policy.</p>
            <Link href="/" className="mt-5 inline-block text-sm font-medium text-[#168477] transition hover:text-[#102D38]">Back to Choperz Fresh</Link>
          </div>
        </div>
      </section>
    </main>
  );
}

function Field({
  id,
  label,
  value,
  onChange,
  placeholder,
  autoComplete,
  type = "text",
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  autoComplete: string;
  type?: string;
}) {
  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-sm font-semibold text-[#102D38]">{label}</label>
      <input id={id} name={id} type={type} required value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} autoComplete={autoComplete} className="h-14 w-full rounded-xl border border-[#D7DFD9] bg-white px-4 text-base text-[#102D38] outline-none transition placeholder:text-[#A0AAA4] focus:border-[#168477] focus:ring-2 focus:ring-[#168477]/15" />
    </div>
  );
}
