import { NextRequest, NextResponse } from "next/server";
import { getAppUrl } from "@/lib/app-url";
import { createGoogleUser, startSessionForEmail } from "@/lib/google-account";
import {
  exchangeGoogleCode,
  readGoogleState,
  signGoogleProfile,
} from "@/lib/google-oauth";

export async function GET(request: NextRequest) {
  const appUrl = getAppUrl();
  const error = request.nextUrl.searchParams.get("error");
  const code = request.nextUrl.searchParams.get("code");
  const stateToken = request.nextUrl.searchParams.get("state") || "";
  const state = readGoogleState(stateToken);
  const back = state?.intent === "signup" ? "/auth/signup" : "/auth/signin";

  if (error || !code || !state) {
    return NextResponse.redirect(new URL(`${back}?error=google_denied`, appUrl));
  }

  const profile = await exchangeGoogleCode(code);
  if (!profile) {
    return NextResponse.redirect(new URL(`${back}?error=google_failed`, appUrl));
  }

  const existing = await startSessionForEmail(profile.email, appUrl);
  if (existing) return existing;

  if (state.intent === "signup" && state.role) {
    return createGoogleUser(profile, state.role, appUrl);
  }

  const response = NextResponse.redirect(new URL("/auth/signup?google=1", appUrl));
  const isProduction = process.env.NODE_ENV === "production" || process.env.VERCEL === "1";
  response.cookies.set("google-signup", signGoogleProfile(profile), {
    httpOnly: true,
    secure: isProduction,
    sameSite: "lax",
    maxAge: 60 * 15,
    path: "/",
  });
  return response;
}
