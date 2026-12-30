import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import jwt from "jsonwebtoken";
import { prisma } from "@/lib/prisma";
import { getAppUrl } from "@/lib/app-url";
import { sendMail } from "@/lib/mail";

const schema = z.object({
  email: z.string().email(),
});

export async function POST(request: NextRequest) {
  try {
    const { email } = schema.parse(await request.json());
    const normalized = email.trim().toLowerCase();
    const user = await prisma.user.findUnique({
      where: { email: normalized },
      select: { id: true, email: true, name: true },
    });

    // Toujours le même message pour ne pas révéler si le compte existe.
    const ok = NextResponse.json({
      message: "Si un compte existe pour cette adresse, un courriel de réinitialisation a été envoyé.",
    });

    if (!user || !process.env.JWT_SECRET) return ok;

    const token = jwt.sign(
      { userId: user.id, email: user.email, purpose: "password-reset" },
      process.env.JWT_SECRET,
      { expiresIn: "1h" }
    );
    const link = `${getAppUrl()}/auth/reset-password?token=${encodeURIComponent(token)}`;
    const text = `Bonjour${user.name ? ` ${user.name}` : ""},\n\nPour choisir un nouveau mot de passe MyRent, ouvrez ce lien (valide une heure) :\n${link}\n\nSi vous n’avez pas demandé cette réinitialisation, ignorez ce message.`;
    await sendMail(user.email, "Réinitialiser votre mot de passe MyRent", text);
    return ok;
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: "Adresse courriel invalide" }, { status: 400 });
    }
    return NextResponse.json({ error: "Impossible d’envoyer le courriel" }, { status: 500 });
  }
}
