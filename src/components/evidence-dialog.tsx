"use client";

import { Modal } from "./modal";

import { CircleHelp } from "lucide-react";

import { formatMoney } from "@/modules/money/domain/money";

import type { DashboardController } from "./use-dashboard";
export function EvidenceDialog({
  controller,
}: {
  controller: DashboardController;
}) {
  const { data, evidence, setEvidence } = controller;
  return (
    <>
      {evidence && (
        <Modal
          title="Here’s what Boss noticed."
          close={() => setEvidence(null)}
        >
          <p>{evidence.description}</p>
          <div className="evidence-label">RULE: {evidence.ruleVersion}</div>
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Source transaction</th>
                  <th>Amount</th>
                </tr>
              </thead>
              <tbody>
                {data?.transactions
                  .filter((t) => evidence.transactionIds.includes(t.id))
                  .map((t) => (
                    <tr key={t.id}>
                      <td>{t.date}</td>
                      <td>
                        {t.description}
                        <small className="source-row">
                          CSV row {t.rowNumber}
                        </small>
                      </td>
                      <td>{formatMoney(t.amountPaise)}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
          <div className="privacy-note">
            <CircleHelp size={19} />
            <p>
              This is a pattern to review, not a claim that a charge is
              unnecessary. You decide what’s useful.
            </p>
          </div>
        </Modal>
      )}
    </>
  );
}
