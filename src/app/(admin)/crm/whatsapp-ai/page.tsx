import { WhatsAppAiWorkspace } from "@/components/crm/whatsapp-ai/WhatsAppAiWorkspace";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentCrmUser } from "@/lib/crmAuth";

export const instant = false;

export const metadata: Metadata = {
  title: "WhatsApp AI Assistant | Travel with Sonnet",
};

export default async function WhatsAppAiPage() {
  const user = await getCurrentCrmUser();

  if (!user) {
    redirect("/login?next=/crm/whatsapp-ai");
  }

  if (user.role !== "ADMIN") {
    return (
      <div className="space-y-4 border border-black bg-white p-6 text-black">
        <p className="text-xs font-bold uppercase">
          403 — Restricted Access
        </p>

        <h1 className="text-xl font-bold">
          Admin Access Required
        </h1>

        <p className="text-sm">
          Only administrators can manage WhatsApp AI settings.
        </p>

        <Link
          href="/crm"
          className="inline-block border border-black px-4 py-2 text-xs font-bold"
        >
          ← Back to CRM Dashboard
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-4 border border-black bg-white p-6 text-black">
      <p className="text-xs font-bold uppercase">
        06 / AI Automation (Admin Only)
      </p>

      <h1 className="text-2xl font-bold">
        WhatsApp AI Assistant
      </h1>

      <p className="text-sm">
        Manage AI auto-replies, prompts and WhatsApp conversations.
      </p>
      <WhatsAppAiWorkspace key={user.id} adminId={user.id} />
    </div>
  );
}
