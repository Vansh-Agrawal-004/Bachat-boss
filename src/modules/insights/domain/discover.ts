import type { Insight, Transaction } from "@/modules/money/domain/types";
export function discover(transactions: Transaction[]): Insight[] {
  const groups = new Map<string, Transaction[]>();
  for (const t of transactions.filter(
    (t) =>
      t.direction === "debit" &&
      t.category !== "Transfer" &&
      t.category !== "Refund",
  )) {
    const merchant = t.description.trim().toLowerCase().replace(/\s+/g, " ");
    groups.set(merchant, [...(groups.get(merchant) ?? []), t]);
  }
  const results: Insight[] = [];
  for (const [merchant, rows] of groups) {
    const sorted = rows.toSorted((a, b) => a.date.localeCompare(b.date));
    const recurring =
      sorted.length >= 2 &&
      sorted.some(
        (row, i) =>
          i > 0 &&
          Math.abs(row.amountPaise - sorted[i - 1].amountPaise) <= 100 &&
          (Date.parse(row.date) - Date.parse(sorted[i - 1].date)) / 86400000 >=
            20 &&
          (Date.parse(row.date) - Date.parse(sorted[i - 1].date)) / 86400000 <=
            40,
      );
    if (recurring && rows.every((row) => row.category === "Subscriptions"))
      results.push({
        id: `recurring:${merchant}`,
        title: `Give ${rows[0].description} a quick review`,
        description:
          "Similar payments appeared about a month apart. Decide whether this charge still works for you.",
        amountPaise: sorted.at(-1)!.amountPaise,
        transactionIds: rows.map((t) => t.id),
        ruleVersion: "recurring.v1",
        merchant: rows[0].description,
        kind: "recurring",
      });
  }
  const food = transactions.filter(
    (t) => t.direction === "debit" && t.category === "Food & dining",
  );
  if (food.length >= 2)
    results.push({
      id: "spending:food",
      title: "Try a tiny takeaway timeout",
      description:
        "Choose one meal to make at home this week. Set your own target and report what you actually saved.",
      amountPaise: 0,
      transactionIds: food.map((t) => t.id),
      ruleVersion: "food-review.v1",
      merchant: "Food & dining",
      kind: "spending",
    });
  return results;
}
