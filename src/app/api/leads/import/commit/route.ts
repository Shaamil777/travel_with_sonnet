import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireCrmAdmin } from "@/lib/crmAuth";
import { formatCrmZodErrors, leadSourceEnum } from "@/lib/crmValidation";
import { enrollLeadInPrimaryDrip } from "@/lib/dripHelpers";
import { autoAssignNewLead } from "@/lib/leadAssignment";
import { logLeadActivities, logLeadActivity } from "@/lib/leadActivity";
import { normalizeEmail, normalizePhone } from "@/lib/leadImport";

const MAX_COMMIT_ROWS = 1000;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const commitRowSchema = z.object({
  rowNumber: z.number().int().min(1).optional(),
  name: z.string().optional().default(""),
  phone: z.string().optional().default(""),
  email: z.string().optional().default(""),
  destination: z.string().nullable().optional().default(""),
  travelDates: z.string().nullable().optional().default(""),
  numTravelers: z
    .union([z.number(), z.string(), z.null(), z.undefined()])
    .optional(),
  additionalDetails: z.string().nullable().optional().default(""),
});

const commitRequestSchema = z.object({
  sourceType: z.enum(["GOOGLE_SHEET_LINK", "CSV_UPLOAD"]),
  sourceLabel: z.string().trim().min(1, "Source label is required.").max(2000),
  rows: z
    .array(commitRowSchema)
    .min(1, "At least one row is required to import.")
    .max(
      MAX_COMMIT_ROWS,
      `Cannot import more than ${MAX_COMMIT_ROWS} rows in a single batch.`,
    ),
  duplicatePolicy: z.enum(["SKIP", "UPDATE", "IMPORT_ANYWAY"]).default("SKIP"),
  defaultSource: leadSourceEnum.default("OTHER"),
  assignedToUserId: z
    .string()
    .trim()
    .nullable()
    .optional()
    .transform((v) => (v ? v : null)),
  enrollInDrip: z.boolean().optional().default(false),
});

interface RowError {
  rowNumber: number;
  name: string;
  reason: string;
}

function parseOptionalTravelers(raw: unknown): {
  value: number | null;
  error: string | null;
} {
  if (raw === null || raw === undefined || raw === "") {
    return { value: null, error: null };
  }
  const parsed =
    typeof raw === "number" ? raw : Number(String(raw).trim().match(/^\d+/)?.[0]);
  if (!Number.isInteger(parsed) || parsed < 1 || parsed > 200) {
    return { value: null, error: "Travelers count must be between 1 and 200" };
  }
  return { value: parsed, error: null };
}

