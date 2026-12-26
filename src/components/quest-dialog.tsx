"use client";

import { Modal } from "./modal";

import { Check, ShieldCheck } from "lucide-react";

import type { DashboardController } from "./use-dashboard";
export function QuestDialog({
  controller,
}: {
  controller: DashboardController;
}) {
  const {
    error,
    busy,
    quest,
    setQuest,
    action,
    setAction,
    amount,
    setAmount,
    confirmed,
    setConfirmed,
    finishQuest,
  } = controller;
  return (
    <>
      {quest && (
        <Modal
          title="One thoughtful decision. One small win."
          close={() => setQuest(null)}
        >
          <p>{quest.title}</p>
          <label>
            What did you do?
            <select
              value={action}
              onChange={(e) => {
                setAction(e.target.value as typeof action);
                setAmount("");
                setConfirmed(false);
              }}
            >
              <option value="reviewed">Reviewed it — no saving claimed</option>
              {quest.templateVersion === "subscription-review.v1" ? (
                <option value="cancelled">
                  Cancelled the recurring charge
                </option>
              ) : (
                <option value="skipped">Skipped a purchase</option>
              )}
            </select>
          </label>
          {action !== "reviewed" && (
            <label>
              {action === "cancelled"
                ? "Expected monthly reduction (optional, ₹)"
                : "Amount you report saving (optional, ₹)"}
              <input
                inputMode="decimal"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="e.g. 199.00"
              />
            </label>
          )}
          <div className="privacy-note">
            <ShieldCheck size={19} />
            <p>
              {action === "cancelled"
                ? "A monthly reduction is an expectation you report. It isn’t money already saved."
                : "A review earns 30 XP even if you decide to keep spending as before."}
            </p>
          </div>
          <label className="consent">
            <input
              type="checkbox"
              checked={confirmed}
              onChange={(e) => setConfirmed(e.target.checked)}
            />
            <span>
              I confirm this action. Any amount entered is my own report.
            </span>
          </label>
          <button
            className="primary full-width"
            disabled={busy || !confirmed}
            onClick={() => void finishQuest()}
          >
            Complete quest · +30 XP <Check size={16} />
          </button>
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
