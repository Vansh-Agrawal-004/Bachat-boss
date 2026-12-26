import type { State } from "@/modules/money/domain/types";
import { AppError } from "@/platform/errors";
export function commitImport(
  state: State,
  importId: string,
  includedRows: number[],
) {
  const batch = state.imports.find((i) => i.id === importId);
  if (!batch)
    throw new AppError("IMPORT_NOT_FOUND", "Import preview not found.", 404);
  if (batch.status === "committed") return batch;
  if (Date.parse(batch.expiresAt) < Date.now())
    throw new AppError(
      "PREVIEW_EXPIRED",
      "Preview expired. Upload the CSV again.",
    );
  const selected = new Set(includedRows);
  if (
    !selected.size ||
    selected.size !== includedRows.length ||
    includedRows.some(
      (n) =>
        !batch.rows.some(
          (r) => r.rowNumber === n && r.transaction && !r.errors.length,
        ),
    )
  )
    throw new AppError("INVALID_SELECTION", "Select valid rows to import.");
  if (state.transactions.length + selected.size > 10_000)
    throw new AppError(
      "WORKSPACE_LIMIT",
      "This version supports 10,000 transactions per workspace.",
    );
  for (const row of batch.rows)
    if (selected.has(row.rowNumber) && row.transaction)
      state.transactions.push({
        ...row.transaction,
        id: crypto.randomUUID(),
        accountId: state.accountId,
        importId,
        rowNumber: row.rowNumber,
      });
  batch.status = "committed";
  // Financial lineage is preserved by source row numbers; sensitive previews expire here.
  batch.rows = [];
  return batch;
}
