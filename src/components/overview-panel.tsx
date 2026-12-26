"use client";
import {
  ArrowRight,
  Coins,
  MessageCircle,
  Search,
  ShieldCheck,
  Sparkles,
  Sprout,
  Wallet,
  Zap,
} from "lucide-react";
import { formatMoney } from "@/modules/money/domain/money";
import type { Insight, Quest } from "@/modules/money/domain/types";
import type { Overview, View } from "./contracts";
import { Mascot } from "./mascot";
import { QuestCard } from "./quest-card";
interface Props {
  data: Overview | null;
  busy: boolean;
  onView: (view: View) => void;
  onSample: () => Promise<void>;
  onAccept: (insight: Insight) => Promise<void>;
  onEvidence: (insight: Insight) => void;
  onQuest: (quest: Quest) => void;
}
export function OverviewPanel({
  data,
  busy,
  onView,
  onSample,
  onAccept,
  onEvidence,
  onQuest,
}: Props) {
  const xp = data?.xp ?? 0,
    active = data?.quests.filter((q) => q.status === "active") ?? [],
    completed = data?.quests.filter((q) => q.status === "completed") ?? [];
  const monthly =
    data?.savings
      .filter((s) => s.period === "monthly")
      .reduce((sum, s) => sum + s.amountPaise, 0) ?? 0;
  const eligible =
    data?.insights.filter(
      (i) =>
        !data.quests.some(
          (q) => q.insightId === i.id && q.status !== "abandoned",
        ),
    ) ?? [];
  const colors = [
    "#99b34d",
    "#d7e8a3",
    "#e7b36d",
    "#a7b9a7",
    "#d3b4c9",
    "#aaa1d4",
  ];
  const categoryData = Object.entries(data?.summary.byCategory ?? {}).sort(
    (a, b) => b[1] - a[1],
  );
  const debitTotal = categoryData.reduce((sum, [, n]) => sum + n, 0);
  const gradient = categoryData
    .map(([, n], i) => {
      const start =
        (categoryData.slice(0, i).reduce((sum, [, v]) => sum + v, 0) /
          (debitTotal || 1)) *
        100;
      return `${colors[i % colors.length]} ${start}% ${start + (n / (debitTotal || 1)) * 100}%`;
    })
    .join(",");
  return (
    <>
      <section className="hero">
        <div className="hero-copy">
          <span className="hero-tag">
            <Sparkles size={13} /> YOUR MONEY JOURNEY STARTS HERE
          </span>
          <h2>
            {data?.summary.count
              ? "You’ve got this. One quest at a time."
              : "Your money has a story. Let’s find the good bits."}
          </h2>
          <p>
            {data?.summary.count
              ? `${eligible.length} discoveries are waiting for a closer look. Pick one small step that feels right for you.`
              : "Meet your spending, spot a useful opportunity, and turn your next saving goal into a small win."}
          </p>
          <button
            className="dark-button"
            disabled={busy}
            onClick={() =>
              data?.summary.count ? onView("Quest board") : void onSample()
            }
          >
            {data?.summary.count
              ? "Explore your quests"
              : "Explore with sample data"}{" "}
            <ArrowRight size={16} />
          </button>
          <span className="hero-footnote">No guilt trips. Just progress.</span>
        </div>
        <div className="hero-art">
          <div className="float-label label-top">
            <Sparkles size={13} /> Small steps add up
          </div>
          <Mascot />
          <div className="float-label label-bottom">
            <span className="status-dot" /> Your saving sidekick
          </div>
        </div>
      </section>
      <section className="stats">
        <article className="stat-card">
          <div className="stat-label">
            Spending in this import{" "}
            <span className="stat-icon">
              <Wallet size={17} />
            </span>
          </div>
          <strong>{formatMoney(data?.summary.spendingPaise ?? 0)}</strong>
          <span>After refunds · transfers excluded</span>
        </article>
        <article className="stat-card">
          <div className="stat-label">
            Reported monthly reduction{" "}
            <span className="stat-icon green">
              <Coins size={17} />
            </span>
          </div>
          <strong>
            {formatMoney(monthly)}
            <small>/mo</small>
          </strong>
          <span>User reported · expected, not realised</span>
        </article>
        <article className="stat-card">
          <div className="stat-label">
            Your progress{" "}
            <span className="stat-icon peach">
              <Zap size={17} />
            </span>
          </div>
          <strong>
            {xp}
            <small> XP</small>
          </strong>
          <div className="progress-track">
            <i style={{ width: `${xp % 100}%` }} />
          </div>
          <span>
            {100 - (xp % 100)} XP to level {Math.floor(xp / 100) + 2} ·{" "}
            {completed.length} quests complete
          </span>
        </article>
      </section>
      <div className="dashboard-grid">
        <section className="panel spending-panel">
          <div className="section-title">
            <h2>Where it’s going</h2>
            <span className="subtle">Imported period</span>
          </div>
          {categoryData.length ? (
            <div className="spending-content">
              <div
                className="donut"
                style={{ background: `conic-gradient(${gradient})` }}
              >
                <div>
                  <span>DEBIT SPENDING</span>
                  <strong>{formatMoney(debitTotal)}</strong>
                  <small>Before refunds</small>
                </div>
              </div>
              <div className="legend">
                {categoryData.slice(0, 5).map(([category, value], i) => (
                  <div key={category}>
                    <span className="legend-label">
                      <i style={{ background: colors[i % colors.length] }} />
                      {category}
                    </span>
                    <strong>{formatMoney(value)}</strong>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="empty-chart">
              <div className="empty-ring">
                <Wallet size={28} />
              </div>
              <p>Your money picture starts with one import.</p>
              <button
                className="text-button"
                disabled={busy}
                onClick={() => void onSample()}
              >
                Try the sample CSV <ArrowRight size={15} />
              </button>
            </div>
          )}
          <div className="panel-footer">
            <ShieldCheck size={14} />
            {data?.summary.from
              ? `${data.summary.from} – ${data.summary.to} · 1 account · ${data.summary.count} transactions`
              : "One account per workspace · INR only"}
          </div>
        </section>
        <section className="panel next-win">
          <div className="section-title">
            <h2>Your next small win</h2>
            <span className="tag">+30 XP</span>
          </div>
          {active[0] ? (
            <QuestCard quest={active[0]} busy={busy} onCheckIn={onQuest} />
          ) : eligible[0] ? (
            <>
              <div className="discovery-icon">
                <Search size={24} />
              </div>
              <h3>{eligible[0].title}</h3>
              <p>{eligible[0].description}</p>
              <div className="win-actions">
                <button
                  className="primary"
                  disabled={busy}
                  onClick={() => void onAccept(eligible[0])}
                >
                  Accept quest <ArrowRight size={15} />
                </button>
                <button
                  className="text-button"
                  onClick={() => onEvidence(eligible[0])}
                >
                  Why this?
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="discovery-icon">
                <Sprout size={24} />
              </div>
              <h3>
                {completed.length
                  ? "A little progress looks good on you."
                  : "A fresh quest is just an import away."}
              </h3>
              <p>
                {completed.length
                  ? "Head to your quest board to see your completed wins."
                  : "Bring in the sample transactions and Boss will help you find a good place to start."}
              </p>
              <button
                className="text-button"
                onClick={() =>
                  completed.length ? onView("Quest board") : void onSample()
                }
                disabled={busy}
              >
                {completed.length ? "See your wins" : "Find my first quest"}{" "}
                <ArrowRight size={15} />
              </button>
            </>
          )}
        </section>
      </div>
      <section className="coach-strip">
        <span className="coach-orb">
          <MessageCircle size={21} />
        </span>
        <div>
          <strong>A little stuck? Ask Boss.</strong>
          <p>Your friendly money coach speaks your language.</p>
        </div>
        <button
          className="outline-button"
          onClick={() => onView("Money coach")}
        >
          Let’s talk <ArrowRight size={15} />
        </button>
      </section>
    </>
  );
}
