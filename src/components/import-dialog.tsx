"use client";

import Papa from "papaparse";

import { Modal } from "./modal";

import {
  ArrowRight,
  Check,
  LoaderCircle,
  ShieldCheck,
  Sparkles,
  Upload,
} from "lucide-react";

import { formatMoney } from "@/modules/money/domain/money";
import { sampleCsv, sampleMapping } from "@/modules/imports/application/sample";
import type { Mapping } from "@/modules/imports/application/parse-csv";

import { api } from "./api";
import type { DashboardController } from "./use-dashboard";
export function ImportDialog({
  controller,
}: {
  controller: DashboardController;
}) {
  const {
    data,
    error,
    setNotice,
    busy,
    importOpen,
    setImportOpen,
    preview,
    setPreview,
    selectedRows,
    setSelectedRows,
    csv,
    setCsv,
    headers,
    setHeaders,
    mapping,
    setMapping,
    refresh,
    run,
    previewCsv,
  } = controller;
  function acceptCsv(text: string) {
    setCsv(text);
    const parsed = Papa.parse(text, {
      header: true,
      preview: 1,
      transformHeader: (header) => header.trim(),
    });
    setHeaders(parsed.meta.fields ?? []);
  }
  return (
    <>
      {importOpen && (
        <Modal
          title={
            preview ? "Take a quick look." : "Bring your money into focus."
          }
          close={() => {
            setImportOpen(false);
            setPreview(null);
          }}
        >
          {!preview ? (
            <>
              <p className="modal-intro">
                Start with a little data. Boss will help you make sense of it.
              </p>
              <button
                className="sample-option"
                disabled={busy}
                onClick={() =>
                  void run(() => previewCsv(sampleCsv, sampleMapping))
                }
              >
                <span className="discovery-icon">
                  <Sparkles size={23} />
                </span>
                <div>
                  <strong>Explore the sample workspace</strong>
                  <p>20 synthetic transactions · two months · INR</p>
                </div>
                <ArrowRight size={20} />
              </button>
              {data?.mode === "supabase" ? (
                <>
                  <label className="upload-zone">
                    <Upload size={25} />
                    <strong>Choose a transaction CSV</strong>
                    <span>
                      Up to 1 MB · 1,000 rows · positive amounts with
                      debit/credit
                    </span>
                    <input
                      type="file"
                      accept=".csv,text/csv"
                      onChange={(e) =>
                        void run(async () => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          if (file.size > 1_000_000)
                            throw new Error("Choose a CSV under 1 MB.");
                          const text = await file.text();
                          acceptCsv(text);
                        })
                      }
                    />
                  </label>
                  <details className="csv-paste">
                    <summary>Paste CSV instead</summary>
                    <label>
                      CSV content
                      <textarea
                        aria-label="CSV content"
                        rows={6}
                        maxLength={1_000_000}
                        value={csv}
                        onChange={(event) => acceptCsv(event.target.value)}
                        placeholder="date,description,amount,direction,category"
                      />
                    </label>
                  </details>
                  {csv && (
                    <>
                      <div className="mapping-grid">
                        {(
                          [
                            "date",
                            "description",
                            "amount",
                            "direction",
                            "category",
                          ] as const
                        ).map((field) => (
                          <label key={field}>
                            {field}
                            <select
                              value={mapping[field] ?? ""}
                              onChange={(e) =>
                                setMapping((m) => ({
                                  ...m,
                                  [field]: e.target.value,
                                }))
                              }
                            >
                              <option value="">
                                {field === "category"
                                  ? "Auto categorize"
                                  : "Choose column"}
                              </option>
                              {headers.map((h) => (
                                <option key={h}>{h}</option>
                              ))}
                            </select>
                          </label>
                        ))}
                        <label>
                          Date format
                          <select
                            value={mapping.dateFormat}
                            onChange={(e) =>
                              setMapping((m) => ({
                                ...m,
                                dateFormat: e.target
                                  .value as Mapping["dateFormat"],
                              }))
                            }
                          >
                            {["YYYY-MM-DD", "DD/MM/YYYY", "MM/DD/YYYY"].map(
                              (f) => (
                                <option key={f}>{f}</option>
                              ),
                            )}
                          </select>
                        </label>
                      </div>
                      <button
                        className="primary full-width"
                        disabled={busy}
                        onClick={() => void run(() => previewCsv(csv, mapping))}
                      >
                        Preview transactions <ArrowRight size={16} />
                      </button>
                    </>
                  )}
                </>
              ) : (
                <div className="privacy-note">
                  <ShieldCheck size={18} />
                  <p>
                    {data?.mode === "judge"
                      ? "This shared judge workspace accepts the included sample only. Sign in with your own account for personal CSV imports."
                      : "The demo accepts synthetic sample data only. Connect Supabase in the deployment to enable private CSV imports."}
                  </p>
                </div>
              )}
            </>
          ) : (
            <>
              <p className="modal-intro">
                {preview.rows.length} rows found. Invalid rows are excluded.
                Possible duplicates start unchecked; keep them only if they are
                separate payments.
              </p>
              <div className="preview-table table-scroll">
                <table>
                  <thead>
                    <tr>
                      <th>Keep</th>
                      <th>Row / description</th>
                      <th>Amount / status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {preview.rows.map((row) => (
                      <tr key={row.rowNumber}>
                        <td>
                          <input
                            type="checkbox"
                            aria-label={`Include row ${row.rowNumber}`}
                            disabled={!row.transaction}
                            checked={selectedRows.includes(row.rowNumber)}
                            onChange={(e) =>
                              setSelectedRows((v) =>
                                e.target.checked
                                  ? [...v, row.rowNumber]
                                  : v.filter((n) => n !== row.rowNumber),
                              )
                            }
                          />
                        </td>
                        <td>
                          <strong>
                            {row.transaction?.description ?? "Invalid row"}
                          </strong>
                          <small className="source-row">
                            Row {row.rowNumber} · {row.transaction?.date}
                          </small>
                          {row.errors.map((err) => (
                            <small className="error-text" key={err}>
                              {err}
                            </small>
                          ))}
                        </td>
                        <td>
                          {row.transaction &&
                            formatMoney(row.transaction.amountPaise)}
                          {row.duplicate && (
                            <span className="duplicate-label">
                              Possible duplicate
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="modal-actions">
                <span>{selectedRows.length} rows selected</span>
                <button
                  className="primary"
                  disabled={busy || !selectedRows.length}
                  onClick={() =>
                    void run(async () => {
                      await api(`imports/${preview.id}/commit`, "POST", {
                        includedRows: selectedRows,
                      });
                      setImportOpen(false);
                      setPreview(null);
                      await refresh();
                      setNotice(
                        "Your money picture is ready. Let’s find a small win.",
                      );
                    })
                  }
                >
                  Confirm import <Check size={16} />
                </button>
              </div>
            </>
          )}
          {busy && (
            <p className="micro-copy">
              <LoaderCircle className="spin inline" size={13} /> Working on it…
            </p>
          )}
          {error && (
            <p className="error-text" role="alert">
              {error}
            </p>
          )}
        </Modal>
      )}
    </>
  );
}
