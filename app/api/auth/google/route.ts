import { NextRequest, NextResponse } from "next/server";
import { getAppUrl } from "@/lib/app-url";
import { googleAuthUrl, googleConfigured, signGoogleState, type GoogleRole } from "@/lib/google-oauth";

export async function GET(request: NextRequest) {
  const intent = request.nextUrl.searchParams.get("intent") === "signup" ? "signup" : "signin";
  const roleParam = request.nextUrl.searchParams.get("role");
  const role: GoogleRole | undefined =
    roleParam === "LANDLORD" || roleParam === "TENANT" ? roleParam : undefined;
  const back = intent === "signup" ? "/auth/signup" : "/auth/signin";

  if (!googleConfigured() || !process.env.JWT_SECRET) {
    return NextResponse.redirect(new URL(`${back}?error=google_config`, getAppUrl()));
  }

  const state = signGoogleState({ intent, role });
  return NextResponse.redirect(googleAuthUrl(state));
}
