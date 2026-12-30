import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";

const schema = z.object({
  token: z.string().min(10),
  password: z.string().min(6, "Le mot de passe doit contenir au moins 6 caractères"),
});

export async function POST(request: NextRequest) {
  try {
    if (!process.env.JWT_SECRET) {
      return NextResponse.json({ error: "Configuration serveur incomplète" }, { status: 500 });
    }
    const { token, password } = schema.parse(await request.json());
    let payload: { userId?: string; purpose?: string };
    try {
      payload = jwt.verify(token, process.env.JWT_SECRET) as {
        userId?: string;
        purpose?: string;
      };
    } catch {
      return NextResponse.json({ error: "Lien expiré ou invalide" }, { status: 400 });
    }
    if (payload.purpose !== "password-reset" || !payload.userId) {
      return NextResponse.json({ error: "Lien invalide" }, { status: 400 });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    await prisma.user.update({
      where: { id: payload.userId },
      data: { passwordHash },
    });

    return NextResponse.json({ message: "Mot de passe mis à jour." });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.errors[0]?.message || "Données invalides" }, { status: 400 });
    }
    return NextResponse.json({ error: "Impossible de mettre à jour le mot de passe" }, { status: 500 });
  }
}
