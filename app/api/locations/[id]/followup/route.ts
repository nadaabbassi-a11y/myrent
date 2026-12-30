import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";

async function canAccess(userId: string, role: string, listingId: string) {
  if (role === "LANDLORD") {
    const profile = await prisma.landlordProfile.findUnique({ where: { userId } });
    const listing = await prisma.listing.findFirst({ where: { id: listingId, landlordId: profile?.id } });
    return Boolean(listing);
  }
  const profile = await prisma.tenantProfile.findUnique({ where: { userId } });
  const application = await prisma.application.findFirst({
    where: { listingId, tenantId: profile?.id },
  });
  return Boolean(application);
}

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await requireAuth(request);
    if (!(await canAccess(user.id, user.role, params.id))) {
      return NextResponse.json({ error: "Logement introuvable" }, { status: 404 });
    }
    const body = await request.json();
    const kind = body.kind;

    if (kind === "notice") {
      if (user.role !== "LANDLORD") {
        return NextResponse.json({ error: "Seul le propriétaire publie un message important" }, { status: 403 });
      }
      const text = typeof body.text === "string" ? body.text.trim() : "";
      if (!text) return NextResponse.json({ error: "Écrivez le message" }, { status: 400 });
      await prisma.activityLog.create({
        data: {
          userId: user.id,
          action: "LANDLORD_NOTICE",
          entity: "LISTING",
          entityId: params.id,
          metadata: JSON.stringify({ text }),
        },
      });
      return NextResponse.json({ ok: true });
    }

    if (kind === "wifi") {
      if (user.role !== "LANDLORD") {
        return NextResponse.json({ error: "Seul le propriétaire ajoute le wifi" }, { status: 403 });
      }
      const amount = Number(body.amount);
      await prisma.activityLog.create({
        data: {
          userId: user.id,
          action: "WIFI",
          entity: "LISTING",
          entityId: params.id,
          metadata: JSON.stringify({
            included: Boolean(body.included),
            amount: Number.isFinite(amount) && amount > 0 ? amount : null,
            note: typeof body.note === "string" ? body.note.trim() : "",
          }),
        },
      });
      return NextResponse.json({ ok: true });
    }

    if (kind === "rent") {
      if (user.role !== "LANDLORD") {
        return NextResponse.json({ error: "Seul le propriétaire indique où envoyer le loyer" }, { status: 403 });
      }
      const interac = typeof body.interac === "string" ? body.interac.trim() : "";
      const note = typeof body.note === "string" ? body.note.trim() : "";
      if (!interac && !note) {
        return NextResponse.json({ error: "Indiquez un courriel Interac ou une consigne" }, { status: 400 });
      }
      await prisma.activityLog.create({
        data: {
          userId: user.id,
          action: "RENT_PAY",
          entity: "LISTING",
          entityId: params.id,
          metadata: JSON.stringify({ interac, note }),
        },
      });
      return NextResponse.json({ ok: true });
    }

    if (kind === "insurance") {
      const provider = typeof body.provider === "string" ? body.provider.trim() : "";
      const policy = typeof body.policy === "string" ? body.policy.trim() : "";
      if (!provider) return NextResponse.json({ error: "Indiquez l’assureur" }, { status: 400 });
      await prisma.activityLog.create({
        data: {
          userId: user.id,
          action: "INSURANCE",
          entity: "LISTING",
          entityId: params.id,
          metadata: JSON.stringify({
            provider,
            policy,
            note: typeof body.note === "string" ? body.note.trim() : "",
            authorRole: user.role,
          }),
        },
      });
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: "Suivi inconnu" }, { status: 400 });
  } catch (error) {
    if (error instanceof Error && error.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
    }
    return NextResponse.json({ error: "Impossible d’enregistrer le suivi" }, { status: 500 });
  }
}
