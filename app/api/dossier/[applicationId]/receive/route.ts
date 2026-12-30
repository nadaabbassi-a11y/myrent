import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { Role } from "@/lib/types";

function sharedAnswer(stepKey: string, data: string) {
  if (stepKey !== "identity") return data;
  try {
    const parsed = JSON.parse(data);
    delete parsed.sin;
    return JSON.stringify(parsed);
  } catch {
    return data;
  }
}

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

export async function POST(
  request: NextRequest,
  { params }: { params: { applicationId: string } }
) {
  try {
    const user = await requireRole(request, Role.LANDLORD);
    const body = await request.json();
    const listingId = typeof body.listingId === "string" ? body.listingId : "";
    if (!listingId) {
      return NextResponse.json({ error: "Choisissez un logement" }, { status: 400 });
    }

    const profile = await prisma.landlordProfile.findUnique({ where: { userId: user.id } });
    if (!profile) {
      return NextResponse.json({ error: "Profil propriétaire introuvable" }, { status: 404 });
    }

    const listing = await prisma.listing.findFirst({
      where: { id: listingId, landlordId: profile.id },
    });
    if (!listing) {
      return NextResponse.json({ error: "Ce logement ne vous appartient pas" }, { status: 403 });
    }

    const source = await prisma.application.findUnique({
      where: { id: params.applicationId },
      include: { answers: true, steps: true },
    });
    if (!source) {
      return NextResponse.json({ error: "Dossier introuvable" }, { status: 404 });
    }

    const existing = await prisma.application.findFirst({
      where: { listingId: listing.id, tenantId: source.tenantId },
    });
    if (existing) {
      return NextResponse.json({ applicationId: existing.id, alreadyReceived: true });
    }

    const hasIdentity = source.answers.some((answer) => answer.stepKey === "identity");
    const created = await prisma.application.create({
      data: {
        listingId: listing.id,
        tenantId: source.tenantId,
        landlordId: profile.id,
        status: hasIdentity ? "SUBMITTED" : "DRAFT",
        steps: {
          create: STEP_KEYS.map((stepKey) => ({
            stepKey,
            isComplete: source.steps.find((step) => step.stepKey === stepKey)?.isComplete ?? false,
          })),
        },
        answers: {
          create: source.answers.map((answer) => ({
            stepKey: answer.stepKey,
            data: sharedAnswer(answer.stepKey, answer.data),
            version: answer.version,
          })),
        },
      },
    });

    return NextResponse.json({ applicationId: created.id });
  } catch (error) {
    if (error instanceof Error && (error.message === "UNAUTHORIZED" || error.message === "FORBIDDEN")) {
      return NextResponse.json({ error: "Connectez-vous comme propriétaire" }, { status: 401 });
    }
    return NextResponse.json({ error: "Impossible d'ajouter ce dossier" }, { status: 500 });
  }
}
