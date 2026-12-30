import jwt from "jsonwebtoken";
import { getAppUrl } from "@/lib/app-url";

export type GoogleRole = "TENANT" | "LANDLORD";

type GoogleState = {
  intent: "signin" | "signup";
  role?: GoogleRole;
};

export type GoogleProfile = {
  email: string;
  name: string;
  picture?: string;
};

function jwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error("JWT_SECRET manquant");
  return secret;
}

export function googleRedirectUri() {
  return `${getAppUrl()}/api/auth/google/callback`;
}

export function googleConfigured() {
  return Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
}

export function signGoogleState(state: GoogleState) {
  return jwt.sign(state, jwtSecret(), { expiresIn: "10m" });
}

export function readGoogleState(token: string): GoogleState | null {
  try {
    const decoded = jwt.verify(token, jwtSecret()) as GoogleState;
    if (decoded.intent !== "signin" && decoded.intent !== "signup") return null;
    return decoded;
  } catch {
    return null;
  }
}

export function signGoogleProfile(profile: GoogleProfile) {
  return jwt.sign(profile, jwtSecret(), { expiresIn: "15m" });
}

export function readGoogleProfile(token: string): GoogleProfile | null {
  try {
    const decoded = jwt.verify(token, jwtSecret()) as GoogleProfile;
    if (!decoded.email) return null;
    return decoded;
  } catch {
    return null;
  }
}

export function googleAuthUrl(state: string) {
  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.searchParams.set("client_id", process.env.GOOGLE_CLIENT_ID || "");
  url.searchParams.set("redirect_uri", googleRedirectUri());
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", "openid email profile");
  url.searchParams.set("state", state);
  url.searchParams.set("prompt", "select_account");
  return url;
}

export async function exchangeGoogleCode(code: string): Promise<GoogleProfile | null> {
  const body = new URLSearchParams({
    code,
    client_id: process.env.GOOGLE_CLIENT_ID || "",
    client_secret: process.env.GOOGLE_CLIENT_SECRET || "",
    redirect_uri: googleRedirectUri(),
    grant_type: "authorization_code",
  });

  const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body,
  });
  if (!tokenResponse.ok) return null;
  const token = (await tokenResponse.json()) as { access_token?: string };
  if (!token.access_token) return null;

  const profileResponse = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
    headers: { authorization: `Bearer ${token.access_token}` },
  });
  if (!profileResponse.ok) return null;
  const profile = (await profileResponse.json()) as {
    email?: string;
    email_verified?: boolean;
    name?: string;
    picture?: string;
  };
  if (!profile.email || profile.email_verified === false) return null;

  return {
    email: profile.email.trim().toLowerCase(),
    name: profile.name?.trim() || profile.email.split("@")[0],
    picture: profile.picture,
  };
}
