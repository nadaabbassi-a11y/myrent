import { prisma } from "@/lib/prisma";
import { stripe } from "@/lib/stripe";

export const ACTIVE_LEASE_PRICE_CENTS = 300;
export const PLATFORM_FEE_KIND = "myrent-active-lease";

export async function activeOfficialLeases(landlordProfileId: string) {
  const now = new Date();
  return prisma.lease.findMany({
    where: {
      status: "FINALIZED",
      pdfUrl: { not: null },
      startDate: { lte: now },
      endDate: { gte: now },
      application: { listing: { landlordId: landlordProfileId } },
    },
    select: {
      id: true,
      application: { select: { listing: { select: { title: true } } } },
    },
  });
}

export async function findPlatformSubscription(email: string, landlordProfileId: string) {
  if (!stripe) return null;
  const customers = await stripe.customers.list({ email, limit: 10 });
  for (const customer of customers.data) {
    const subscriptions = await stripe.subscriptions.list({
      customer: customer.id,
      status: "all",
      limit: 20,
    });
    const match = subscriptions.data.find(
      (item) =>
        item.metadata?.kind === PLATFORM_FEE_KIND &&
        item.metadata?.landlordId === landlordProfileId &&
        ["active", "trialing", "past_due"].includes(item.status)
    );
    if (match) return match;
  }
  return null;
}
