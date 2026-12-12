// Money helpers.
// Computers store decimals like 0.1 imprecisely, so we calculate in whole
// "paise" (1 rupee = 100 paise). The database repeats the same calculation
// with exact NUMERIC types, and the database result is the one that is saved.

export function toPaise(value: string | number): number {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? Math.round(n * 100) : 0;
}

/** quantity x unit price, rounded to 2 decimals (half rounds up). Returns paise. */
export function lineTotalPaise(quantity: string | number, unitPrice: string | number): number {
  // BigInt avoids losing precision when both numbers are large.
  const product = BigInt(toPaise(quantity)) * BigInt(toPaise(unitPrice));
  return Number((product + BigInt(50)) / BigInt(100));
}

export function grandTotalPaise(items: { quantity: string; unitPrice: string }[]): number {
  return items.reduce((sum, item) => sum + lineTotalPaise(item.quantity, item.unitPrice), 0);
}

// Change "INR" / "en-IN" here if you need another currency.
const currency = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" });

export function formatMoney(rupees: number | string): string {
  return currency.format(Number(rupees));
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });
}

export function formatInvoiceNumber(n: number): string {
  return `INV-${String(n).padStart(6, "0")}`;
}
