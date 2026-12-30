import { NextRequest, NextResponse } from "next/server";
import { getAppUrl } from "@/lib/app-url";
import { createGoogleUser, startSessionForEmail } from "@/lib/google-account";
import { readGoogleProfile, type GoogleRole } from "@/lib/google-oauth";

export async function GET(request: NextRequest) {
  const appUrl = getAppUrl();
  const roleParam = request.nextUrl.searchParams.get("role");
  const role: GoogleRole | null =
    roleParam === "LANDLORD" || roleParam === "TENANT" ? roleParam : null;
  const profile = readGoogleProfile(request.cookies.get("google-signup")?.value || "");

  if (!profile || !role) {
    return NextResponse.redirect(new URL("/auth/signup?error=google_failed", appUrl));
  }

  const existing = await startSessionForEmail(profile.email, appUrl);
  if (existing) return existing;

  return createGoogleUser(profile, role, appUrl);
}
