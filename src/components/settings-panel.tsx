"use client";

import { Download, LogOut, ShieldCheck, Sparkles } from "lucide-react";

import { api } from "./api";
import type { DashboardController } from "./use-dashboard";
export function SettingsPanel({
  controller,
}: {
  controller: DashboardController;
}) {
  const { view, data, setNotice, busy, refresh, run } = controller;
  return (
    <>
      {view === "Settings" && (
        <div className="settings-grid">
          <section className="panel settings-card">
            <ShieldCheck size={26} />
            <h2>Your data, your call.</h2>
            <p>
              {data?.mode === "judge"
                ? "This is a shared judge account using synthetic data only. Its progress is visible to anyone with the judge credentials. Use your personal account for private financial records."
                : data?.mode === "playground"
                  ? "This sample playground uses synthetic data only. Progress stays in this browser tab until you clear it or close the tab. It is separate from signed-in workspaces."
                  : data?.mode === "demo"
                    ? "This is a synthetic-only, temporary demo. Your sample workspace is isolated by a browser cookie and resets when the server restarts."
                    : "Your workspace is linked to your signed-in account. Financial records are protected by database ownership policies."}
            </p>
            <button
              className="outline-button"
              onClick={() =>
                void run(async () => {
                  const state = await api("account/export");
                  const url = URL.createObjectURL(
                    new Blob([JSON.stringify(state, null, 2)], {
                      type: "application/json",
                    }),
                  );
                  const a = document.createElement("a");
                  a.href = url;
                  a.download = "bachat-boss-export.json";
                  a.click();
                  setTimeout(() => URL.revokeObjectURL(url), 1000);
                })
              }
            >
              <Download size={16} /> Export workspace data
            </button>
            <button
              className="danger-button"
              disabled={busy}
              onClick={() => {
                if (
                  window.confirm(
                    "Delete all imported transactions, quests and progress? This cannot be undone.",
                  )
                )
                  void run(async () => {
                    await api("account/data", "DELETE");
                    await refresh();
                    setNotice("Workspace data deleted.");
                  });
              }}
            >
              Delete workspace data
            </button>
            <p className="micro-copy">
              Deleting workspace data does not delete your sign-in identity.
            </p>
          </section>
          <section className="panel settings-card">
            <Sparkles size={26} />
            <h2>A small, honest first version.</h2>
            <p>
              CSV imports · INR · one account · saving quests · optional Sarvam
              coach and voice. Up to 1,000 rows per import and 10,000
              transactions per workspace.
            </p>
            <p>
              Full portfolio aggregation, bank connections, scheduled reminders
              and investment recommendations are outside this release.
            </p>
            {["supabase", "judge"].includes(data?.mode ?? "") && (
              <button
                className="outline-button"
                onClick={() =>
                  void run(async () => {
                    await api("auth/logout", "POST");
                    await refresh();
                  })
                }
              >
                <LogOut size={16} /> Sign out
              </button>
            )}
          </section>
        </div>
      )}
    </>
  );
}
