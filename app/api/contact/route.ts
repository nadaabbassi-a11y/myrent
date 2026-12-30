import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { sendMail, supportInbox } from "@/lib/mail";

const schema = z.object({
  name: z.string().min(1).max(120),
  email: z.string().email(),
  subject: z.string().min(1).max(200),
  message: z.string().min(1).max(5000),
});

export async function POST(request: NextRequest) {
  try {
    const body = schema.parse(await request.json());
    const inbox = supportInbox();
    if (!inbox) {
      return NextResponse.json(
        { error: "Le formulaire de contact n’est pas encore branché. Consultez la FAQ." },
        { status: 503 }
      );
    }
    const text = `De : ${body.name} <${body.email}>\nSujet : ${body.subject}\n\n${body.message}`;
    const sent = await sendMail(
      inbox,
      `[MyRent] ${body.subject}`,
      text,
      `<p><strong>De :</strong> ${body.name} &lt;${body.email}&gt;</p><p><strong>Sujet :</strong> ${body.subject}</p><p>${body.message.replace(/\n/g, "<br/>")}</p>`
    );
    if (!sent.success) {
      return NextResponse.json({ error: "Impossible d’envoyer le message pour le moment." }, { status: 502 });
    }
    return NextResponse.json({ message: "Message envoyé. Nous vous répondrons dès que possible." });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: "Vérifiez les champs du formulaire." }, { status: 400 });
    }
    return NextResponse.json({ error: "Envoi impossible" }, { status: 500 });
  }
}
