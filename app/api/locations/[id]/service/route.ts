import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";

type ServiceComment = {
  id: string;
  userId: string;
  role: string;
  body: string;
  createdAt: string;
};

async function canAccess(userId: string, role: string, listingId: string) {
  if (role === "LANDLORD") {
    const profile = await prisma.landlordProfile.findUnique({ where: { userId } });
    const listing = await prisma.listing.findFirst({ where: { id: listingId, landlordId: profile?.id } });
    return Boolean(listing);
  }
  const profile = await prisma.tenantProfile.findUnique({ where: { userId } });
  const application = await prisma.application.findFirst({
    where: { listingId, tenantId: profile?.id },
  });
  return Boolean(application);
}

function readMeta(raw: string | null) {
  try {
    return JSON.parse(raw || "{}") as {
      title?: string;
      details?: string;
      status?: string;
      photos?: string[];
      comments?: ServiceComment[];
      authorRole?: string;
    };
  } catch {
    return {};
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await requireAuth(request);
    if (!(await canAccess(user.id, user.role, params.id))) {
      return NextResponse.json({ error: "Logement introuvable" }, { status: 404 });
    }
    const body = await request.json();
    const title = typeof body.title === "string" ? body.title.trim() : "";
    const details = typeof body.details === "string" ? body.details.trim() : "";
    const photos = Array.isArray(body.photos)
      ? body.photos.filter((url: unknown) => typeof url === "string" && String(url).startsWith("http")).slice(0, 5)
      : [];
    if (!title) {
      return NextResponse.json({ error: "Décrivez l'appel" }, { status: 400 });
    }

    const created = await prisma.activityLog.create({
      data: {
        userId: user.id,
        action: "SERVICE_REQUEST",
        entity: "LISTING",
        entityId: params.id,
        metadata: JSON.stringify({
          title,
          details,
          photos,
          comments: [],
          status: "OPEN",
          authorRole: user.role,
        }),
      },
    });
    return NextResponse.json({ id: created.id });
  } catch (error) {
    if (error instanceof Error && error.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
    }
    return NextResponse.json({ error: "Impossible d'enregistrer l'appel" }, { status: 500 });
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await requireAuth(request);
    if (!(await canAccess(user.id, user.role, params.id))) {
      return NextResponse.json({ error: "Non autorisé" }, { status: 403 });
    }
    const body = await request.json();
    const record = await prisma.activityLog.findFirst({
      where: { id: body.id, entity: "LISTING", entityId: params.id, action: "SERVICE_REQUEST" },
    });
    if (!record) {
      return NextResponse.json({ error: "Appel introuvable" }, { status: 404 });
    }
    const current = readMeta(record.metadata);

    if (typeof body.comment === "string" && body.comment.trim()) {
      const comments = Array.isArray(current.comments) ? current.comments : [];
      if (comments.length >= 40) {
        return NextResponse.json({ error: "Trop de messages sur cette demande" }, { status: 400 });
      }
      comments.push({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        userId: user.id,
        role: user.role,
        body: body.comment.trim().slice(0, 1000),
        createdAt: new Date().toISOString(),
      });
      await prisma.activityLog.update({
        where: { id: record.id },
        data: { metadata: JSON.stringify({ ...current, comments }) },
      });
      return NextResponse.json({ ok: true });
    }

    if (user.role !== "LANDLORD") {
      return NextResponse.json({ error: "Seul le propriétaire peut changer le statut" }, { status: 403 });
    }
    await prisma.activityLog.update({
      where: { id: record.id },
      data: {
        metadata: JSON.stringify({
          ...current,
          status: body.status === "DONE" ? "DONE" : "OPEN",
        }),
      },
    });
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof Error && error.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
    }
    return NextResponse.json({ error: "Impossible de mettre à jour l'appel" }, { status: 500 });
  }
}
