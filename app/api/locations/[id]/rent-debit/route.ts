import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { nextRentDate, rotessa, rotessaReady } from "@/lib/rotessa";

async function tenantLease(userId: string, listingId: string) {
  const profile = await prisma.tenantProfile.findUnique({ where: { userId } });
  if (!profile) return null;
  return prisma.application.findFirst({
    where: { listingId, tenantId: profile.id },
    orderBy: { createdAt: "desc" },
    include: { lease: true, listing: true, tenant: { include: { user: true } } },
  });
}

export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const user = await requireAuth(request);
    if (user.role !== "TENANT") return NextResponse.json({ ready: rotessaReady() });
    const application = await tenantLease(user.id, params.id);
    if (!application?.lease) return NextResponse.json({ error: "Bail introuvable" }, { status: 404 });
    return NextResponse.json({
      ready: rotessaReady(),
      rent: application.lease.monthlyRent,
      nextDate: nextRentDate(),
    });
  } catch (error) {
    if (error instanceof Error && error.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
    }
    return NextResponse.json({ error: "Impossible de préparer le prélèvement" }, { status: 500 });
  }
}

export async function POST(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const user = await requireAuth(request);
    if (user.role !== "TENANT") {
      return NextResponse.json({ error: "Seul le locataire autorise le prélèvement" }, { status: 403 });
    }
    if (!rotessaReady()) {
      return NextResponse.json(
        { error: "Le prélèvement est prêt. Il s’ouvre dès que le compte Rotessa est relié. Rien à payer avant le premier loyer." },
        { status: 400 }
      );
    }
    const application = await tenantLease(user.id, params.id);
    if (!application?.lease?.pdfUrl) {
      return NextResponse.json({ error: "Le prélèvement commence une fois le bail enregistré" }, { status: 400 });
    }
    const body = await request.json();
    const institution = String(body.institution || "").replace(/\D/g, "");
    const transit = String(body.transit || "").replace(/\D/g, "");
    const account = String(body.account || "").replace(/\D/g, "");
    const bankName = typeof body.bankName === "string" ? body.bankName.trim() : "";
    const postal = (typeof body.postal === "string" ? body.postal : application.listing.postalCode || "").trim();
    if (!body.consent) return NextResponse.json({ error: "L’autorisation est obligatoire" }, { status: 400 });
    if (!bankName || !postal || institution.length !== 3 || transit.length !== 5 || account.length < 7) {
      return NextResponse.json({ error: "Vérifie l’institution, le transit, le compte et le code postal" }, { status: 400 });
    }

    const listing = application.listing;
    const customer = await rotessa("/customers", {
      method: "POST",
      body: JSON.stringify({
        custom_identifier: application.id,
        name: application.tenant.user.name || user.email,
        email: application.tenant.user.email,
        bank_name: bankName,
        institution_number: institution,
        transit_number: transit,
        account_number: account,
        authorization_type: "Online",
        customer_type: "Personal",
        address: {
          address_1: listing.address || "Adresse du logement",
          city: listing.city,
          province_code: "QC",
          postal_code: postal,
        },
      }),
    });
    if (!customer?.id) throw new Error("Le compte bancaire n’a pas été enregistré");

    const processDate = nextRentDate();
    const schedule = await rotessa("/transaction_schedules", {
      method: "POST",
      body: JSON.stringify({
        customer_id: customer.id,
        amount: application.lease.monthlyRent,
        frequency: "Monthly",
        process_date: processDate,
        comment: "Loyer",
        custom_identifier: `rent-${application.lease.id}`,
      }),
    });
    if (!schedule?.id) throw new Error("Le prélèvement n’a pas été programmé");

    await prisma.activityLog.create({
      data: {
        userId: user.id,
        action: "RENT_MANDATE",
        entity: "LISTING",
        entityId: params.id,
        metadata: JSON.stringify({
          customerId: customer.id,
          scheduleId: schedule.id,
          amount: application.lease.monthlyRent,
          nextDate: processDate,
        }),
      },
    });

    return NextResponse.json({
      ok: true,
      rent: application.lease.monthlyRent,
      nextDate: processDate,
    });
  } catch (error) {
    if (error instanceof Error && error.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
    }
    const message = error instanceof Error ? error.message : "Impossible d’autoriser le prélèvement";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
