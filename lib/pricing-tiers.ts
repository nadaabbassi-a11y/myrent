/** Enquête de crédit — 15 $ */
export const CREDIT_FEE_CENTS = 1500;
/** @deprecated alias crédit */
export const ACTION_FEE_CENTS = CREDIT_FEE_CENTS;

export function feeCentsForAction(action: "credit" | "lease"): number {
  // Plus de frais à la création de bail : seul le forfait mensuel s’applique.
  if (action === "lease") return 0;
  return CREDIT_FEE_CENTS;
}

export function feeDollarsLabel(action: "credit" | "lease"): string {
  if (action === "lease") return "0 $";
  return `${CREDIT_FEE_CENTS / 100} $`;
}

export function unitCentsForPropertyCount(count: number): number {
  if (count <= 5) return 300; // 3 $
  if (count <= 25) return 275; // 2,75 $
  return 250; // 2,50 $
}

export function monthlyPriceForProperties(count: number) {
  const properties = Math.max(0, count);
  const unitCents = properties === 0 ? 0 : unitCentsForPropertyCount(properties);
  return {
    properties,
    unitCents,
    totalCents: properties * unitCents,
  };
}
