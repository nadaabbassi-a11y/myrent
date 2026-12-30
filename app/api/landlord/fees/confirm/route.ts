import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { requireStripe } from "@/lib/stripe";
import { settleCheckoutSession } from "@/lib/action-fees";

export async function POST(request: NextRequest) {
  try {
    const user = await requireAuth(request);
    const body = await request.json();
    const sessionId = typeof body.sessionId === "string" ? body.sessionId : "";
    if (!sessionId.startsWith("cs_")) {
      return NextResponse.json({ error: "Paiement introuvable" }, { status: 400 });
    }

    const stripe = requireStripe();
    const session = await stripe.checkout.sessions.retrieve(sessionId);
    if (session.metadata?.userId && session.metadata.userId !== user.id) {
      return NextResponse.json({ error: "Ce paiement ne correspond pas à votre compte" }, { status: 403 });
    }

    const applicationId = session.metadata?.applicationId;
    if (applicationId) {
      if (user.role === "LANDLORD") {
        const profile = await prisma.landlordProfile.findUnique({ where: { userId: user.id } });
        const owned = await prisma.application.findFirst({
          where: { id: applicationId, listing: { landlordId: profile?.id } },
          select: { id: true },
        });
        if (!owned) return NextResponse.json({ error: "Dossier introuvable" }, { status: 404 });
      } else if (user.role === "TENANT") {
        const profile = await prisma.tenantProfile.findUnique({ where: { userId: user.id } });
        const owned = await prisma.application.findFirst({
          where: { id: applicationId, tenantId: profile?.id },
          select: { id: true },
        });
        if (!owned) return NextResponse.json({ error: "Dossier introuvable" }, { status: 404 });
      } else {
        return NextResponse.json({ error: "Non autorisé" }, { status: 403 });
      }
    }

    const settled = await settleCheckoutSession(session);
    if (!settled.ok) return NextResponse.json({ error: settled.error }, { status: 402 });
    return NextResponse.json(settled);
  } catch (error) {
    if (error instanceof Error && (error.message === "UNAUTHORIZED" || error.message === "FORBIDDEN")) {
      return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
    }
    if (error instanceof Error && error.message.includes("STRIPE_SECRET_KEY")) {
      return NextResponse.json({ error: "Le prélèvement par carte n’est pas encore branché" }, { status: 503 });
    }
    const message = error instanceof Error ? error.message : "Impossible de confirmer le paiement";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
