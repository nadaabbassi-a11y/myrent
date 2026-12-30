import { prisma } from "@/lib/prisma";
import { debitQuote } from "@/lib/rent-debit-quote";

export { debitQuote };

export function mandateFrom(intent: object) {
  if (!("mandate" in intent)) return null;
  const mandate = (intent as { mandate?: string | { id?: string } | null }).mandate;
  if (!mandate) return null;
  return typeof mandate === "string" ? mandate : mandate.id || null;
}

export async function readConnectAccount(landlordProfileId: string) {
  const log = await prisma.activityLog.findFirst({
    where: { entity: "LANDLORD", entityId: landlordProfileId, action: "STRIPE_CONNECT" },
    orderBy: { createdAt: "desc" },
  });
  if (!log?.metadata) return null;
  try {
    const parsed = JSON.parse(log.metadata) as { accountId?: string };
    return parsed.accountId || null;
  } catch {
    return null;
  }
}

export async function readRentMandate(listingId: string) {
  const log = await prisma.activityLog.findFirst({
    where: { entity: "LISTING", entityId: listingId, action: "RENT_MANDATE" },
    orderBy: { createdAt: "desc" },
  });
  if (!log?.metadata) return null;
  try {
    const parsed = JSON.parse(log.metadata) as {
      customerId?: string;
      paymentMethodId?: string;
      mandateId?: string;
    };
    if (!parsed.customerId || !parsed.paymentMethodId) return null;
    return parsed;
  } catch {
    return null;
  }
}
