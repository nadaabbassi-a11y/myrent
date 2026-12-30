/** Le bail officiel MyRent est le PDF du TAL déposé sur la fiche logement. */

export function landlordLeaseHref(input: {
  pdfUrl?: string | null;
  listingId?: string | null;
  leaseId: string;
}) {
  if (input.pdfUrl && input.listingId) {
    return `/landlord/locations/${input.listingId}#bail`;
  }
  if (input.listingId) return `/landlord/locations/${input.listingId}#bail`;
  return `/landlord/leases/${input.leaseId}`;
}

export function tenantLeaseHref(input: {
  pdfUrl?: string | null;
  leaseId: string;
}) {
  if (input.pdfUrl) return input.pdfUrl;
  return "/tenant#bail";
}
