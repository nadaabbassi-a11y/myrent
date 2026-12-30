import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Role } from "@/lib/types";
import { z } from "zod";
import { buildPipeline } from "@/lib/location-pipeline";

const createLocationSchema = z.object({
  address: z.string().min(3, "L'adresse est requise"),
  city: z.string().min(2, "La ville est requise"),
  postalCode: z.string().optional(),
  rent: z.number().positive("Le loyer doit être positif"),
  bedrooms: z.number().int().min(0).optional().default(2),
  bathrooms: z.number().int().min(1).optional().default(1),
  deposit: z.number().min(0).optional(),
});

function firstImage(raw: string | null) {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && typeof parsed[0] === "string") return parsed[0];
  } catch {
    if (raw.startsWith("http") || raw.startsWith("/")) return raw;
  }
  return null;
}

function serializeLocation(listing: {
  id: string;
  title: string;
  address: string | null;
  city: string;
  postalCode: string | null;
  price: number;
  bedrooms: number;
  bathrooms: number;
  deposit: number;
  images: string | null;
  applications: Array<{
    id: string;
    status: string;
    createdAt: Date;
    steps: { stepKey: string; isComplete: boolean }[];
    consents: { type: string }[];
    creditCheck: { status: string } | null;
    lease: { id: string; status: string; pdfUrl: string | null; monthlyRent: number } | null;
    payments: { id: string; amount: number; status: string; type: string; dueDate: Date | null; paidAt: Date | null }[];
    tenant: { user: { name: string | null; email: string } };
  }>;
}) {
  const application = listing.applications[0] ?? null;
  const now = new Date();
  const receivedThisMonth = (application?.payments ?? [])
    .filter((payment) => {
      if (payment.type !== "rent" || payment.status !== "paid") return false;
      const date = payment.paidAt || payment.dueDate;
      return Boolean(date && date.getFullYear() === now.getFullYear() && date.getMonth() === now.getMonth());
    })
    .reduce((sum, payment) => sum + payment.amount, 0);
  const leaseActive = application?.lease?.status === "FINALIZED" && Boolean(application.lease.pdfUrl);
  return {
    id: listing.id,
    title: listing.title,
    address: listing.address,
    city: listing.city,
    postalCode: listing.postalCode,
    rent: listing.price,
    bedrooms: listing.bedrooms,
    bathrooms: listing.bathrooms,
    deposit: listing.deposit,
    image: firstImage(listing.images),
    tenant: application
      ? {
          name: application.tenant.user.name,
          email: application.tenant.user.email,
        }
      : null,
    applicationId: application?.id ?? null,
    applicationStatus: application?.status ?? null,
    pipeline: buildPipeline({ application }),
    leaseActive,
    expectedThisMonth: leaseActive ? listing.price : 0,
    receivedThisMonth,
  };
}