export async function POST(req: Request) {
  const auth = await requireCrmAdmin();
  if (!auth.authorized) return auth.response;

  const body = await req.json().catch(() => null);
  const parsed = commitRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Validation failed",
        fieldErrors: formatCrmZodErrors(parsed.error),
      },
      { status: 400 },
    );
  }

  const {
    sourceType,
    sourceLabel,
    rows,
    duplicatePolicy,
    defaultSource,
    assignedToUserId,
    enrollInDrip,
  } = parsed.data;

  // Verify assignee is an active user if specified
  let assignedStaffName: string | null = null;
  if (assignedToUserId) {
    const staff = await prisma.user.findUnique({
      where: { id: assignedToUserId },
      select: { id: true, name: true, status: true },
    });
    if (!staff || staff.status !== "ACTIVE") {
      return NextResponse.json(
        {
          error: "Selected staff member is not active.",
          fieldErrors: { assignedToUserId: "Select an active staff member." },
        },
        { status: 400 },
      );
    }
    assignedStaffName = staff.name;
  }

  // Re-fetch existing leads on the server (never trust client-side duplicate flags)
  const existingLeads = await prisma.lead.findMany({
    select: {
      id: true,
      name: true,
      phone: true,
      email: true,
    },
  });

  const dbByPhone = new Map<string, { id: string; name: string }>();
  const dbByEmail = new Map<string, { id: string; name: string }>();

  for (const lead of existingLeads) {
    const p = normalizePhone(lead.phone);
    const e = normalizeEmail(lead.email);
    if (p.length >= 7 && !dbByPhone.has(p)) {
      dbByPhone.set(p, { id: lead.id, name: lead.name });
    }
    if (e && !dbByEmail.has(e)) {
      dbByEmail.set(e, { id: lead.id, name: lead.name });
    }
  }

  const sourceReadable =
    sourceType === "GOOGLE_SHEET_LINK" ? "Google Sheets" : "CSV";

  let imported = 0;
  let updated = 0;
  let skipped = 0;
  let failed = 0;
  const rowErrors: RowError[] = [];

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const rowNumber = row.rowNumber ?? i + 2;

    const name = row.name.trim();
    const phone = row.phone.trim();
    const email = normalizeEmail(row.email);
    const destination = (row.destination ?? "").trim().slice(0, 160);
    const travelDates = (row.travelDates ?? "").trim().slice(0, 120);
    const additionalDetails = (row.additionalDetails ?? "").trim().slice(0, 2000);
    const travelersParsed = parseOptionalTravelers(row.numTravelers);

    const rawDigits = phone.replace(/\D/g, "");
    const normPhone = normalizePhone(phone);

    const validationErrors: string[] = [];
    if (name.length < 2 || name.length > 120) {
      validationErrors.push("Name must be between 2 and 120 characters");
    }
    if (rawDigits.length < 7 || phone.length > 30) {
      validationErrors.push("Phone must contain at least 7 digits (max 30 chars)");
    }
    if (email && (!EMAIL_REGEX.test(email) || email.length > 160)) {
      validationErrors.push("Enter a valid email address");
    }
    if (travelersParsed.error) {
      validationErrors.push(travelersParsed.error);
    }

    if (validationErrors.length > 0) {
      failed++;
      rowErrors.push({
        rowNumber,
        name: name || "(unnamed)",
        reason: validationErrors.join("; "),
      });
      continue;
    }

    try {
      const matched =
        dbByPhone.get(normPhone) ?? (email ? dbByEmail.get(email) : undefined) ?? null;

      if (matched) {
        if (duplicatePolicy === "SKIP") {
          skipped++;
          continue;
        }

        if (duplicatePolicy === "UPDATE") {
          const updateData: {
            destination?: string;
            travelDates?: string;
            numTravelers?: number;
            additionalDetails?: string;
          } = {};

          if (destination) updateData.destination = destination;
          if (travelDates) updateData.travelDates = travelDates;
          if (travelersParsed.value !== null) {
            updateData.numTravelers = travelersParsed.value;
          }
          if (additionalDetails) updateData.additionalDetails = additionalDetails;

          const updatedFields = Object.keys(updateData);

          if (updatedFields.length > 0) {
            await prisma.lead.update({
              where: { id: matched.id },
              data: updateData,
            });
          }

          await logLeadActivity({
            leadId: matched.id,
            userId: auth.user.id,
            activityType: "EDITED",
            description:
              updatedFields.length > 0
                ? `Updated via bulk import (${sourceReadable}) by ${auth.user.name}: ${updatedFields.join(", ")}.`
                : `Matched during bulk import (${sourceReadable}) by ${auth.user.name}; no new non-empty fields to update.`,
          });

          updated++;
          continue;
        }
      }

      // Create new Lead (either non-duplicate, or duplicate with IMPORT_ANYWAY policy)
      const activitiesToCreate: {
        userId: string;
        activityType: "CREATED" | "ASSIGNED";
        description: string;
      }[] = [
        {
          userId: auth.user.id,
          activityType: "CREATED",
          description: matched
            ? `Imported via ${sourceReadable} (duplicate kept under IMPORT_ANYWAY) by ${auth.user.name}.`
            : `Imported via ${sourceReadable} by ${auth.user.name}.`,
        },
      ];

      if (assignedStaffName) {
        activitiesToCreate.push({
          userId: auth.user.id,
          activityType: "ASSIGNED",
          description: `Lead assigned to ${assignedStaffName} during bulk import.`,
        });
      }

      const createdLead = await prisma.lead.create({
        data: {
          name,
          phone,
          email,
          destination: destination || null,
          travelDates: travelDates || null,
          numTravelers: travelersParsed.value,
          additionalDetails: additionalDetails || null,
          source: defaultSource,
          status: "NEW",
          assignedToUserId,
        },
        select: {
          id: true,
          name: true,
          phone: true,
          destination: true,
          isOptedOut: true,
        },
      });

      await logLeadActivities(createdLead.id, activitiesToCreate);
      if (!assignedToUserId) {
        await autoAssignNewLead(createdLead.id);
      }

      if (enrollInDrip) {
        try {
          await enrollLeadInPrimaryDrip(createdLead, auth.user.id);
        } catch (dripErr) {
          console.error(
            `Drip enrollment failed for imported lead ${createdLead.id}:`,
            dripErr,
          );
        }
      }

      // Keep server-side lookup maps updated for later rows in this same batch
      if (normPhone.length >= 7 && !dbByPhone.has(normPhone)) {
        dbByPhone.set(normPhone, { id: createdLead.id, name: createdLead.name });
      }
      if (email && !dbByEmail.has(email)) {
        dbByEmail.set(email, { id: createdLead.id, name: createdLead.name });
      }

      imported++;
    } catch (rowErr) {
      console.error(`Bulk import row ${rowNumber} failed:`, rowErr);
      failed++;
      rowErrors.push({
        rowNumber,
        name: name || "(unnamed)",
        reason: "Database error while saving this row.",
      });
    }
  }

  const batch = await prisma.leadImportBatch.create({
    data: {
      sourceType,
      sourceLabel,
      totalRows: rows.length,
      importedCount: imported,
      updatedCount: updated,
      skippedCount: skipped,
      failedCount: failed,
      duplicatePolicy,
      createdByUserId: auth.user.id,
    },
  });

  revalidatePath("/crm");
  revalidatePath("/crm/leads");
  revalidatePath("/crm/leads/import");

  return NextResponse.json(
    {
      batch: {
        id: batch.id,
        sourceType: batch.sourceType,
        sourceLabel: batch.sourceLabel,
        totalRows: batch.totalRows,
        importedCount: batch.importedCount,
        updatedCount: batch.updatedCount,
        skippedCount: batch.skippedCount,
        failedCount: batch.failedCount,
        duplicatePolicy: batch.duplicatePolicy,
        createdByUserId: batch.createdByUserId,
        createdByName: auth.user.name,
        createdAt: batch.createdAt.toISOString(),
      },
      imported,
      updated,
      skipped,
      failed,
      rowErrors,
    },
    { status: 201 },
  );
}
