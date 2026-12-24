"use client";

import { useRef, useState, type FormEvent } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";

interface LoginFormProps {
  showDevHints: boolean;
}

const inputClass =
  "h-11 w-full rounded-xl border border-[var(--admin-border,#e7dff3)] bg-[var(--admin-cream,#fffdf7)] px-3.5 text-sm text-[var(--admin-ink,#302640)] outline-none transition placeholder:text-[var(--admin-muted,#766d86)] focus:border-[var(--admin-purple,#6d3bb5)] focus:ring-4 focus:ring-[var(--admin-purple,#6d3bb5)]/10";
const secondaryButtonClass =
  "rounded-xl border border-[var(--admin-border,#e7dff3)] px-3.5 text-xs font-semibold text-[var(--admin-ink,#302640)] transition hover:border-[var(--admin-purple,#6d3bb5)] hover:bg-[var(--admin-lilac,#f4effa)]";

export function getSafeLoginRedirect(nextParam: string | null, origin = "http://localhost") {
  if (!nextParam || !nextParam.startsWith("/") || nextParam.startsWith("//")) return "/crm";
  if (nextParam.includes("\\") || nextParam.includes("%") || /[\u0000-\u001f]/.test(nextParam)) {
    return "/crm";
  }

  const rawPath = nextParam.split(/[?#]/, 1)[0];
  if (rawPath.split("/").some((segment) => segment === "." || segment === "..")) return "/crm";

  try {
    const destination = new URL(nextParam, origin);
    if (destination.origin !== origin) return "/crm";

    const isAllowedRoot = destination.pathname === "/crm" || destination.pathname === "/cms";
    const isAllowedNestedPath =
      destination.pathname.startsWith("/crm/") || destination.pathname.startsWith("/cms/");
    if (!isAllowedRoot && !isAllowedNestedPath) return "/crm";

    return `${destination.pathname}${destination.search}`;
  } catch {
    return "/crm";
  }
}

export function LoginForm({ showDevHints }: LoginFormProps) {
  const searchParams = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const busyRef = useRef(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (busyRef.current) return;
    setError(null);

    if (!email.trim() || !email.includes("@")) {
      setError("Enter a valid email address.");
      return;
    }
    if (!password) {
      setError("Enter your password.");
      return;
    }

    busyRef.current = true;
    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Sign in failed.");
        return;
      }

      const safeNext = getSafeLoginRedirect(searchParams.get("next"), window.location.origin);
      window.location.assign(safeNext);
    } catch {
      setError("Network error while signing in.");
    } finally {
      busyRef.current = false;
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate autoComplete="off" className="space-y-5">
      {error && (
        <div role="alert" data-testid="login-error" className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm font-medium text-red-800">
          Error: {error}
        </div>
      )}

      <div>
        <label htmlFor="login-email" className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--admin-muted,#766d86)]">
          Email Address *
        </label>
        <input
          id="login-email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="admin@travelsonnet.com"
          className={inputClass}
        />
      </div>

      <div>
        <label htmlFor="login-password" className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--admin-muted,#766d86)]">
          Password *
        </label>
        <div className="flex gap-2">
          <input
            id="login-password"
            type={showPassword ? "text" : "password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter password"
            className={inputClass}
          />
          <button type="button" onClick={() => setShowPassword((prev) => !prev)} className={secondaryButtonClass}>
            {showPassword ? "Hide" : "Show"}
          </button>
        </div>
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="h-11 w-full rounded-xl bg-[var(--admin-purple,#6d3bb5)] px-4 text-sm font-semibold text-white shadow-[0_10px_22px_rgba(109,59,181,0.2)] transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
      >
        {submitting ? "Signing In..." : "Sign In to CRM"}
      </button>

      <div className="space-y-2 border-t border-[var(--admin-border,#e7dff3)] pt-4 text-xs text-[var(--admin-muted,#766d86)]">
        {showDevHints && (
          <>
            <p className="font-bold uppercase tracking-wider text-[var(--admin-purple,#6d3bb5)]">Seeded demo accounts · Dev only</p>
            <p>Admin: <code>admin@travelsonnet.com</code> / <code>Admin@1234</code></p>
            <p>Staff: <code>ananya@travelsonnet.com</code> / <code>Staff@1234</code></p>
          </>
        )}
        <p className="pt-2">
          <Link href="/" className="font-medium text-[var(--admin-purple,#6d3bb5)] hover:underline">
            ← Back to Public Website
          </Link>
        </p>
      </div>
    </form>
  );
}
