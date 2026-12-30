import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Role } from "@/lib/types";
import { getAppUrl } from "@/lib/app-url";
import { requireStripe, stripe as stripeClient } from "@/lib/stripe";
import {
  PLATFORM_FEE_KIND,
  activeOfficialLeases,
  findPlatformSubscription,
} from "@/lib/platform-fee";
import { monthlyPriceForProperties } from "@/lib/pricing-tiers";
import type Stripe from "stripe";

async function syncSubscription(
  stripe: Stripe,
  subscription: Stripe.Subscription,
  price: { properties: number; unitCents: number }
) {
  if (price.properties === 0) {
    await stripe.subscriptions.cancel(subscription.id);
    return false;
  }
  const item = subscription.items.data[0];
  if (!item) return true;
  if (item.price.unit_amount === price.unitCents && item.quantity === price.properties) return true;
  const product = typeof item.price.product === "string" ? item.price.product : item.price.product.id;
  const nextPrice = item.price.unit_amount === price.unitCents
    ? item.price.id
    : (await stripe.prices.create({
        currency: "cad",
        unit_amount: price.unitCents,
        recurring: { interval: "month" },
        product,
      })).id;
  await stripe.subscriptionItems.update(item.id, {
    price: nextPrice,
    quantity: price.properties,
    proration_behavior: "none",
  });
  return true;
}

async function landlordContext(request: NextRequest) {
  const user = await requireRole(request, Role.LANDLORD);
  const profile = await prisma.landlordProfile.findUnique({ where: { userId: user.id } });
  if (!profile) {
    return null;
  }
  return { user, profile };
}

export async function GET(request: NextRequest) {
  try {
    const context = await landlordContext(request);
    if (!context) {
      return NextResponse.json({ error: "Profil propriétaire introuvable" }, { status: 404 });
    }
    const leases = await activeOfficialLeases(context.profile.id);
    const activeUnits = leases.length;
    const price = monthlyPriceForProperties(activeUnits);
    let subscribed = false;
    let stripeReady = Boolean(stripeClient);

    try {
      const subscription = stripeReady
        ? await findPlatformSubscription(context.user.email, context.profile.id)
        : null;
      if (subscription) {
        subscribed = await syncSubscription(requireStripe(), subscription, price);
      }
    } catch (error) {
      if (error instanceof Error && error.message.includes("STRIPE_SECRET_KEY")) {
        stripeReady = false;
      } else {
        throw error;
      }
    }

    return NextResponse.json({
      activeUnits,
      propertyCount: await prisma.listing.count({ where: { landlordId: context.profile.id } }),
      monthlyDollars: price.totalCents / 100,
      unitDollars: price.unitCents / 100,
      tier: price.unitCents === 0 ? "0 $" : `${(price.unitCents / 100).toFixed(2)} $`,
      subscribed,
      stripeReady,
    });
  } catch (error) {
    if (error instanceof Error && (error.message === "UNAUTHORIZED" || error.message === "FORBIDDEN")) {
      return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
    }
    const message = error instanceof Error ? error.message : "Impossible de lire le forfait";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const context = await landlordContext(request);
    if (!context) {
      return NextResponse.json({ error: "Profil propriétaire introuvable" }, { status: 404 });
    }
    const leases = await activeOfficialLeases(context.profile.id);
    const activeUnits = leases.length;
    const price = monthlyPriceForProperties(activeUnits);
    if (price.totalCents === 0) {
      return NextResponse.json(
        { error: "Rien à payer tant qu’aucun bail officiel n’est en vigueur" },
        { status: 400 }
      );
    }

    let stripe;
    try {
      stripe = requireStripe();
    } catch {
      return NextResponse.json({ error: "Le prélèvement par carte n’est pas encore branché" }, { status: 503 });
    }

    const existing = await findPlatformSubscription(context.user.email, context.profile.id);
    if (existing) {
      await syncSubscription(stripe, existing, price);
      return NextResponse.json({ subscribed: true });
    }

    const origin = getAppUrl();
    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      customer_email: context.user.email,
      line_items: [
        {
          quantity: activeUnits,
          price_data: {
            currency: "cad",
            unit_amount: price.unitCents,
            recurring: { interval: "month" },
            product_data: {
              name: "Bail actif MyRent",
              description: `${(price.unitCents / 100).toFixed(2)} $ par bail officiel en vigueur, par mois`,
            },
          },
        },
      ],
      metadata: { kind: PLATFORM_FEE_KIND, landlordId: context.profile.id },
      subscription_data: {
        metadata: { kind: PLATFORM_FEE_KIND, landlordId: context.profile.id },
      },
      success_url: `${origin}/landlord?billing=ok`,
      cancel_url: `${origin}/landlord?billing=cancel`,
    });

    return NextResponse.json({ url: session.url });
  } catch (error) {
    if (error instanceof Error && (error.message === "UNAUTHORIZED" || error.message === "FORBIDDEN")) {
      return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
    }
    const message = error instanceof Error ? error.message : "Impossible d’ouvrir le paiement";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
