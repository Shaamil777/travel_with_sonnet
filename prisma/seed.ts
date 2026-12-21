import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding Travel with Sonnet CRM database...");

  const adminPasswordHash = await bcrypt.hash("Admin@1234", 10);
  const staffPasswordHash = await bcrypt.hash("Staff@1234", 10);

  const admin = await prisma.user.upsert({
    where: { email: "admin@travelsonnet.com" },
    update: { name: "Sonnet Admin", role: "ADMIN", status: "ACTIVE" },
    create: {
      name: "Sonnet Admin",
      email: "admin@travelsonnet.com",
      passwordHash: adminPasswordHash,
      role: "ADMIN",
      status: "ACTIVE",
    },
  });

  const staff1 = await prisma.user.upsert({
    where: { email: "ananya@travelsonnet.com" },
    update: { name: "Ananya Nair", role: "STAFF", status: "ACTIVE" },
    create: {
      name: "Ananya Nair",
      email: "ananya@travelsonnet.com",
      passwordHash: staffPasswordHash,
      role: "STAFF",
      status: "ACTIVE",
    },
  });

  const staff2 = await prisma.user.upsert({
    where: { email: "rahul@travelsonnet.com" },
    update: { name: "Rahul Menon", role: "STAFF", status: "ACTIVE" },
    create: {
      name: "Rahul Menon",
      email: "rahul@travelsonnet.com",
      passwordHash: staffPasswordHash,
      role: "STAFF",
      status: "ACTIVE",
    },
  });

  // Baseline 3-step WhatsApp drip sequence (idempotent)
  const existingSeq = await prisma.dripSequence.findFirst({
    where: { name: "New Web Enquiry Follow-up" },
  });

  const primarySequence =
    existingSeq ??
    (await prisma.dripSequence.create({
      data: {
        name: "New Web Enquiry Follow-up",
        description:
          "Baseline 3-step automated WhatsApp follow-up sequence triggered immediately after website enquiry submission.",
        trigger: "WEB_FORM",
        status: "ENABLED",
        createdByUserId: admin.id,
        steps: {
          create: [
            {
              stepNumber: 1,
              stepName: "Immediate Acknowledgement",
              delayValue: 0,
              delayUnit: "HOURS",
              templateName: "enquiry_acknowledgement_v1",
              stopIfConverted: true,
              stopIfLost: true,
              stopIfOptedOut: true,
            },
            {
              stepNumber: 2,
              stepName: "24-Hour Itinerary Assistance",
              delayValue: 24,
              delayUnit: "HOURS",
              templateName: "itinerary_assistance_v1",
              stopIfConverted: true,
              stopIfLost: true,
              stopIfOptedOut: true,
            },
            {
              stepNumber: 3,
              stepName: "72-Hour Offer & Callback",
              delayValue: 72,
              delayUnit: "HOURS",
              templateName: "offer_callback_v1",
              stopIfConverted: true,
              stopIfLost: true,
              stopIfOptedOut: true,
            },
          ],
        },
      },
    }));

  // Seed sample leads only if leads table is empty
  const existingLeadCount = await prisma.lead.count();
  if (existingLeadCount === 0) {
    const today = new Date();
    const yesterday = new Date(today.getTime() - 24 * 60 * 60 * 1000);
    const tomorrow = new Date(today.getTime() + 24 * 60 * 60 * 1000);

    const lead1 = await prisma.lead.create({
      data: {
        name: "Aarav Sharma",
        phone: "+91 98450 11223",
        email: "aarav.sharma@example.com",
        destination: "Meghalaya & Kaziranga",
        travelDates: "Jan 15 – Jan 22, 2027",
        numTravelers: 4,
        additionalDetails: "Family trip from Kochi, interested in living root bridges and homestays.",
        source: "WEB_FORM",
        status: "NEW",
        assignedToUserId: staff1.id,
        nextFollowupDate: today,
        activities: {
          create: [
            {
              activityType: "CREATED",
              description: "Lead captured via public website package enquiry form.",
            },
            {
              activityType: "DRIP_ENROLLED",
              description: 'Enrolled in "New Web Enquiry Follow-up" sequence (Step 01 dispatched).',
            },
          ],
        },
        whatsappMessages: {
          create: [
            {
              templateName: "enquiry_acknowledgement_v1",
              messageContent:
                "Hi Aarav Sharma, thank you for enquiring with Travel with Sonnet about Meghalaya & Kaziranga. Our travel coordinator will connect with you shortly.",
              externalMessageId: "wamid.seed.1001",
              deliveryStatus: "DELIVERED",
            },
          ],
        },
        enrollments: {
          create: [
            {
              sequenceId: primarySequence.id,
              currentStep: 1,
              nextRunTime: tomorrow,
              status: "ACTIVE",
            },
          ],
        },
      },
    });

    await prisma.lead.create({
      data: {
        name: "Priya Krishnan",
        phone: "+91 98951 44556",
        email: "priya.k@example.com",
        destination: "Arunachal Pradesh — Tawang",
        travelDates: "Feb 10 – Feb 18, 2027",
        numTravelers: 2,
        additionalDetails: "Looking for women-friendly small group batch.",
        source: "WEB_FORM",
        status: "CONTACTED",
        assignedToUserId: staff1.id,
        nextFollowupDate: yesterday,
        activities: {
          create: [
            {
              userId: staff1.id,
              activityType: "NOTE_ADDED",
              description: "Spoke on phone; prefers February women-only departure.",
            },
          ],
        },
      },
    });

    await prisma.lead.create({
      data: {
        name: "Vikram Deshmukh",
        phone: "+91 97400 77889",
        email: "vikram.d@example.com",
        destination: "Strangers Camp — Ziro Valley",
        travelDates: "Mar 2027",
        numTravelers: 1,
        additionalDetails: "Solo traveller enquired by phone call about Strangers Camp dates.",
        source: "PHONE_CALL",
        status: "FOLLOW_UP",
        assignedToUserId: staff2.id,
        nextFollowupDate: yesterday,
      },
    });

    await prisma.lead.create({
      data: {
        name: "Rohan Iyer",
        phone: "+91 94470 99881",
        email: "rohan.iyer@example.com",
        destination: "Meghalaya Signature 6D/5N",
        travelDates: "Dec 26 – Dec 31, 2026",
        numTravelers: 3,
        additionalDetails: "Confirmed booking for December batch.",
        source: "WEB_FORM",
        status: "CONVERTED",
        assignedToUserId: staff2.id,
        enrollments: {
          create: [
            {
              sequenceId: primarySequence.id,
              currentStep: 2,
              status: "STOPPED",
              stopReason: "CONVERTED",
              stoppedAt: today,
            },
          ],
        },
      },
    });

    console.log(`Seeded initial leads (e.g., ${lead1.id})`);
  }

  console.log("Seed complete:", {
    admin: admin.email,
    staff: [staff1.email, staff2.email],
    sequence: primarySequence.name,
  });
}

main()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
