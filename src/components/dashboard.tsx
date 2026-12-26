"use client";

import Link from "next/link";
import { Mascot } from "./mascot";

import { OverviewPanel } from "./overview-panel";

import {
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  Flame,
  LayoutDashboard,
  Leaf,
  LoaderCircle,
  Menu,
  MessageCircle,
  Plus,
  Settings,
  ShieldCheck,
  Sprout,
  Target,
  Wallet,
  X,
} from "lucide-react";

import type { View } from "./contracts";
import { api } from "./api";
import { useDashboard } from "./use-dashboard";
import { QuestDialog } from "./quest-dialog";
import { EvidenceDialog } from "./evidence-dialog";
import { ImportDialog } from "./import-dialog";
import { SettingsPanel } from "./settings-panel";
import { CoachPanel } from "./coach-panel";
import { QuestsPanel } from "./quests-panel";
import { MoneyPanel } from "./money-panel";
const views: { label: View; icon: typeof Wallet }[] = [
  { label: "Overview", icon: LayoutDashboard },
  { label: "My money", icon: Wallet },
  { label: "Quest board", icon: Target },
  { label: "Money coach", icon: MessageCircle },
];
export function Dashboard() {
  const controller = useDashboard();
  const {
    appMode,
    view,
    setView,
    data,
    error,
    setError,
    notice,
    setNotice,
    busy,
    loading,
    signedOut,
    setImportOpen,
    setPreview,
    setCsv,
    setEvidence,
    email,
    setEmail,
    sent,
    setSent,
    mobile,
    setMobile,
    run,
    loadSample,
    accept,
    xp,
    active,
    openQuest,
  } = controller;
  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobile ? "open" : ""}`}>
        <Link className="brand" href="/" aria-label="Bachat Boss home">
          <span className="brand-icon">
            <Sprout size={25} />
          </span>
          <span>
            bachat<span className="brand-light">boss</span>
            <span className="brand-dot">.</span>
          </span>
        </Link>
        <div className="workspace-tag">
          <span className="status-dot" /> YOUR MONEY, YOUR PACE
        </div>
        <nav aria-label="Main navigation">
          {views.map(({ label, icon: Icon }) => (
            <button
              key={label}
              className={`nav-item ${view === label ? "selected" : ""}`}
              onClick={() => {
                setView(label);
                setMobile(false);
              }}
            >
              <Icon size={19} />
              {label}
              {label === "Quest board" && active.length > 0 && (
                <span className="nav-count">{active.length}</span>
              )}
              {label === "Money coach" && <span className="new-label">AI</span>}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="buddy-card">
            <Mascot small />
            <h3>A little better, every day.</h3>
            <p>Big goals start with small money wins.</p>
            <button onClick={() => setView("Quest board")}>
              Find your next win <ArrowRight size={14} />
            </button>
          </div>
          <button
            className={`nav-item ${view === "Settings" ? "selected" : ""}`}
            onClick={() => setView("Settings")}
          >
            <Settings size={18} />
            Settings
          </button>
          <div className="profile">
            <div className="avatar">Y</div>
            <div>
              <strong>Your workspace</strong>
              <span>
                {(data?.mode ?? appMode) === "supabase"
                  ? "Private account"
                  : appMode === "demo"
                    ? "Synthetic demo"
                    : "Connecting…"}
              </span>
            </div>
            <ShieldCheck size={17} />
          </div>
        </div>
      </aside>
      <div className="main-shell">
        <header className="topbar">
          <div className="breadcrumbs">
            <button
              className="icon-button mobile-toggle"
              aria-label="Toggle navigation"
              onClick={() => setMobile(!mobile)}
            >
              <Menu size={20} />
            </button>
            <span>Your workspace</span>
            <ChevronRight size={13} />
            <strong>{view}</strong>
          </div>
          <div className="header-right">
            <span className="chip">
              <Flame size={15} /> Level {Math.floor(xp / 100) + 1}
            </span>
            <span className="avatar small-avatar">Y</span>
          </div>
        </header>
        <main className="main-content">
          <div className="mode-banner">
            <span>
              <span className="status-dot" />
              {(data?.mode ?? appMode) === "supabase"
                ? signedOut
                  ? "Private workspace · Sign in to continue"
                  : "Private workspace · INR"
                : appMode === "demo"
                  ? "Try the synthetic demo · No real bank data · Resets on restart"
                  : "Connecting your workspace…"}
            </span>
            <span className="hide-mobile">
              Built for small wins <Leaf size={13} />
            </span>
          </div>
          {error && (
            <div className="alert error" role="alert">
              {error}
              <button aria-label="Dismiss error" onClick={() => setError("")}>
                <X size={16} />
              </button>
            </div>
          )}
          {notice && (
            <div className="alert success" role="status">
              <CheckCircle2 size={17} />
              {notice}
              <button aria-label="Dismiss notice" onClick={() => setNotice("")}>
                <X size={16} />
              </button>
            </div>
          )}
          {loading ? (
            <div className="loading">
              <LoaderCircle className="spin" />
              Getting your workspace ready…
            </div>
          ) : signedOut ? (
            <section className="login panel">
              <span className="eyebrow">YOUR PRIVATE MONEY SPACE</span>
              <h1>Welcome to Bachat Boss.</h1>
              <p>Sign in with a secure email link to get started.</p>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void run(async () => {
                    await api("auth/login", "POST", { email });
                    setSent(true);
                  });
                }}
              >
                <label>
                  Email address
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                  />
                </label>
                <button className="primary" disabled={busy}>
                  Send sign-in link
                </button>
              </form>
              {sent && (
                <p className="positive">
                  Check your email for the sign-in link.
                </p>
              )}
            </section>
          ) : (
            <>
              <section className="page-heading">
                <div>
                  <div className="eyebrow">
                    {view === "Overview"
                      ? "A FRESH START FOR YOUR MONEY"
                      : view === "Quest board"
                        ? "SMALL ACTIONS. MEANINGFUL PROGRESS."
                        : view === "Money coach"
                          ? "A FRIENDLY NUDGE, WHEN YOU NEED IT"
                          : "YOUR MONEY, A LITTLE CLEARER"}
                  </div>
                  <h1>
                    {view === "Overview"
                      ? "Small wins. Real progress."
                      : view === "My money"
                        ? "Meet your money."
                        : view === "Quest board"
                          ? "Your next win awaits."
                          : view === "Money coach"
                            ? "Let’s talk money."
                            : "Make yourself at home."}
                  </h1>
                  <p>
                    {view === "Overview"
                      ? "A clearer picture, a tiny challenge, and a little more in your corner."
                      : view === "Quest board"
                        ? "Choose something achievable. Go at your own pace."
                        : view === "Money coach"
                          ? "Make sense of your spending, in your own words."
                          : "A little clarity goes a long way."}
                  </p>
                </div>
                {view !== "Money coach" && view !== "Settings" && (
                  <button
                    className="primary"
                    onClick={() => {
                      setPreview(null);
                      setCsv("");
                      setImportOpen(true);
                    }}
                  >
                    <Plus size={17} /> Add transactions
                  </button>
                )}
              </section>
              {view === "Overview" && (
                <OverviewPanel
                  data={data}
                  busy={busy}
                  onView={setView}
                  onSample={loadSample}
                  onAccept={accept}
                  onEvidence={setEvidence}
                  onQuest={openQuest}
                />
              )}
              <MoneyPanel controller={controller} />
              <QuestsPanel controller={controller} />
              <CoachPanel controller={controller} />
              <SettingsPanel controller={controller} />
            </>
          )}
          <footer className="footer">
            <span>
              <Sprout size={14} /> A little more clarity. A little more you.
            </span>
            <span>Made for the Sarvam Year-End Hackathon</span>
          </footer>
        </main>
      </div>
      <ImportDialog controller={controller} />
      <EvidenceDialog controller={controller} />
      <QuestDialog controller={controller} />
    </div>
  );
}
