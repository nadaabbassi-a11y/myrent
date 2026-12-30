import { Resend } from "resend";
import sgMail from "@sendgrid/mail";
import crypto from "crypto";
import { getAppUrl } from "@/lib/app-url";

let resend: Resend | null = null;
try {
  if (process.env.RESEND_API_KEY) {
    resend = new Resend(process.env.RESEND_API_KEY);
  }
} catch (error) {
  console.warn("Impossible d'initialiser Resend:", error);
}

export interface InvitationEmailProps {
  email: string;
  landlordName: string | null;
  listingTitle: string;
  listingAddress?: string | null;
  listingCity?: string | null;
  listingRent?: number | null;
  invitationToken?: string;
  applicationId?: string;
  invitationUrl?: string;
}

function formatRent(rent?: number | null) {
  if (typeof rent !== "number" || Number.isNaN(rent)) return null;
  return `${new Intl.NumberFormat("fr-CA").format(rent)} $ / mois`;
}

function invitationCopy({
  email,
  landlordName,
  listingTitle,
  listingAddress,
  listingCity,
  listingRent,
  invitationUrl,
}: InvitationEmailProps & { invitationUrl: string }) {
  const who = landlordName || "Un propriétaire";
  const location = [listingAddress, listingCity].filter(Boolean).join(", ");
  const rent = formatRent(listingRent);
  const details = [
    listingTitle,
    location || null,
    rent,
  ].filter(Boolean) as string[];

  const text = [
    `${who} vous invite à postuler pour un logement sur MyRent.`,
    "",
    ...details,
    "",
    "Ouvrez le dossier et postulez ici :",
    invitationUrl,
    "",
    "Ce lien est valable 14 jours.",
    `Envoyé à ${email}`,
  ].join("\n");

  const detailHtml = details
    .map(
      (line, index) =>
        `<p style="margin: ${index === 0 ? "0 0 8px" : "0 0 4px"}; font-size: ${index === 0 ? "22px" : "15px"}; color: ${index === 0 ? "#171717" : "#525252"};">${line}</p>`
    )
    .join("");

  const html = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Invitation MyRent</title>
      </head>
      <body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Helvetica Neue', Helvetica, Arial, sans-serif; background-color: #f5f5f4;">
        <table role="presentation" style="width: 100%; border-collapse: collapse;">
          <tr>
            <td style="padding: 40px 20px;">
              <table role="presentation" style="max-width: 560px; margin: 0 auto; background-color: #ffffff;">
                <tr>
                  <td style="padding: 36px 32px 16px; color: #171717; font-size: 28px; font-weight: 300;">
                    MyRent.
                  </td>
                </tr>
                <tr>
                  <td style="padding: 0 32px 32px; color: #404040; font-size: 16px; line-height: 1.6; font-weight: 300;">
                    <p><strong>${who}</strong> vous invite à postuler pour :</p>
                    ${detailHtml}
                    <p style="margin: 28px 0 12px;">
                      <a href="${invitationUrl}" style="display: inline-block; padding: 14px 28px; background: #171717; color: #ffffff; text-decoration: none; border-radius: 999px;">
                        Postuler
                      </a>
                    </p>
                    <p style="color: #737373; font-size: 14px;">Le bouton ouvre votre dossier de candidature. Le lien est valable 14 jours.</p>
                    <p style="color: #a3a3a3; font-size: 12px; word-break: break-all;">${invitationUrl}</p>
                    <p style="color: #a3a3a3; font-size: 12px;">Envoyé à ${email}</p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
    </html>
  `;

  return {
    subject: `Invitation MyRent — postulez pour ${listingTitle}`,
    text,
    html,
    invitationUrl,
  };
}

async function sendWithBrevo(to: string, subject: string, html: string, text: string) {
  const apiKey = process.env.BREVO_API_KEY;
  if (!apiKey) return null;
  const fromEmail = process.env.BREVO_FROM_EMAIL || "abbssnada@gmail.com";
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
  if (!response.ok) {
    return { success: false as const, error: body };
  }
  return { success: true as const, provider: "brevo" as const, id: body.messageId };
}

export async function sendApplicationInvitation({
  email,
  landlordName,
  listingTitle,
  listingAddress,
  listingCity,
  listingRent,
  invitationToken,
  applicationId,
  invitationUrl,
}: InvitationEmailProps) {
  const baseUrl = getAppUrl();
  const url =
    invitationUrl ||
    (applicationId
      ? `${baseUrl}/invite/${invitationToken}?applicationId=${applicationId}`
      : `${baseUrl}/invite/${invitationToken}`);

  const { subject, text, html } = invitationCopy({
    email,
    landlordName,
    listingTitle,
    listingAddress,
    listingCity,
    listingRent,
    invitationUrl: url,
  });

  if (process.env.BREVO_API_KEY) {
    const brevo = await sendWithBrevo(email, subject, html, text);
    if (brevo?.success) return { ...brevo, invitationUrl: url };
    console.error("[invite email] Brevo:", brevo?.error);
    return {
      success: false,
      error: brevo?.error || { message: "L'envoi Brevo a échoué." },
      invitationUrl: url,
    };
  }

  if (process.env.SENDGRID_API_KEY) {
    try {
      sgMail.setApiKey(process.env.SENDGRID_API_KEY);
      const fromEmail =
        process.env.SENDGRID_FROM_EMAIL ||
        process.env.SENDGRID_VERIFIED_EMAIL ||
        "noreply@myrent.app";
      await sgMail.send({
        to: email,
        from: { email: fromEmail, name: "MyRent" },
        subject,
        text,
        html,
      });
      return { success: true, provider: "sendgrid" as const, invitationUrl: url };
    } catch (error) {
      console.error("[invite email] SendGrid:", error);
    }
  }

  if (process.env.RESEND_API_KEY && resend) {
    try {
      const fromEmail = process.env.RESEND_FROM_EMAIL || "MyRent <onboarding@resend.dev>";
      const { data, error } = await resend.emails.send({
        from: fromEmail,
        to: email,
        subject,
        html,
        text,
      });
      if (error) {
        console.error("[invite email] Resend:", error);
        return { success: false, error, invitationUrl: url };
      }
      return { success: true, provider: "resend" as const, id: data?.id, invitationUrl: url };
    } catch (error) {
      console.error("[invite email] Resend:", error);
      return { success: false, error, invitationUrl: url };
    }
  }

  console.warn("[invite email] Aucune clé d'envoi — courriel non envoyé:", email, url);
  return { success: false, skipped: true, invitationUrl: url };
}

export function invitationEmailError(error: unknown): string | undefined {
  const message =
    typeof error === "object" && error && "message" in error
      ? String((error as { message?: string }).message)
      : typeof error === "string"
        ? error
        : undefined;
  if (!message) return undefined;
  if (message.includes("testing emails") || message.includes("verify a domain")) {
    return "L'envoi automatique n'atteint que l'adresse du compte Resend tant que myrent.ca n'est pas vérifié.";
  }
  return message;
}

export function generateInvitationToken(): string {
  return crypto.randomBytes(32).toString("hex");
}
