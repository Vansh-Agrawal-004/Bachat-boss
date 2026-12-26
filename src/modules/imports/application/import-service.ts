import { parseCsv, fingerprint, type Mapping } from "./parse-csv";
import type { State } from "@/modules/money/domain/types";
import { AppError } from "@/platform/errors";
export function previewImport(state: State, csv: string, mapping: Mapping) {
  const fileHash = fingerprint(csv);
  if (
    state.imports.some(
      (i) => i.fingerprint === fileHash && i.status === "committed",
    )
  )
    throw new AppError("ALREADY_IMPORTED", "This file is already imported.");
  state.imports = state.imports.filter(
    (i) => i.status === "committed" || Date.parse(i.expiresAt) > Date.now(),
  );
  if (state.imports.filter((i) => i.status === "preview").length >= 5)
    throw new AppError(
      "PREVIEW_LIMIT",
      "Finish an existing preview or wait for it to expire.",
    );
  const { rows } = parseCsv(
    csv,
    mapping,
    new Set(state.transactions.map((t) => t.fingerprint)),
  );
  const batch = {
    id: crypto.randomUUID(),
    accountId: state.accountId,
    fingerprint: fileHash,
    status: "preview" as const,
    createdAt: new Date().toISOString(),
    expiresAt: new Date(Date.now() + 3600_000).toISOString(),
    rows,
  };
  state.imports.push(batch);
  return batch;
}
export { commitImport } from "./commit-import";
