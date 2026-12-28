import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { requireCrmAdmin } from "@/lib/crmAuth";
import { formatCrmZodErrors, userCreateSchema } from "@/lib/crmValidation";
import { serializeUser } from "@/lib/crmSerializers";

export async function GET() {
  const auth = await requireCrmAdmin();
  if (!auth.authorized) return auth.response;

  const users = await prisma.user.findMany({
    where: { status: { not: "DELETED" } },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      status: true,
      autoAssignEnabled: true,
      createdAt: true,
      lastLoginAt: true,
      _count: { select: { leads: true } },
    },
    orderBy: [{ role: "asc" }, { name: "asc" }],
  });

  const assignedLeadCounts: Record<string, number> = {};
  for (const u of users) {
    assignedLeadCounts[u.id] = u._count.leads;
  }

  return NextResponse.json({
    users: users.map(serializeUser),
    assignedLeadCounts,
  });
}

export async function POST(req: Request) {
  const auth = await requireCrmAdmin();
  if (!auth.authorized) return auth.response;

  const body = await req.json().catch(() => null);
  const parsed = userCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", fieldErrors: formatCrmZodErrors(parsed.error) },
      { status: 400 },
    );
  }

  const normalizedEmail = parsed.data.email.toLowerCase();
  const existing = await prisma.user.findUnique({
    where: { email: normalizedEmail },
    select: { id: true },
  });
  if (existing) {
    return NextResponse.json(
      {
        error: "An account with this email address already exists.",
        fieldErrors: { email: "Email address is already in use." },
      },
      { status: 409 },
    );
  }

  const passwordHash = await bcrypt.hash(parsed.data.password, 10);

  const created = await prisma.user.create({
    data: {
      name: parsed.data.name,
      email: normalizedEmail,
      passwordHash,
      role: parsed.data.role,
      status: parsed.data.status,
    },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      status: true,
      autoAssignEnabled: true,
      createdAt: true,
      lastLoginAt: true,
    },
  });

  revalidatePath("/crm/users");
  revalidatePath("/crm/leads");
  revalidatePath("/crm/leads/new");

  return NextResponse.json({ user: serializeUser(created) }, { status: 201 });
}
