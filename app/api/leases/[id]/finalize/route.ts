import { NextResponse } from "next/server";

export async function POST() {
  return NextResponse.json(
    { error: "Le bail officiel est le PDF du TAL. Déposez-le sur la fiche du logement." },
    { status: 410 }
  );
}
