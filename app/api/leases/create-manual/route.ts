import { NextResponse } from "next/server";

export async function POST() {
  return NextResponse.json(
    { error: "Créez le bail en déposant le PDF du TAL sur la fiche du logement." },
    { status: 410 }
  );
}
