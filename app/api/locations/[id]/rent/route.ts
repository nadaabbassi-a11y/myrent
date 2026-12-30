import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { Role } from "@/lib/types";

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await requireRole(request, Role.TENANT);
    const body = await request.json().catch(() => ({}));
    const profile = await prisma.tenantProfile.findUnique({ where: { userId: user.id } });
    const application = await prisma.application.findFirst({
      where: { listingId: params.id, tenantId: profile?.id },
      include: { lease: true },
      orderBy: { createdAt: "desc" },
    });
    if (!application?.lease) {
      return NextResponse.json({ error: "Le loyer se paie une fois le bail enregistré" }, { status: 400 });
    }

    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const existing = await prisma.payment.findFirst({
      where: {
        leaseId: application.lease.id,
        type: "rent",
        dueDate: { gte: monthStart },
      },
      orderBy: { createdAt: "desc" },
    });
    const payment =
      existing ||
      (await prisma.payment.create({
        data: {
          leaseId: application.lease.id,
          userId: user.id,
          amount: application.lease.monthlyRent,
          type: "rent",
          status: "pending",
          dueDate: now,
        },
      }));

    if (body.action === "sent" && payment.status === "pending") {
      const updated = await prisma.payment.update({
        where: { id: payment.id },
        data: { status: "sent" },
      });
      return NextResponse.json({ amount: updated.amount, status: updated.status, paymentId: updated.id });
    }
    return NextResponse.json({ amount: payment.amount, status: payment.status, paymentId: payment.id });
  } catch (error) {
    if (error instanceof Error && (error.message === "UNAUTHORIZED" || error.message === "FORBIDDEN")) {
      return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
    }
    const message = error instanceof Error ? error.message : "Impossible de préparer le loyer";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
