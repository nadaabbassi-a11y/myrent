import { Resend } from "resend";

let resend: Resend | null = null;
if (process.env.RESEND_API_KEY) {
  resend = new Resend(process.env.RESEND_API_KEY);
}

async function sendWithBrevo(to: string, subject: string, html: string, text: string) {
  const apiKey = process.env.BREVO_API_KEY;
  if (!apiKey) return null;
  const fromEmail = process.env.BREVO_FROM_EMAIL || "noreply@myrent.app";
  const from = fromEmail.includes("<")
    ? fromEmail
    : `MyRent <${fromEmail.replace(/^MyRent\s+/i, "")}>`;
  const match = from.match(/^(.*)<([^>]+)>$/);
  const sender = match
    ? { name: match[1].trim() || "MyRent", email: match[2].trim() }
    : { name: "MyRent", email: from };

  const response = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: {
      accept: "application/json",
      "content-type": "application/json",
      "api-key": apiKey,
    },
    body: JSON.stringify({
      sender,
      to: [{ email: to }],
      subject,
      htmlContent: html,
      textContent: text,
    }),
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) return { success: false as const, error: body };
  return { success: true as const, provider: "brevo" as const };
}

export async function sendMail(to: string, subject: string, text: string, html?: string) {
  const bodyHtml = html || `<p>${text.replace(/\n/g, "<br/>")}</p>`;
  if (process.env.BREVO_API_KEY) {
    const brevo = await sendWithBrevo(to, subject, bodyHtml, text);
    if (brevo?.success) return brevo;
  }
  if (process.env.RESEND_API_KEY && resend) {
    const fromEmail = process.env.RESEND_FROM_EMAIL || "MyRent <onboarding@resend.dev>";
    const { error } = await resend.emails.send({
      from: fromEmail,
      to,
      subject,
      html: bodyHtml,
      text,
    });
    if (!error) return { success: true as const, provider: "resend" as const };
  }
  return { success: false as const, error: { message: "Aucun service courriel configuré" } };
}

export function supportInbox() {
  const from = process.env.BREVO_FROM_EMAIL || process.env.RESEND_FROM_EMAIL || "";
  const match = from.match(/<([^>]+)>/);
  if (match) return match[1].trim();
  if (from.includes("@") && !from.includes(" ")) return from.trim();
  return null;
}
