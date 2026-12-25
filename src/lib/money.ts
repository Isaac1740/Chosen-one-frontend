/**
 * Money is a decimal string from end to end (FR-280, FR-285): nothing here converts it to a JS
 * number, and nothing does arithmetic. Pending amounts and statuses come from the backend.
 */

/** "1234567.5" -> "₹12,34,567.50" (en-IN grouping: three digits, then pairs). */
export function formatINR(amount: string): string {
  const match = /^(-?)(\d+)(?:\.(\d*))?$/.exec(amount);
  if (!match) return amount;
  const [, sign, whole, fraction = ""] = match;
  const last = whole.slice(-3);
  const rest = whole.slice(0, -3).replace(/\B(?=(\d{2})+$)/g, ",");
  return `${sign}₹${rest ? `${rest},` : ""}${last}.${fraction.padEnd(2, "0")}`;
}

/** Why an entered amount is unacceptable, or undefined. Mirrors numeric(12,2) (FR-281). */
export function amountError(text: string, { positive }: { positive: boolean }): string | undefined {
  const value = text.trim();
  if (!value) return "Enter an amount.";
  if (!/^\d+(\.\d{1,2})?$/.test(value)) {
    return "Use digits only, with at most 2 decimal places (for example 1000.50).";
  }
  if (value.split(".")[0].replace(/^0+/, "").length > 10) return "That amount is too large.";
  if (positive && !/[1-9]/.test(value)) return "Must be greater than 0.";
  return undefined;
}
