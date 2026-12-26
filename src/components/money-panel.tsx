"use client";

import { ArrowDownLeft, ArrowUpRight, Search, Wallet } from "lucide-react";
import { categories } from "@/modules/money/domain/types";
import { formatMoney } from "@/modules/money/domain/money";

import { api } from "./api";
import type { DashboardController } from "./use-dashboard";
export function MoneyPanel({
  controller,
}: {
  controller: DashboardController;
}) {
  const { view, data, busy, query, setQuery, refresh, run } = controller;
  return (
    <>
      {view === "My money" && (
        <>
          <section className="stats">
            <article className="stat-card">
              <div className="stat-label">
                Imported income <ArrowDownLeft size={18} />
              </div>
              <strong>{formatMoney(data?.summary.incomePaise ?? 0)}</strong>
              <span>Excludes transfers and refunds</span>
            </article>
            <article className="stat-card">
              <div className="stat-label">
                Imported spending <ArrowUpRight size={18} />
              </div>
              <strong>{formatMoney(data?.summary.spendingPaise ?? 0)}</strong>
              <span>After refunds</span>
            </article>
            <article className="stat-card">
              <div className="stat-label">
                Net cash flow <Wallet size={18} />
              </div>
              <strong>
                {formatMoney(data?.summary.netCashFlowPaise ?? 0)}
              </strong>
              <span>Imported activity, not account balance</span>
            </article>
          </section>
          <section className="panel">
            <div className="section-title">
              <h2>Transactions</h2>
              <label className="search-field">
                <Search size={16} />
                <input
                  aria-label="Search transactions"
                  placeholder="Search transactions"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </label>
            </div>
            <p className="coverage">
              Coverage: {data?.summary.from ?? "No dates yet"} to{" "}
              {data?.summary.to ?? "—"} · One imported account · INR. Correct a
              category below if needed.
            </p>
            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Description</th>
                    <th>Category</th>
                    <th className="align-right">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {data?.transactions
                    .filter((t) =>
                      t.description.toLowerCase().includes(query.toLowerCase()),
                    )
                    .toSorted((a, b) => b.date.localeCompare(a.date))
                    .map((t) => (
                      <tr key={t.id}>
                        <td className="subtle">{t.date}</td>
                        <td>
                          <strong>{t.description}</strong>
                          <small className="source-row">
                            CSV row {t.rowNumber}
                          </small>
                        </td>
                        <td>
                          <select
                            aria-label={`Category for ${t.description} on ${t.date}`}
                            value={t.category}
                            disabled={busy}
                            onChange={(e) =>
                              void run(async () => {
                                await api(
                                  `transactions/${t.id}/category`,
                                  "PATCH",
                                  {
                                    category: e.target.value,
                                    revision: data.revision,
                                  },
                                );
                                await refresh();
                              })
                            }
                          >
                            {categories.map((c) => (
                              <option key={c}>{c}</option>
                            ))}
                          </select>
                        </td>
                        <td
                          className={`align-right ${t.direction === "credit" ? "positive" : ""}`}
                        >
                          {t.direction === "credit" ? "+" : "−"}
                          {formatMoney(t.amountPaise)}
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
            {!data?.transactions.length && (
              <div className="empty-state">
                <Wallet />
                <h3>Your money picture is waiting.</h3>
                <p>
                  Start with the sample data, or import a supported CSV in a
                  private workspace.
                </p>
              </div>
            )}
          </section>
        </>
      )}
    </>
  );
}
