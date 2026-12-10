import { NextResponse } from "next/server";
import { readCmsStore } from "@/lib/cmsStore";

export async function GET() {
  const store = await readCmsStore();
  return NextResponse.json({ pages: store.pages });
}
