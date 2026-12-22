import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { requireCrmAdmin } from "@/lib/crmAuth";
import { runDueDripSteps } from "@/lib/dripHelpers";

function isAuthorizedCron(req: Request): boolean {
  const cronSecret = process.env.CRON_SECRET;
  if (!cronSecret) return false;
  const authHeader = req.headers.get("authorization");
  const customHeader = req.headers.get("x-cron-secret");
  return authHeader === `Bearer ${cronSecret}` || customHeader === cronSecret;
}

/**
 * Triggers the idempotent drip sequence step runner.
 * Callable either by an authenticated Admin from /crm/sequences or by a scheduled cron job using CRON_SECRET.
 */
export async function POST(req: Request) {
  if (!isAuthorizedCron(req)) {
    const auth = await requireCrmAdmin();
    if (!auth.authorized) return auth.response;
  }

  const summary = await runDueDripSteps();

  revalidatePath("/crm/sequences");
  revalidatePath("/crm");

  return NextResponse.json({ ok: true, summary });
}