export async function GET(request: NextRequest) {
  try {
    const user = await requireRole(request, Role.LANDLORD);
    const profile = await prisma.landlordProfile.findUnique({
      where: { userId: user.id },
    });

    if (!profile) {
      return NextResponse.json({ locations: [] });
    }

    const listings = await prisma.listing.findMany({
      where: { landlordId: profile.id },
      orderBy: { createdAt: "desc" },
      include: {
        applications: {
          orderBy: { createdAt: "desc" },
          take: 1,
          include: {
            steps: true,
            consents: true,
            creditCheck: true,
            lease: { include: { payments: { select: { id: true, amount: true, status: true, type: true, dueDate: true, paidAt: true } } } },
            tenant: { include: { user: { select: { name: true, email: true } } } },
          },
        },
      },
    });
    const listingIds = listings.map((listing) => listing.id);
    const [pendingVisits, serviceLogs] = listingIds.length
      ? await Promise.all([
          prisma.visitRequest.count({
            where: { status: "pending", listingId: { in: listingIds } },
          }),
          prisma.activityLog.findMany({
            where: { entity: "LISTING", action: "SERVICE_REQUEST", entityId: { in: listingIds } },
            orderBy: { createdAt: "desc" },
            take: 40,
          }),
        ])
      : [0, []];
    const openRequests = serviceLogs.filter((log) => {
      try {
        return JSON.parse(log.metadata || "{}").status !== "DONE";
      } catch {
        return true;
      }
    }).length;
    const recentPayments = listings.flatMap((listing) =>
      (listing.applications[0]?.lease?.payments ?? [])
        .filter((payment) => payment.type === "rent")
        .map((payment) => ({
          id: payment.id,
          title: listing.title,
          amount: payment.amount,
          status: payment.status,
          at: (payment.paidAt || payment.dueDate)?.toISOString() || null,
        }))
    )
      .sort((a, b) => (b.at || "").localeCompare(a.at || ""))
      .slice(0, 6);

    const now = new Date();
    const months = Array.from({ length: 6 }, (_, index) => {
      const date = new Date(now.getFullYear(), now.getMonth() - (5 - index), 1);
      return {
        label: date.toLocaleDateString("fr-CA", { month: "short" }).replace(".", ""),
        year: date.getFullYear(),
        month: date.getMonth(),
        amount: 0,
      };
    });
    for (const listing of listings) {
      for (const payment of listing.applications[0]?.lease?.payments ?? []) {
        if (payment.type !== "rent" || payment.status !== "paid") continue;
        const date = payment.paidAt || payment.dueDate;
        if (!date) continue;
        const bucket = months.find((item) => item.year === date.getFullYear() && item.month === date.getMonth());
        if (bucket) bucket.amount += payment.amount;
      }
    }
    const requests = serviceLogs.slice(0, 4).map((log) => {
      let title = "Demande d’entretien";
      try {
        const meta = JSON.parse(log.metadata || "{}");
        if (typeof meta.title === "string" && meta.title) title = meta.title;
      } catch {
        title = "Demande d’entretien";
      }
      const listing = listings.find((item) => item.id === log.entityId);
      return {
        id: log.id,
        title,
        detail: listing?.address || listing?.title || "Logement",
        href: `/landlord/locations/${log.entityId}`,
      };
    });

    return NextResponse.json({
      overview: {
        pendingVisits,
        openRequests,
        recentPayments,
        months: months.map(({ label, amount }) => ({ label, amount })),
        requests,
      },
      locations: listings.map((listing) =>
        serializeLocation({
          ...listing,
          applications: listing.applications.map((app) => ({
            ...app,
            payments: app.lease?.payments ?? [],
            lease: app.lease,
          })),
        })
      ),
    });
  } catch (error) {
    if (error instanceof Error && "statusCode" in error) {
      return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
    }
    console.error("[locations GET]", error);
    return NextResponse.json({ error: "Impossible de charger les locations" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await requireRole(request, Role.LANDLORD);
    const body = createLocationSchema.parse(await request.json());

    let profile = await prisma.landlordProfile.findUnique({
      where: { userId: user.id },
    });

    if (!profile) {
      profile = await prisma.landlordProfile.create({
        data: { userId: user.id },
      });
    }

    const title = `${body.bedrooms === 0 ? "Studio" : `${body.bedrooms} 1/2`} · ${body.city}`;
    const listing = await prisma.listing.create({
      data: {
        title,
        description: `Logement situé au ${body.address}, ${body.city}.`,
        price: body.rent,
        city: body.city,
        address: body.address,
        postalCode: body.postalCode || null,
        bedrooms: body.bedrooms,
        bathrooms: body.bathrooms,
        deposit: body.deposit ?? body.rent,
        landlordId: profile.id,
        status: "active",
      },
    });

    return NextResponse.json({
      location: {
        id: listing.id,
        title: listing.title,
        address: listing.address,
        city: listing.city,
        rent: listing.price,
      },
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.errors[0]?.message || "Données invalides" }, { status: 400 });
    }
    if (error instanceof Error && "statusCode" in error) {
      return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
    }
    console.error("[locations POST]", error);
    return NextResponse.json({ error: "Impossible de créer le logement" }, { status: 500 });
  }
}
