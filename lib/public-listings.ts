const TEST_EMAIL_SUFFIXES = ["@myrent.test", "@myrent-test.ca", "@test.myrent.ca"];

export function isTestLandlordEmail(email?: string | null) {
  const value = (email || "").trim().toLowerCase();
  return TEST_EMAIL_SUFFIXES.some((suffix) => value.endsWith(suffix));
}

export function isPublicListing(listing: {
  city?: string | null;
  title?: string | null;
  landlord?: { user?: { email?: string | null } | null } | null;
}) {
  if (isTestLandlordEmail(listing.landlord?.user?.email)) return false;

  const city = (listing.city || "").trim().toLowerCase();
  const title = (listing.title || "").trim().toLowerCase();
  if (city === "ijk" || /(^|[^a-z])ijk([^a-z]|$)/.test(title)) return false;

  return true;
}
