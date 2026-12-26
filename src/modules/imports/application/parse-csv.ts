import Papa from "papaparse";
import { createHash } from "node:crypto";
import { parsePaise } from "@/modules/money/domain/money";
import {
  categories,
  type Category,
  type ImportRow,
} from "@/modules/money/domain/types";
export interface Mapping {
  date: string;
  description: string;
  amount: string;
  direction: string;
  category?: string;
  dateFormat: "YYYY-MM-DD" | "DD/MM/YYYY" | "MM/DD/YYYY";
}
export const fingerprint = (value: string) =>
  createHash("sha256").update(value).digest("hex");
export function classify(
  description: string,
  direction: "debit" | "credit",
): Category {
  if (/own account|self transfer|transfer to self/i.test(description))
    return "Transfer";
  if (direction === "credit" && /refund|reversal/i.test(description))
    return "Refund";
  if (direction === "credit") return "Income";
  if (
    /netflix|spotify|youtube premium|subscription|prime video/i.test(
      description,
    )
  )
    return "Subscriptions";
  if (/swiggy|zomato|restaurant|cafe|coffee|food/i.test(description))
    return "Food & dining";
  if (/uber|ola|metro|petrol/i.test(description)) return "Transport";
  if (/electric|internet|broadband|rent|bill/i.test(description))
    return "Bills";
  if (/amazon|flipkart|shopping/i.test(description)) return "Shopping";
  return "Other";
}
function parseDate(value: string, format: Mapping["dateFormat"]) {
  let iso = value.trim();
  if (format !== "YYYY-MM-DD") {
    const pieces = iso.split("/");
    if (pieces.length !== 3)
      throw new Error("Date does not match the selected format.");
    const [a, b, y] = pieces;
    iso = `${y}-${(format === "DD/MM/YYYY" ? b : a).padStart(2, "0")}-${(format === "DD/MM/YYYY" ? a : b).padStart(2, "0")}`;
  }
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(iso) ||
    !Number.isFinite(Date.parse(iso)) ||
    new Date(iso).toISOString().slice(0, 10) !== iso
  )
    throw new Error("Invalid calendar date.");
  return iso;
}
export function parseCsv(
  csv: string,
  mapping: Mapping,
  existing: Set<string>,
): { headers: string[]; rows: ImportRow[] } {
  if (Buffer.byteLength(csv, "utf8") > 1_000_000)
    throw new Error("CSV must be smaller than 1 MB.");
  const parsed = Papa.parse<Record<string, string>>(csv, {
    header: true,
    skipEmptyLines: "greedy",
    transformHeader: (h) => h.trim(),
  });
  if (parsed.errors.length)
    throw new Error(
      "Malformed CSV: check delimiters, quotes and column counts.",
    );
  const headers = parsed.meta.fields ?? [];
  if (
    new Set(headers).size !== headers.length ||
    ![
      mapping.date,
      mapping.description,
      mapping.amount,
      mapping.direction,
      ...(mapping.category ? [mapping.category] : []),
    ].every((h) => headers.includes(h))
  )
    throw new Error("Map every required field to an existing column.");
  if (!parsed.data.length || parsed.data.length > 1000)
    throw new Error("CSV must contain between 1 and 1,000 transactions.");
  const seen = new Set(existing);
  const rows = parsed.data.map((raw, index): ImportRow => {
    const rowNumber = index + 2;
    try {
      const date = parseDate(raw[mapping.date] ?? "", mapping.dateFormat);
      const description = (raw[mapping.description] ?? "").trim();
      if (!description || description.length > 300)
        throw new Error("Description must be between 1 and 300 characters.");
      const amountPaise = parsePaise(raw[mapping.amount] ?? "");
      const label = (raw[mapping.direction] ?? "").trim().toLowerCase();
      const direction = ["debit", "dr"].includes(label)
        ? "debit"
        : ["credit", "cr"].includes(label)
          ? "credit"
          : null;
      if (!direction)
        throw new Error("Direction must be debit/credit or DR/CR.");
      const supplied = mapping.category
        ? raw[mapping.category]?.trim()
        : undefined;
      if (supplied && !categories.includes(supplied as Category))
        throw new Error(
          "Unrecognized category; use a supported category or leave blank.",
        );
      const category =
        (supplied as Category) || classify(description, direction);
      if (category === "Refund" && direction !== "credit")
        throw new Error("Refund must be a credit.");
      const hash = fingerprint(
        JSON.stringify([
          date,
          description.toLowerCase(),
          amountPaise,
          direction,
        ]),
      );
      const duplicate = seen.has(hash);
      seen.add(hash);
      return {
        rowNumber,
        duplicate,
        errors: [],
        transaction: {
          rowNumber,
          date,
          description,
          amountPaise,
          direction,
          category,
          fingerprint: hash,
        },
      };
    } catch (error) {
      return {
        rowNumber,
        duplicate: false,
        errors: [error instanceof Error ? error.message : "Invalid row."],
      };
    }
  });
  return { headers, rows };
}
