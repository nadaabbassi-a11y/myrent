const baseUrl = process.env.ROTESSA_SANDBOX === "true"
  ? "https://sandbox-api.rotessa.com/v1"
  : "https://api.rotessa.com/v1";

export type RotessaTransaction = {
  id?: number;
  amount?: string | number;
  process_date?: string;
  status?: string;
  status_reason?: string;
  transaction_schedule_id?: number;
};

export type RotessaSchedule = {
  id?: number;
  amount?: string | number;
  process_date?: string;
  next_process_date?: string;
  financial_transactions?: RotessaTransaction[];
  error?: string;
};

export function rotessaReady() {
  return Boolean(process.env.ROTESSA_API_KEY);
}

export function rotessaSandbox() {
  return process.env.ROTESSA_SANDBOX === "true";
}

export function nextRentDate(now = new Date()) {
  const date = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  return date.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
}

export async function rotessa(path: string, init?: RequestInit) {
  const key = process.env.ROTESSA_API_KEY;
  if (!key) throw new Error("ROTESSA_API_KEY manquante");
  const response = await fetch(`${baseUrl}${path}`, {
    ...init,
    headers: {
      Authorization: `Token token="${key}"`,
      "Content-Type": "application/json",
      ...(init?.headers || {}),
    },
  });
  const text = await response.text();
  let data: ({ error?: string; id?: number } & Record<string, unknown>) | null = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }
  if (!response.ok) {
    const message = typeof data?.error === "string" ? data.error : "La banque a refusé l’autorisation";
    throw new Error(message);
  }
  return data;
}

export async function rotessaSchedule(scheduleId: string | number) {
  return (await rotessa(`/transaction_schedules/${scheduleId}`, { method: "GET" })) as RotessaSchedule | null;
}
