import { prisma } from "@/lib/prisma";
import { rotessaReady, rotessaSchedule, type RotessaTransaction } from "@/lib/rotessa";

type MandateMeta = {
  customerId?: string | number;
  scheduleId?: string | number;
  amount?: number;
};

function monthBounds(now: Date) {
  const start = new Date(now.getFullYear(), now.getMonth(), 1);
  const end = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  return { start, end };
}

function parseMeta(raw: string | null): MandateMeta {
  if (!raw) return {};
  try {
    return JSON.parse(raw) as MandateMeta;
  } catch {
    return {};
  }
}

function paymentStatusFromRotessa(status?: string) {
  const value = (status || "").toLowerCase();
  if (value === "approved") return "paid";
  if (value === "pending" || value === "future") return "processing";
  if (value === "declined" || value === "chargeback") return "failed";
  return null;
}

function transactionMonth(tx: RotessaTransaction) {
  if (!tx.process_date) return null;
  const date = new Date(`${tx.process_date}T12:00:00`);
  if (Number.isNaN(date.getTime())) return null;
  return { year: date.getFullYear(), month: date.getMonth(), date };
}

async function ensureMonthlyRentPayments(now: Date) {
  const { start, end } = monthBounds(now);
  const leases = await prisma.lease.findMany({
    where: {
      status: "FINALIZED",
      pdfUrl: { not: null },
      startDate: { lte: now },
      endDate: { gte: start },
    },
    include: {
      application: {
        include: {
          tenant: { include: { user: { select: { id: true } } } },
        },
      },
    },
  });

  let created = 0;
  for (const lease of leases) {
    const existing = await prisma.payment.findFirst({
      where: {
        leaseId: lease.id,
        type: "rent",
        dueDate: { gte: start, lt: end },
      },
    });
    if (existing) continue;
    await prisma.payment.create({
      data: {
        leaseId: lease.id,
        userId: lease.application.tenant.user.id,
        amount: lease.monthlyRent,
        type: "rent",
        status: "pending",
        dueDate: start,
      },
    });
    created += 1;
  }
  return created;
}

async function syncRotessaMandates() {
  const logs = await prisma.activityLog.findMany({
    where: { action: "RENT_MANDATE", entity: "LISTING" },
    orderBy: { createdAt: "desc" },
  });

  const latestByListing = new Map<string, (typeof logs)[number]>();
  for (const log of logs) {
    if (!log.entityId || latestByListing.has(log.entityId)) continue;
    latestByListing.set(log.entityId, log);
  }

  let synced = 0;
  let paid = 0;
  let failed = 0;

  for (const [listingId, log] of Array.from(latestByListing.entries())) {
    const meta = parseMeta(log.metadata);
    if (!meta.scheduleId) continue;

    const application = await prisma.application.findFirst({
      where: { listingId },
      include: { lease: true, tenant: { include: { user: { select: { id: true } } } } },
      orderBy: { createdAt: "desc" },
    });
    if (!application?.lease) continue;

    const schedule = await rotessaSchedule(meta.scheduleId);
    const transactions = schedule?.financial_transactions ?? [];
    for (const tx of transactions) {
      const month = transactionMonth(tx);
      const nextStatus = paymentStatusFromRotessa(tx.status);
      if (!month || !nextStatus) continue;

      const start = new Date(month.year, month.month, 1);
      const end = new Date(month.year, month.month + 1, 1);
      const existing = await prisma.payment.findFirst({
        where: {
          leaseId: application.lease.id,
          type: "rent",
          dueDate: { gte: start, lt: end },
        },
      });

      const amount = Number(tx.amount ?? application.lease.monthlyRent);
      if (!existing) {
        await prisma.payment.create({
          data: {
            leaseId: application.lease.id,
            userId: application.tenant.user.id,
            amount,
            type: "rent",
            status: nextStatus,
            dueDate: start,
            paidAt: nextStatus === "paid" ? month.date : null,
            stripeId: tx.id ? `rotessa:${tx.id}` : null,
          },
        });
      } else if (existing.status !== "paid" || nextStatus === "failed") {
        await prisma.payment.update({
          where: { id: existing.id },
          data: {
            status: nextStatus,
            paidAt: nextStatus === "paid" ? existing.paidAt ?? month.date : existing.paidAt,
            stripeId: tx.id ? `rotessa:${tx.id}` : existing.stripeId,
          },
        });
      } else {
        continue;
      }

      synced += 1;
      if (nextStatus === "paid") paid += 1;
      if (nextStatus === "failed") failed += 1;
    }
  }

  return { synced, paid, failed, mandates: latestByListing.size };
}

export async function runRentDebitCron(now = new Date()) {
  const created = await ensureMonthlyRentPayments(now);
  if (!rotessaReady()) {
    return {
      created,
      synced: 0,
      paid: 0,
      failed: 0,
      mandates: 0,
      rotessa: false,
    };
  }

  const rotessa = await syncRotessaMandates();
  return {
    created,
    ...rotessa,
    rotessa: true,
  };
}
