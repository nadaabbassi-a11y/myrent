import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { Role } from "@/lib/types";
import { storePublicFile } from "@/lib/storage";

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await requireRole(request, Role.LANDLORD);
    const profile = await prisma.landlordProfile.findUnique({ where: { userId: user.id } });
    const listing = await prisma.listing.findFirst({
      where: { id: params.id, landlordId: profile?.id },
      include: { applications: { orderBy: { createdAt: "desc" }, take: 1, include: { lease: true } } },
    });
    const application = listing?.applications[0];
    if (!listing || !application) {
      return NextResponse.json({ error: "Invitez d'abord un locataire" }, { status: 400 });
    }

    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof File) || file.type !== "application/pdf") {
      return NextResponse.json({ error: "Déposez le PDF du Tribunal" }, { status: 400 });
    }
    if (file.size > 10 * 1024 * 1024) {
      return NextResponse.json({ error: "Le fichier dépasse 10 Mo" }, { status: 400 });
    }

    const safeName = file.name.replace(/[^a-zA-Z0-9-_.]/g, "_");
    const pdfUrl = await storePublicFile(file, `leases/${listing.id}-${Date.now()}-${safeName}`, file.type);
    const now = new Date();
    const end = new Date(now);
    end.setFullYear(end.getFullYear() + 1);

    if (application.lease) {
      await prisma.lease.update({
        where: { id: application.lease.id },
        data: {
          pdfUrl,
          status: "FINALIZED",
          finalizedAt: now,
          terms: "Formulaire obligatoire du Tribunal administratif du logement",
        },
      });
    } else {
      await prisma.lease.create({
        data: {
          applicationId: application.id,
          startDate: now,
          endDate: end,
          monthlyRent: listing.price,
          deposit: 0,
          terms: "Formulaire obligatoire du Tribunal administratif du logement",
          pdfUrl,
          status: "FINALIZED",
          finalizedAt: now,
        },
      });
    }

    return NextResponse.json({ pdfUrl });
  } catch (error) {
    if (error instanceof Error && (error.message === "UNAUTHORIZED" || error.message === "FORBIDDEN")) {
      return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
    }
    const message = error instanceof Error ? error.message : "Impossible d'enregistrer le bail";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
