import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { Role } from "@/lib/types";
import { isPublicListing } from "@/lib/public-listings";

const STEP_KEYS = [
  "identity",
  "address",
  "status",
  "income",
  "occupants",
  "references",
  "documents",
  "consents",
];

export async function GET(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  const listing = await prisma.listing.findUnique({
    where: { id: params.id },
    select: {
      id: true,
      title: true,
      address: true,
      city: true,
      price: true,
      bedrooms: true,
      status: true,
      landlord: { select: { user: { select: { email: true } } } },
    },
  });
  if (!listing || listing.status !== "active" || !isPublicListing(listing)) {
    return NextResponse.json({ error: "Logement introuvable" }, { status: 404 });
  }
  const { landlord: _landlord, status: _status, ...publicListing } = listing;
  return NextResponse.json({ listing: publicListing });
}

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await requireRole(request, Role.TENANT);
    const listing = await prisma.listing.findUnique({
      where: { id: params.id },
      include: { landlord: { include: { user: { select: { email: true } } } } },
    });
    if (!listing || listing.status !== "active" || !isPublicListing(listing)) {
      return NextResponse.json({ error: "Logement introuvable" }, { status: 404 });
    }

    const profile = await prisma.tenantProfile.findUnique({ where: { userId: user.id } });
    if (!profile) {
      return NextResponse.json({ error: "Profil locataire introuvable" }, { status: 404 });
    }

    const existing = await prisma.application.findFirst({
      where: { listingId: listing.id, tenantId: profile.id },
    });
    if (existing) {
      return NextResponse.json({ applicationId: existing.id });
    }

    const application = await prisma.application.create({
      data: {
        listingId: listing.id,
        tenantId: profile.id,
        landlordId: listing.landlordId,
        status: "DRAFT",
        steps: { create: STEP_KEYS.map((stepKey) => ({ stepKey })) },
        creditCheck: { create: { status: "PENDING_CONSENT" } },
      },
    });

    return NextResponse.json({ applicationId: application.id });
  } catch (error) {
    if (error instanceof Error && (error.message === "UNAUTHORIZED" || error.message === "FORBIDDEN")) {
      return NextResponse.json({ error: "Connectez-vous comme locataire" }, { status: 401 });
    }
    return NextResponse.json({ error: "Impossible de commencer le dossier" }, { status: 500 });
  }
}
