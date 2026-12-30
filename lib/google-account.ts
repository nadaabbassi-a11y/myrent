import bcrypt from "bcryptjs";
import { randomBytes } from "crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createToken } from "@/lib/auth";
import type { GoogleProfile, GoogleRole } from "@/lib/google-oauth";

function withSession(response: NextResponse, token: string) {
  const isProduction = process.env.NODE_ENV === "production" || process.env.VERCEL === "1";
  response.cookies.set("session-token", token, {
    httpOnly: true,
    secure: isProduction,
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 7,
    path: "/",
  });
  response.cookies.set("google-signup", "", { httpOnly: true, path: "/", maxAge: 0 });
  return response;
}

export async function startSessionForEmail(email: string, destination: string) {
  const user = await prisma.user.findUnique({
    where: { email },
    select: { id: true, email: true, role: true },
  });
  if (!user) return null;
  const token = await createToken({
    userId: user.id,
    email: user.email,
    role: user.role as GoogleRole,
  });
  const home = user.role === "TENANT" ? "/tenant" : "/landlord";
  return withSession(NextResponse.redirect(new URL(home, destination)), token);
}

export async function createGoogleUser(profile: GoogleProfile, role: GoogleRole, destination: string) {
  const passwordHash = await bcrypt.hash(randomBytes(32).toString("hex"), 10);
  const user = await prisma.user.create({
    data: {
      email: profile.email,
      name: profile.name,
      passwordHash,
      role,
      image: profile.picture,
      emailVerified: new Date(),
    },
  });

  if (role === "TENANT") {
    await prisma.tenantProfile.create({ data: { userId: user.id } });
  } else {
    await prisma.landlordProfile.create({ data: { userId: user.id } });
  }

  const token = await createToken({
    userId: user.id,
    email: user.email,
    role,
  });
  const home = role === "TENANT" ? "/tenant" : "/landlord";
  return withSession(NextResponse.redirect(new URL(home, destination)), token);
}
