import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { requireStripe } from "@/lib/stripe";
import { getAppUrl } from "@/lib/app-url";
import { readVerificationFee, readVerificationPayment } from "@/lib/verification-fee";

async function ownedApplication(request: NextRequest, applicationId: string) {
  const user = await requireRole(request, "TENANT");
  const profile = await prisma.tenantProfile.findUnique({ where: { userId: user.id } });
  const application = await prisma.application.findFirst({
    where: { id: applicationId, tenantId: profile?.id },
    include: { listing: { select: { id: true, title: true } } },
  });
  return { user, application };
}

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { user, application } = await ownedApplication(request, params.id);
    if (!application) {
      return NextResponse.json({ error: "Dossier introuvable" }, { status: 404 });
    }

    const fee = await readVerificationFee(application.listing.id);
    if (fee.amount <= 0) {
      return NextResponse.json({ error: "Aucun frais de vérification" }, { status: 400 });
    }
    if (fee.payer !== "tenant") {
      return NextResponse.json({ error: "Le propriétaire paie ces frais" }, { status: 400 });
    }
    const existing = await readVerificationPayment(application.id);
    if (existing) {
      return NextResponse.json({ paid: true, amount: existing.amount });
    }

    let stripe;
    try {
      stripe = requireStripe();
    } catch {
      return NextResponse.json({ error: "Le prélèvement par carte n’est pas encore branché" }, { status: 503 });
    }

    const origin = getAppUrl();
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      customer_email: user.email,
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: "cad",
            unit_amount: Math.round(fee.amount * 100),
            product_data: {
              name: "Frais de vérification MyRent",
              description: application.listing.title,
            },
          },
        },
      ],
      metadata: {
        kind: "verification-fee",
        applicationId: application.id,
        listingId: application.listing.id,
        userId: user.id,
        paidBy: "tenant",
        amount: String(fee.amount),
      },
      success_url: `${origin}/apply/${application.id}/step-8?fee=verification&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/apply/${application.id}/step-8?fee=cancel`,
    });

    return NextResponse.json({ url: session.url, amount: fee.amount });
  } catch (error) {
    if (error instanceof Error && (error.message === "UNAUTHORIZED" || error.message === "FORBIDDEN")) {
      return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
    }
    const message = error instanceof Error ? error.message : "Impossible de préparer le paiement";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
