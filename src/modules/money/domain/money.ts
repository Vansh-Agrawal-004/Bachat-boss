import type { Transaction } from "./types";
export function parsePaise(value: string): number {
  const normalized = value.trim().replace(/[₹,\s]/g, "");
  if (!/^\d+(\.\d{1,2})?$/.test(normalized))
    throw new Error("Use a positive amount with at most two decimal places.");
  const [whole, fraction = ""] = normalized.split(".");
  const result = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
  if (!Number.isSafeInteger(result) || result <= 0 || result > 100_000_000_00)
    throw new Error("Amount is outside the supported range.");
  return result;
}
export const formatMoney = (paise: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
    minimumFractionDigits: 0,
  }).format(paise / 100);
export function summarize(transactions: Transaction[]) {
  let incomePaise = 0,
    spendingPaise = 0;
  const byCategory: Record<string, number> = {};
  for (const t of transactions) {
    if (t.category === "Transfer") continue;
    if (t.category === "Refund") {
      if (t.direction === "credit") spendingPaise -= t.amountPaise;
      continue;
    }
    if (t.direction === "credit") {
      incomePaise += t.amountPaise;
      continue;
    }
    spendingPaise += t.amountPaise;
    byCategory[t.category] = (byCategory[t.category] ?? 0) + t.amountPaise;
  }
  const dates = transactions.map((t) => t.date).sort();
  return {
    incomePaise,
    spendingPaise,
    netCashFlowPaise: incomePaise - spendingPaise,
    byCategory,
    count: transactions.length,
    from: dates[0] ?? null,
    to: dates.at(-1) ?? null,
  };
}
