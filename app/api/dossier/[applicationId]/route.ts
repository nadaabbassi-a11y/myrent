import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { presentDossier } from "@/lib/share-dossier";

export async function GET(
  _request: NextRequest,
  { params }: { params: { applicationId: string } }
) {
  const application = await prisma.application.findUnique({
    where: { id: params.applicationId },
    include: { answers: true },
  });

  if (!application) {
    return NextResponse.json({ error: "Dossier introuvable" }, { status: 404 });
  }

  const answers: Record<string, unknown> = {};
  for (const answer of application.answers) {
    try {
      answers[answer.stepKey] = JSON.parse(answer.data);
    } catch {
      answers[answer.stepKey] = {};
    }
  }

  return NextResponse.json(presentDossier(answers));
}
