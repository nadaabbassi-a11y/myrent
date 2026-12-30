import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { Role } from "@/lib/types";

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await requireRole(request, Role.LANDLORD);
    const profile = await prisma.landlordProfile.findUnique({ where: { userId: user.id } });
    const listing = await prisma.listing.findFirst({
      where: { id: params.id, landlordId: profile?.id },
    });
    if (!listing) {
      return NextResponse.json({ error: "Logement introuvable" }, { status: 404 });
    }

    const body = await request.json();
    const newRent = Number(body.newRent);
    const effectiveDate = typeof body.effectiveDate === "string" ? body.effectiveDate : "";
    const message = typeof body.message === "string" ? body.message.trim() : "";
    if (!newRent || !effectiveDate) {
      return NextResponse.json({ error: "Le loyer et la date sont requis" }, { status: 400 });
    }

    const notice = await prisma.activityLog.create({
      data: {
        userId: user.id,
        action: "RENEWAL_NOTICE",
        entity: "LISTING",
        entityId: listing.id,
        metadata: JSON.stringify({
          newRent,
          effectiveDate,
          message,
          listingTitle: listing.title,
        }),
      },
    });

    return NextResponse.json({ id: notice.id });
  } catch (error) {
    if (error instanceof Error && (error.message === "UNAUTHORIZED" || error.message === "FORBIDDEN")) {
      return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
    }
    return NextResponse.json({ error: "Impossible d'envoyer l'avis" }, { status: 500 });
  }
}
