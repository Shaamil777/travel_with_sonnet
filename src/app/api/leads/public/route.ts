import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { formatCrmZodErrors, publicEnquirySchema } from "@/lib/crmValidation";
import { enrollLeadInPrimaryDrip } from "@/lib/dripHelpers";
import { autoAssignNewLead } from "@/lib/leadAssignment";
import { logLeadActivity } from "@/lib/leadActivity";
import { serializeLead } from "@/lib/crmSerializers";

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const parsed = publicEnquirySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please check the enquiry fields.", fieldErrors: formatCrmZodErrors(parsed.error) },
      { status: 400 },
    );
  }

  try {
    const createdLead = await prisma.lead.create({
      data: {
        name: parsed.data.name,
        phone: parsed.data.phone,
        email: parsed.data.email.toLowerCase(),
        destination: parsed.data.destination || null,
        travelDates: parsed.data.travelDates || null,
        numTravelers: parsed.data.numTravelers,
        additionalDetails: parsed.data.additionalDetails || null,
        source: "WEB_FORM",
        status: "NEW",
      },
    });

    await logLeadActivity({
      leadId: createdLead.id,
      activityType: "CREATED",
      description: "Lead captured automatically via public website enquiry form.",
    });
    const lead = (await autoAssignNewLead(createdLead.id)) ?? createdLead;
    await enrollLeadInPrimaryDrip(lead);

    revalidatePath("/crm");
    revalidatePath("/crm/leads");

    return NextResponse.json({ lead: serializeLead(lead) }, { status: 201 });
  } catch (err) {
    console.error("Public enquiry error:", err);
    return NextResponse.json(
      { error: "Unable to submit enquiry right now. Please try again or contact us on WhatsApp." },
      { status: 500 },
    );
  }
}
