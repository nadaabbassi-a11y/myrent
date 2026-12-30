import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { Role } from "@/lib/types";
import { readVerificationFee } from "@/lib/verification-fee";

const schema = z.object({
  amount: z.number().min(1).max(500),
  payer: z.enum(["landlord", "tenant"]),
});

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

    const { amount, payer } = schema.parse(await request.json());
    await prisma.activityLog.create({
      data: {
        userId: user.id,
        action: "VERIFICATION_FEE",
        entity: "LISTING",
        entityId: listing.id,
        metadata: JSON.stringify({ amount, payer }),
      },
    });

    return NextResponse.json(await readVerificationFee(listing.id));
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: "Indiquez un montant entre 1 $ et 500 $" }, { status: 400 });
    }
    if (error instanceof Error && (error.message === "UNAUTHORIZED" || error.message === "FORBIDDEN")) {
      return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
    }
    const message = error instanceof Error ? error.message : "Impossible d'enregistrer le montant";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
