import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { requireCrmAdmin } from "@/lib/crmAuth";
import { formatCrmZodErrors, userUpdateSchema } from "@/lib/crmValidation";
import { serializeUser } from "@/lib/crmSerializers";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireCrmAdmin();
  if (!auth.authorized) return auth.response;

  const { id } = await context.params;
  const existing = await prisma.user.findUnique({
    where: { id },
    select: { id: true, email: true, role: true, status: true },
  });

  if (!existing || existing.status === "DELETED") {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  const body = await req.json().catch(() => null);
  const parsed = userUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", fieldErrors: formatCrmZodErrors(parsed.error) },
      { status: 400 },
    );
  }

  const data = parsed.data;

  // Prevent admin from locking themselves out
  if (id === auth.user.id) {
    if (data.status === "INACTIVE") {
      return NextResponse.json(
        { error: "You cannot deactivate your own currently logged-in account." },
        { status: 400 },
      );
    }
    if (data.role && data.role !== "ADMIN") {
      return NextResponse.json(
        { error: "You cannot demote your own currently logged-in Admin account." },
        { status: 400 },
      );
    }
  }

  const updatePayload: Record<string, unknown> = {};

  if (data.autoAssignEnabled !== undefined) {
    if (existing.role !== "STAFF" || existing.status !== "ACTIVE") {
      return NextResponse.json(
        { error: "Only active staff can receive automatic lead assignments." },
        { status: 400 },
      );
    }
    updatePayload.autoAssignEnabled = data.autoAssignEnabled;
  }

  if (data.name !== undefined) {
    updatePayload.name = data.name;
  }

  if (data.email !== undefined) {
    const normalizedEmail = data.email.toLowerCase();
    if (normalizedEmail !== existing.email) {
      const conflict = await prisma.user.findUnique({
        where: { email: normalizedEmail },
        select: { id: true },
      });
      if (conflict) {
        return NextResponse.json(
          {
            error: "Another account already uses this email address.",
            fieldErrors: { email: "Email address is already in use." },
          },
          { status: 409 },
        );
      }
      updatePayload.email = normalizedEmail;
    }
  }

  if (data.role !== undefined) {
    updatePayload.role = data.role;
  }

  if (data.status !== undefined) {
    updatePayload.status = data.status;
  }

  if (data.password !== undefined) {
    updatePayload.passwordHash = await bcrypt.hash(data.password, 10);
  }

  const updated = await prisma.user.update({
    where: { id },
    data: updatePayload,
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

  return NextResponse.json({ user: serializeUser(updated) });
}
