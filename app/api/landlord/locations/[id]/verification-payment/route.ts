import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { Role } from "@/lib/types";
import { requireStripe } from "@/lib/stripe";
import { getAppUrl } from "@/lib/app-url";
import { readVerificationFee, readVerificationPayment } from "@/lib/verification-fee";

async function ownedListing(request: NextRequest, listingId: string) {
  const user = await requireRole(request, Role.LANDLORD);
  const profile = await prisma.landlordProfile.findUnique({ where: { userId: user.id } });
  const listing = await prisma.listing.findFirst({
    where: { id: listingId, landlordId: profile?.id },
    include: { applications: { orderBy: { createdAt: "desc" }, take: 1 } },
  });
  return { user, listing, application: listing?.applications[0] ?? null };
}

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { user, listing, application } = await ownedListing(request, params.id);
    if (!listing || !application) {
      return NextResponse.json({ error: "Invitez d’abord un candidat" }, { status: 400 });
    }
    const fee = await readVerificationFee(listing.id);
    if (fee.amount <= 0 || fee.payer !== "landlord") {
      return NextResponse.json({ error: "Ces frais sont à la charge du candidat" }, { status: 400 });
    }
    const existing = await readVerificationPayment(application.id);
    if (existing) return NextResponse.json({ paid: true, amount: existing.amount });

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
              description: listing.title,
            },
          },
        },
      ],
      metadata: {
        kind: "verification-fee",
        applicationId: application.id,
        listingId: listing.id,
        userId: user.id,
        paidBy: "landlord",
        amount: String(fee.amount),
      },
      success_url: `${origin}/landlord/locations/${listing.id}?fee=verification&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/landlord/locations/${listing.id}?fee=cancel`,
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
