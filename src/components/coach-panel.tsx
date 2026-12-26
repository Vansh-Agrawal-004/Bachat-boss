"use client";

import { ArrowRight, Mic, Sprout, Volume2 } from "lucide-react";

import type { DashboardController } from "./use-dashboard";
export function CoachPanel({
  controller,
}: {
  controller: DashboardController;
}) {
  const {
    view,
    data,
    busy,
    messages,
    message,
    setMessage,
    consent,
    setConsent,
    language,
    setLanguage,
    recording,
    sendMessage,
    startRecording,
    speak,
  } = controller;
  return (
    <>
      {view === "Money coach" && (
        <section className="panel chat-panel">
          <div className="chat-header">
            <span className="coach-orb">
              <Sprout size={25} />
            </span>
            <div>
              <strong>Boss, your money buddy</strong>
              <span>
                {data?.aiConnected
                  ? "Sarvam connected · responses may be imperfect"
                  : "Practice mode · helpful fallback responses"}
              </span>
            </div>
            <select
              aria-label="Coach language"
              value={language}
              onChange={(e) => setLanguage(e.target.value as "en" | "hi")}
            >
              <option value="en">English</option>
              <option value="hi">हिन्दी</option>
            </select>
          </div>
          <div className="chat-messages" aria-live="polite">
            {messages.map((m, i) => (
              <div key={i} className={`chat-message ${m.role}`}>
                <span>{m.role === "coach" ? "BOSS" : "YOU"}</span>
                <p>{m.content}</p>
                {m.role === "coach" && m.source !== "welcome" && (
                  <div className="message-meta">
                    {m.source === "sarvam"
                      ? "Sarvam 105B"
                      : "Built-in guidance"}
                    {consent && data?.aiConnected && (
                      <button
                        className="text-button"
                        disabled={busy}
                        onClick={() => void speak(m.content)}
                      >
                        <Volume2 size={14} /> Listen
                      </button>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
          <div className="chat-controls">
            <label className="consent">
              <input
                type="checkbox"
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
              />
              <span>
                {data?.mode === "playground"
                  ? "I understand this playground uses built-in guidance. Messages stay in this tab; sign in for live Sarvam chat and voice."
                  : "I agree to send my message and a minimal financial summary to Sarvam. Voice sends the recording or response text too."}
              </span>
            </label>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void sendMessage();
              }}
              className="chat-input"
            >
              <input
                aria-label="Message to Boss"
                placeholder={
                  language === "hi"
                    ? "बॉस से पूछें…"
                    : "Ask Boss about your next small win…"
                }
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                maxLength={1000}
              />
              <button
                type="button"
                className={`icon-button ${recording ? "recording" : ""}`}
                aria-label={
                  recording ? "Stop recording" : "Record voice message"
                }
                disabled={!consent || !data?.aiConnected || busy}
                onClick={() => void startRecording()}
              >
                <Mic size={20} />
              </button>
              <button
                className="primary"
                aria-label="Send message"
                disabled={busy || !consent || !message.trim()}
              >
                <ArrowRight size={19} />
              </button>
            </form>
            <p className="micro-copy">
              {recording
                ? "Recording… stops after 20 seconds. Tap the mic to stop."
                : "Boss offers money-habit guidance. Confirm actions on your quest card."}
            </p>
          </div>
        </section>
      )}
    </>
  );
}
