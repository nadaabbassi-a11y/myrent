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
      include: { applications: { orderBy: { createdAt: "desc" }, take: 1 } },
    });
    if (!listing?.applications[0]) {
      return NextResponse.json({ error: "Invitez d'abord un locataire" }, { status: 400 });
    }

    const body = await request.json();
    const when = typeof body.date === "string" ? body.date : "";
    const time = typeof body.time === "string" ? body.time : "";
    if (!when) {
      return NextResponse.json({ error: "Choisissez une date" }, { status: 400 });
    }

    const visit = await prisma.visitRequest.create({
      data: {
        listingId: listing.id,
        tenantId: listing.applications[0].tenantId,
        status: "proposed",
        preferredDate: new Date(`${when}T12:00:00`),
        preferredTime: time,
        message: "Visite proposée par le propriétaire",
      },
    });

    return NextResponse.json({ visit });
  } catch (error) {
    if (error instanceof Error && (error.message === "UNAUTHORIZED" || error.message === "FORBIDDEN")) {
      return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
    }
    return NextResponse.json({ error: "Impossible d'enregistrer la visite" }, { status: 500 });
  }
}
