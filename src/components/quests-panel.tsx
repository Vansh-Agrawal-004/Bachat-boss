"use client";

import { QuestCard } from "./quest-card";
import {
  Leaf,
  Plus,
  Search,
  ShieldCheck,
  Sprout,
  Target,
  Trophy,
  Zap,
} from "lucide-react";

import { formatMoney } from "@/modules/money/domain/money";

import type { DashboardController } from "./use-dashboard";
export function QuestsPanel({
  controller,
}: {
  controller: DashboardController;
}) {
  const {
    view,
    data,
    busy,
    setEvidence,
    loadSample,
    accept,
    xp,
    active,
    completed,
    monthly,
    oneOff,
    eligible,
    openQuest,
  } = controller;
  return (
    <>
      {view === "Quest board" && (
        <>
          <div className="quest-summary">
            <span className="chip">
              <Target size={16} />
              {active.length} active
            </span>
            <span className="chip">
              <Trophy size={16} />
              {completed.length} completed
            </span>
            <span className="chip">
              <Zap size={16} />
              {xp} XP earned
            </span>
          </div>
          {active.length > 0 && (
            <section>
              <h2 className="standalone-title">In your corner</h2>
              <div className="quest-grid">
                {active.map((q) => (
                  <QuestCard
                    key={q.id}
                    quest={q}
                    busy={busy}
                    onCheckIn={openQuest}
                  />
                ))}
              </div>
            </section>
          )}
          <section>
            <div className="section-title">
              <h2>Discover a small win</h2>
              <span className="subtle">Choose what works for you</span>
            </div>
            <div className="quest-grid">
              {eligible.map((i) => (
                <article className="panel discovery" key={i.id}>
                  <span className="discovery-icon">
                    {i.kind === "recurring" ? (
                      <Search size={22} />
                    ) : (
                      <Leaf size={22} />
                    )}
                  </span>
                  <span className="tag">
                    {i.kind === "recurring"
                      ? "Subscription sleuth"
                      : "Takeaway timeout"}
                  </span>
                  <h3>{i.title}</h3>
                  <p>{i.description}</p>
                  {i.amountPaise > 0 && (
                    <strong className="discovery-amount">
                      {formatMoney(i.amountPaise)}{" "}
                      <small>latest matched payment</small>
                    </strong>
                  )}
                  <div className="win-actions">
                    <button
                      className="primary"
                      disabled={busy}
                      onClick={() => void accept(i)}
                    >
                      Accept quest <Plus size={15} />
                    </button>
                    <button
                      className="text-button"
                      onClick={() => setEvidence(i)}
                    >
                      See evidence
                    </button>
                  </div>
                </article>
              ))}
            </div>
            {!eligible.length && (
              <div className="panel empty-state">
                <Sprout />
                <h3>
                  {data?.summary.count
                    ? "You’ve explored every discovery."
                    : "Let’s find your first quest."}
                </h3>
                <p>
                  {data?.summary.count
                    ? "Check in on an active quest to keep your progress growing."
                    : "Import the synthetic sample to unlock your quest board."}
                </p>
                {!data?.summary.count && (
                  <button
                    className="primary"
                    onClick={() => void loadSample()}
                    disabled={busy}
                  >
                    Try sample data
                  </button>
                )}
              </div>
            )}
          </section>
          {completed.length > 0 && (
            <section>
              <h2 className="standalone-title">Little wins, collected</h2>
              <div className="quest-grid">
                {completed.map((q) => (
                  <QuestCard
                    key={q.id}
                    quest={q}
                    busy={busy}
                    onCheckIn={openQuest}
                  />
                ))}
              </div>
            </section>
          )}
          <div className="panel saving-note">
            <ShieldCheck size={22} />
            <div>
              <h3>Progress you can trust</h3>
              <p>
                {formatMoney(oneOff)} one-off savings reported ·{" "}
                {formatMoney(monthly)}/month expected reductions reported. These
                are your reports, not independently verified outcomes. XP
                rewards useful actions, even when no money is saved.
              </p>
            </div>
          </div>
        </>
      )}
    </>
  );
}
