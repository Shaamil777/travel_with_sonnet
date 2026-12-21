import { NextResponse } from "next/server";
import { getCurrentCrmUser } from "@/lib/crmAuth";

export async function GET() {
  const user = await getCurrentCrmUser();
  if (!user) {
    return NextResponse.json({ authenticated: false, user: null }, { status: 401 });
  }
  return NextResponse.json({ authenticated: true, user });
}
