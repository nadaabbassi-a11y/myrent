import { prisma } from "@/lib/prisma";

export const INQUIRY_OPTIONS = [
  { id: "CREDIT", label: "Enquête de crédit" },
  { id: "EMPLOYMENT", label: "Référence d'emploi" },
  { id: "RENTAL", label: "Référence du propriétaire actuel" },
  { id: "TAL", label: "Dossier au Tribunal administratif du logement" },
  { id: "CRIMINAL", label: "Dossier criminel" },
] as const;

export function readInquiryNotes(notes: string | null | undefined) {
  if (!notes) return { checks: [] as string[], note: "" };
  try {
    const parsed = JSON.parse(notes);
    if (parsed && Array.isArray(parsed.checks)) {
      return {
        checks: parsed.checks.filter((item: unknown) => typeof item === "string"),
        note: typeof parsed.note === "string" ? parsed.note : "",
      };
    }
  } catch {
    return { checks: [] as string[], note: notes };
  }
  return { checks: [] as string[], note: notes };
}

export async function listingRecords(listingId: string) {
  const [visits, logs] = await Promise.all([
    prisma.visitRequest.findMany({
      where: { listingId },
      orderBy: { createdAt: "desc" },
      take: 8,
    }),
    prisma.activityLog.findMany({
      where: { entity: "LISTING", entityId: listingId, action: { in: ["SERVICE_REQUEST", "RENEWAL_NOTICE", "LANDLORD_NOTICE", "WIFI", "INSURANCE", "RENT_PAY", "RENT_MANDATE"] } },
      orderBy: { createdAt: "desc" },
      take: 40,
    }),
  ]);

  const services = logs
    .filter((log) => log.action === "SERVICE_REQUEST")
    .map((log) => ({ id: log.id, createdAt: log.createdAt, ...(safeJson(log.metadata) as object) }));
  const renewals = logs
    .filter((log) => log.action === "RENEWAL_NOTICE")
    .map((log) => ({ id: log.id, createdAt: log.createdAt, ...(safeJson(log.metadata) as object) }));
  const notices = logs
    .filter((log) => log.action === "LANDLORD_NOTICE")
    .map((log) => ({ id: log.id, createdAt: log.createdAt, ...(safeJson(log.metadata) as object) }));
  const wifi = logs.find((log) => log.action === "WIFI");
  const insurance = logs.find((log) => log.action === "INSURANCE");
  const rentPay = logs.find((log) => log.action === "RENT_PAY");
  const rentDebit = logs.find((log) => log.action === "RENT_MANDATE");

  return {
    visits: visits.map((visit) => ({
      id: visit.id,
      status: visit.status,
      preferredDate: visit.preferredDate,
      preferredTime: visit.preferredTime,
      message: visit.message,
    })),
    services,
    renewals,
    notices,
    wifi: wifi ? { id: wifi.id, ...(safeJson(wifi.metadata) as object) } : null,
    insurance: insurance ? { id: insurance.id, ...(safeJson(insurance.metadata) as object) } : null,
    rentPay: rentPay ? { id: rentPay.id, ...(safeJson(rentPay.metadata) as object) } : null,
    rentDebit: rentDebit ? { id: rentDebit.id, ...(safeJson(rentDebit.metadata) as object) } : null,
  };
}

function safeJson(value: string | null) {
  if (!value) return {};
  try {
    return JSON.parse(value);
  } catch {
    return {};
  }
}
