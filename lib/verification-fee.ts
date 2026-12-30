import { prisma } from "@/lib/prisma";

export type FeePayer = "landlord" | "tenant";

export async function readVerificationFee(listingId: string): Promise<{ amount: number; payer: FeePayer }> {
  const entry = await prisma.activityLog.findFirst({
    where: { entity: "LISTING", entityId: listingId, action: "VERIFICATION_FEE" },
    orderBy: { createdAt: "desc" },
  });
  if (!entry?.metadata) return { amount: 0, payer: "tenant" };
  try {
    const parsed = JSON.parse(entry.metadata) as { amount?: number; payer?: string };
    const amount = Number(parsed.amount);
    const payer: FeePayer = parsed.payer === "landlord" ? "landlord" : "tenant";
    if (!Number.isFinite(amount) || amount <= 0) return { amount: 0, payer };
    return { amount: Math.round(amount * 100) / 100, payer };
  } catch {
    return { amount: 0, payer: "tenant" };
  }
}

export async function writeVerificationPayment(
  applicationId: string,
  amount: number,
  stripeId: string,
  paidBy: FeePayer
) {
  const data = JSON.stringify({
    paid: true,
    amount,
    stripeId,
    paidBy,
    paidAt: new Date().toISOString(),
  });
  await prisma.applicationAnswer.upsert({
    where: { applicationId_stepKey: { applicationId, stepKey: "verificationFee" } },
    create: { applicationId, stepKey: "verificationFee", data },
    update: { data },
  });
}

export async function readVerificationPayment(applicationId: string) {
  const answer = await prisma.applicationAnswer.findUnique({
    where: { applicationId_stepKey: { applicationId, stepKey: "verificationFee" } },
  });
  if (!answer) return null;
  try {
    const data = JSON.parse(answer.data) as { paid?: boolean; amount?: number; stripeId?: string };
    if (!data.paid) return null;
    return data;
  } catch {
    return null;
  }
}
