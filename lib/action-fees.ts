import type Stripe from "stripe";
import { prisma } from "@/lib/prisma";
import { requireStripe } from "@/lib/stripe";
import { getAppUrl } from "@/lib/app-url";
import { feeCentsForAction, feeDollarsLabel } from "@/lib/pricing-tiers";
import { writeVerificationPayment } from "@/lib/verification-fee";

export const ACTION_FEE_KIND = "myrent-action-fee";
export const VERIFICATION_FEE_KIND = "verification-fee";

export type ActionFee = "credit" | "lease";

function readMeta(raw: string | null) {
  try {
    return JSON.parse(raw || "{}") as { action?: string; pdfUrl?: string };
  } catch {
    return {};
  }
}

export async function actionFeePaid(applicationId: string, action: ActionFee) {
  const rows = await prisma.activityLog.findMany({
    where: { action: "ACTION_FEE_PAID", entity: "APPLICATION", entityId: applicationId },
    orderBy: { createdAt: "desc" },
    take: 20,
  });
  return rows.some((row) => readMeta(row.metadata).action === action);
}

async function finalizeLease(applicationId: string, pdfUrl: string) {
  const application = await prisma.application.findUnique({
    where: { id: applicationId },
    include: { lease: true, listing: true },
  });
  if (!application) return false;
  const now = new Date();
  const end = new Date(now);
  end.setFullYear(end.getFullYear() + 1);
  const data = {
    pdfUrl,
    status: "FINALIZED",
    finalizedAt: now,
    terms: "Formulaire obligatoire du Tribunal administratif du logement",
  };
  if (application.lease) {
    if (!application.lease.pdfUrl) {
      await prisma.lease.update({ where: { id: application.lease.id }, data });
    }
  } else {
    await prisma.lease.create({
      data: {
        applicationId,
        startDate: now,
        endDate: end,
        monthlyRent: application.listing.price,
        deposit: 0,
        ...data,
      },
    });
  }
  return true;
}

export async function settleVerificationFeeSession(session: Stripe.Checkout.Session) {
  if (session.metadata?.kind !== VERIFICATION_FEE_KIND) {
    return { ok: false as const, error: "Paiement inconnu" };
  }
  if (session.payment_status !== "paid") {
    return { ok: false as const, error: "Le paiement n’est pas terminé" };
  }
  const applicationId = session.metadata.applicationId;
  if (!applicationId) return { ok: false as const, error: "Dossier manquant" };
  const amount = Number(session.metadata.amount || (session.amount_total || 0) / 100);
  const paidBy = session.metadata.paidBy === "landlord" ? "landlord" : "tenant";
  const stripeId =
    typeof session.payment_intent === "string"
      ? session.payment_intent
      : session.payment_intent?.id || session.id;
  await writeVerificationPayment(applicationId, amount, stripeId, paidBy);
  return { ok: true as const, applicationId, amount, paidBy };
}

export async function settleCheckoutSession(session: Stripe.Checkout.Session) {
  if (session.metadata?.kind === VERIFICATION_FEE_KIND) {
    return settleVerificationFeeSession(session);
  }
  return settleActionFeeSession(session);
}

export async function settleActionFeeSession(session: Stripe.Checkout.Session) {
  if (session.metadata?.kind !== ACTION_FEE_KIND) {
    return { ok: false as const, error: "Paiement inconnu" };
  }
  if (session.payment_status !== "paid") {
    const expected = feeDollarsLabel(session.metadata?.action === "lease" ? "lease" : "credit");
    return { ok: false as const, error: `Le paiement de ${expected} n’est pas terminé` };
  }
  const action: ActionFee = session.metadata.action === "lease" ? "lease" : "credit";
  const applicationId = session.metadata.applicationId;
  if (!applicationId) return { ok: false as const, error: "Dossier manquant" };

  const already = await actionFeePaid(applicationId, action);
  if (!already) {
    await prisma.activityLog.create({
      data: {
        userId: session.metadata.userId || null,
        action: "ACTION_FEE_PAID",
        entity: "APPLICATION",
        entityId: applicationId,
        metadata: JSON.stringify({
          action,
          sessionId: session.id,
          amountCents: feeCentsForAction(action),
        }),
      },
    });
  }

  let leaseReady = false;
  if (action === "lease") {
    const pending = await prisma.activityLog.findFirst({
      where: { action: "LEASE_FEE_PENDING", entity: "APPLICATION", entityId: applicationId },
      orderBy: { createdAt: "desc" },
    });
    const pdfUrl = readMeta(pending?.metadata || null).pdfUrl;
    if (pdfUrl) leaseReady = await finalizeLease(applicationId, pdfUrl);
  }

  return { ok: true as const, action, applicationId, leaseReady };
}

export async function createActionCheckout(input: {
  action: ActionFee;
  applicationId: string;
  listingId: string;
  email: string;
  userId: string;
}) {
  if (input.action === "lease") {
    throw new Error("Les frais de création de bail ont été retirés");
  }
  const stripe = requireStripe();
  const origin = getAppUrl();
  const amount = feeCentsForAction("credit");
  const dollars = feeDollarsLabel("credit");
  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    customer_email: input.email,
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: "cad",
          unit_amount: amount,
          product_data: { name: "Enquête de crédit MyRent", description: dollars },
        },
      },
    ],
    metadata: {
      kind: ACTION_FEE_KIND,
      action: "credit",
      applicationId: input.applicationId,
      listingId: input.listingId,
      userId: input.userId,
    },
    success_url: `${origin}/landlord/locations/${input.listingId}?fee=credit&session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${origin}/landlord/locations/${input.listingId}?fee=cancel`,
  });
  return session.url;
}
