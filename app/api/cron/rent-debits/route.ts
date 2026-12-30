import { NextRequest, NextResponse } from "next/server";
import { runRentDebitCron } from "@/lib/rent-debit-cron";

export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  try {
    const result = await runRentDebitCron();
    return NextResponse.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Impossible de synchroniser les loyers";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
