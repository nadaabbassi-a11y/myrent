export function debitQuote(rentDollars: number) {
  const rentCents = Math.round(rentDollars * 100);
  const uncapped = Math.ceil((rentCents * 0.01 + 40) / 0.99);
  const feeCents = Math.min(Math.max(uncapped, 0), 500);
  return {
    rentCents,
    feeCents,
    chargeCents: rentCents + feeCents,
  };
}
