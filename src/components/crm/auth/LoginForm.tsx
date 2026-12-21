"use client";

import { useRef, useState, type FormEvent } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";

export function LoginForm() {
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

      const nextParam = searchParams.get("next");
      const safeNext =
        nextParam &&
        (nextParam.startsWith("/crm") || nextParam.startsWith("/cms")) &&
        !nextParam.startsWith("//")
          ? nextParam
          : "/crm";
      window.location.assign(safeNext);
    } catch {
      setError("Network error while signing in.");
    } finally {
      busyRef.current = false;
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate autoComplete="off" className="space-y-4">
      {error && (
        <div role="alert" data-testid="login-error" className="border border-black p-3 text-xs font-bold">
          Error: {error}
        </div>
      )}

      <div>
        <label htmlFor="login-email" className="mb-1 block text-xs font-bold uppercase">
          Email Address *
        </label>
        <input
          id="login-email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="admin@travelsonnet.com"
          className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
        />
      </div>

      <div>
        <label htmlFor="login-password" className="mb-1 block text-xs font-bold uppercase">
          Password *
        </label>
        <div className="flex gap-2">
          <input
            id="login-password"
            type={showPassword ? "text" : "password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter password"
            className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
          />
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            className="border border-black px-3 py-2 text-xs"
          >
            {showPassword ? "Hide" : "Show"}
          </button>
        </div>
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="w-full border border-black bg-white px-4 py-2.5 text-sm font-bold text-black disabled:opacity-40"
      >
        {submitting ? "Signing In..." : "Sign In to CRM"}
      </button>

      <div className="border-t border-black pt-3 text-xs space-y-1">
        {process.env.NODE_ENV !== "production" && (
          <>
            <p className="font-bold uppercase">Seeded Demo Accounts (Dev Only)</p>
            <p>
              Admin: <code>admin@travelsonnet.com</code> / <code>Admin@1234</code>
            </p>
            <p>
              Staff: <code>ananya@travelsonnet.com</code> / <code>Staff@1234</code>
            </p>
          </>
        )}
        <p className="pt-1">
          <Link href="/" className="underline">
            ← Back to Public Website
          </Link>
        </p>
      </div>
    </form>
  );
}
