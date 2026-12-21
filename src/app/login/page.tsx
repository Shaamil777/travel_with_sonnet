import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentCrmUser } from "@/lib/crmAuth";
import { LoginForm } from "@/components/crm/auth/LoginForm";

export const instant = false;

export const metadata: Metadata = {
  title: "CRM Sign In | Travel with Sonnet",
};

export default async function LoginPage() {
  const user = await getCurrentCrmUser();
  if (user) {
    redirect("/crm");
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-white px-4 py-12 text-black">
      <div className="w-full max-w-md space-y-6 border border-black p-8">
        <div className="border-b border-black pb-4">
          <p className="text-xs uppercase tracking-wider">Travel with Sonnet</p>
          <h1 className="mt-1 text-2xl font-bold">CRM &amp; Operations Sign In</h1>
          <p className="mt-1 text-xs">
            Sign in with your Admin or Staff account to access leads, follow-ups, and WhatsApp
            automation.
          </p>
        </div>

        <Suspense fallback={<p className="text-xs">Loading sign-in form...</p>}>
          <LoginForm />
        </Suspense>
      </div>
    </main>
  );
}
