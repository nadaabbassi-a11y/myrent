const BROKEN_APP_HOSTS = new Set([
  "myrent-sandy.vercel.app",
  "myrent.ca",
  "www.myrent.ca",
]);

function normalizeUrl(raw?: string | null) {
  const url = raw?.trim().replace(/\/$/, "");
  if (!url) return "";
  if (!/^https?:\/\//i.test(url)) return `https://${url}`;
  return url;
}

function isUsableAppUrl(url: string) {
  try {
    const host = new URL(url).host.toLowerCase();
    return !BROKEN_APP_HOSTS.has(host);
  } catch {
    return false;
  }
}

export function getAppUrl() {
  const candidates = [
    process.env.NEXT_PUBLIC_APP_URL,
    process.env.VERCEL_PROJECT_PRODUCTION_URL,
    process.env.VERCEL_URL,
    "https://myrent-ca.vercel.app",
  ];

  for (const candidate of candidates) {
    const url = normalizeUrl(candidate);
    if (url && isUsableAppUrl(url)) return url;
  }

  return "https://myrent-ca.vercel.app";
}
