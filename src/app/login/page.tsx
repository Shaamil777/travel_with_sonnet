import { Suspense, type ReactNode } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentCrmUser } from "@/lib/crmAuth";
import { LoginForm } from "@/components/crm/auth/LoginForm";

export const instant = false;

export const metadata: Metadata = {
  title: "CRM Sign In | Travel with Sonnet",
};

function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={`rounded-3xl border border-[var(--admin-border,#e7dff3)] bg-[var(--admin-surface,#fffdf7)] shadow-[0_24px_70px_rgba(70,44,112,0.14)] ${className}`}
    >
      {children}
    </div>
  );
}

function CardHeader({ children }: { children: ReactNode }) {
  return <div className="border-b border-[var(--admin-border,#e7dff3)] px-6 py-6 sm:px-8">{children}</div>;
}

function CardContent({ children }: { children: ReactNode }) {
  return <div className="px-6 py-6 sm:px-8">{children}</div>;
}

export default async function LoginPage() {
  const user = await getCurrentCrmUser();
  if (user) redirect("/crm");

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[var(--admin-cream,#fbf8f0)] px-4 py-10 text-[var(--admin-ink,#302640)] sm:px-6 sm:py-16">
      <div className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-[var(--admin-yellow-soft,#fff8d9)] blur-3xl" />
      <div className="pointer-events-none absolute -bottom-32 -right-20 h-80 w-80 rounded-full bg-[var(--admin-lilac,#f4effa)] blur-3xl" />
      <Card className="relative w-full max-w-md overflow-hidden">
        <CardHeader>
          <div className="mb-5 flex items-center justify-between gap-4">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--admin-purple,#6d3bb5)]">
              Travel with Sonnet
            </p>
            <span className="rounded-full bg-[var(--admin-yellow,#f6d65a)] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[var(--admin-purple,#6d3bb5)]">
              Admin portal
            </span>
          </div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">CRM &amp; Operations Sign In</h1>
          <p className="mt-2 text-sm leading-6 text-[var(--admin-muted,#766d86)]">
            Sign in with your Admin or Staff account to access leads, follow-ups, and WhatsApp automation.
          </p>
        </CardHeader>
        <CardContent>
          <Suspense fallback={<p className="text-sm text-[var(--admin-muted,#766d86)]">Loading sign-in form...</p>}>
            <LoginForm showDevHints={process.env.NODE_ENV !== "production"} />
          </Suspense>
        </CardContent>
      </Card>
    </main>
  );
}
