"use client";
import { useCallback, useEffect, useRef, useState } from "react";

import {
  type ImportBatch,
  type Insight,
  type Quest,
} from "@/modules/money/domain/types";
import { parsePaise } from "@/modules/money/domain/money";
import { sampleCsv, sampleMapping } from "@/modules/imports/application/sample";
import type { Mapping } from "@/modules/imports/application/parse-csv";
import type { View, Overview, Chat } from "./contracts";
import { api } from "./api";
export function useDashboard() {
  const [judgeLoginEnabled, setJudgeLoginEnabled] = useState(false);
  const [appMode, setAppMode] = useState<"demo" | "supabase" | null>(null);
  const [view, setView] = useState<View>("Overview"),
    [data, setData] = useState<Overview | null>(null),
    [error, setError] = useState(""),
    [notice, setNotice] = useState(""),
    [busy, setBusy] = useState(false),
    [loading, setLoading] = useState(true),
    [signedOut, setSignedOut] = useState(false);
  const [importOpen, setImportOpen] = useState(false),
    [preview, setPreview] = useState<ImportBatch | null>(null),
    [selectedRows, setSelectedRows] = useState<number[]>([]),
    [csv, setCsv] = useState(""),
    [headers, setHeaders] = useState<string[]>([]),
    [mapping, setMapping] = useState<Mapping>(sampleMapping);
  const [evidence, setEvidence] = useState<Insight | null>(null),
    [quest, setQuest] = useState<Quest | null>(null),
    [action, setAction] = useState<"reviewed" | "cancelled" | "skipped">(
      "reviewed",
    ),
    [amount, setAmount] = useState(""),
    [confirmed, setConfirmed] = useState(false);
  const [query, setQuery] = useState(""),
    [mobile, setMobile] = useState(false);
  const [messages, setMessages] = useState<Chat[]>([
      {
        role: "coach",
        content:
          "Hey, I’m Boss. Let’s find your next small money win. Pick a quest, or ask me where to start.",
        source: "welcome",
      },
    ]),
    [message, setMessage] = useState(""),
    [consent, setConsent] = useState(false),
    [language, setLanguage] = useState<"en" | "hi">("en"),
    [recording, setRecording] = useState(false);
  const recorder = useRef<MediaRecorder | null>(null),
    timer = useRef<ReturnType<typeof setTimeout> | null>(null),
    player = useRef<HTMLAudioElement | null>(null);
  useEffect(
    () => () => {
      recorder.current?.stream.getTracks().forEach((t) => t.stop());
      if (timer.current) clearTimeout(timer.current);
      player.current?.pause();
    },
    [],
  );
  const refresh = useCallback(async () => {
    try {
      setData(await api<Overview>("overview"));
      setSignedOut(false);
    } catch (e) {
      const text = (e as Error).message;
      if (text.includes("Sign in")) setSignedOut(true);
      else setError(text);
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    let active = true;
    api<{ mode: "demo" | "supabase"; judgeLoginEnabled?: boolean }>("config")
      .then((config) => {
        if (active) {
          setAppMode(config.mode);
          setJudgeLoginEnabled(Boolean(config.judgeLoginEnabled));
        }
      })
      .catch(() => {
        /* overview reports configuration failures */
      });
    api<Overview>("overview")
      .then((result) => {
        if (active) {
          setData(result);
          if (
            new URLSearchParams(window.location.search).get("auth") === "failed"
          ) {
            setError(
              "That sign-in link expired or could not be verified. Request a fresh link and open it in the same browser.",
            );
          }
        }
      })
      .catch((e) => {
        if (active) {
          if (e.message.includes("Sign in")) setSignedOut(true);
          else setError(e.message);
          if (
            new URLSearchParams(window.location.search).get("auth") === "failed"
          ) {
            setError(
              "That sign-in link expired or could not be verified. Request a fresh link and open it in the same browser.",
            );
          }
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);
  async function run(work: () => Promise<void>) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await work();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function previewCsv(text: string, fields: Mapping) {
    const batch = await api<ImportBatch>("imports/preview", "POST", {
      csv: text,
      mapping: fields,
    });
    setPreview(batch);
    setSelectedRows(
      batch.rows
        .filter((r) => r.transaction && !r.duplicate)
        .map((r) => r.rowNumber),
    );
  }
  async function loadSample() {
    setImportOpen(true);
    await run(() => previewCsv(sampleCsv, sampleMapping));
  }
  async function accept(insight: Insight) {
    await run(async () => {
      await api("quests", "POST", { insightId: insight.id });
      await refresh();
      setNotice("Quest accepted. Your next small win is ready.");
      setView("Quest board");
    });
  }
  async function finishQuest() {
    if (!quest) return;
    await run(async () => {
      const recurring = quest.templateVersion === "subscription-review.v1";
      await api(`quests/${quest.id}/check-ins`, "POST", {
        version: quest.version,
        action,
        confirmed,
        ...(amount && action !== "reviewed"
          ? {
              amountPaise: parsePaise(amount),
              period: recurring ? "monthly" : "one_off",
            }
          : {}),
      });
      setQuest(null);
      await refresh();
      setNotice("Small win unlocked! +30 XP. Nicely done.");
    });
  }
  async function sendMessage(text = message) {
    if (!text.trim()) return;
    await run(async () => {
      setMessages((m) => [...m, { role: "user", content: text }]);
      setMessage("");
      const result = await api<{ reply: string; source: string }>(
        "coach/messages",
        "POST",
        { message: text, language, consent },
      );
      setMessages((m) => [
        ...m,
        { role: "coach", content: result.reply, source: result.source },
      ]);
    });
  }
  async function startRecording() {
    if (recording) {
      recorder.current?.stop();
      return;
    }
    await run(async () => {
      if (!consent || !data?.aiConnected)
        throw new Error(
          "Connect Sarvam and confirm consent before using voice.",
        );
      if (
        !navigator.mediaDevices?.getUserMedia ||
        typeof MediaRecorder === "undefined"
      )
        throw new Error(
          "This browser does not support recording. Use text instead.",
        );
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const media = new MediaRecorder(stream);
      recorder.current = media;
      const chunks: Blob[] = [];
      media.ondataavailable = (e) => chunks.push(e.data);
      media.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        setRecording(false);
        if (timer.current) clearTimeout(timer.current);
        void run(async () => {
          const form = new FormData();
          form.set(
            "file",
            new Blob(chunks, { type: media.mimeType }),
            "check-in.webm",
          );
          form.set("consent", "true");
          const res = await fetch("/api/voice/transcribe", {
            method: "POST",
            body: form,
          });
          const result = await res.json();
          if (!res.ok)
            throw new Error(result.error?.message ?? "Transcription failed.");
          setMessage(result.transcript);
          setNotice("Transcript ready. Review it before sending.");
        });
      };
      media.start();
      setRecording(true);
      timer.current = setTimeout(
        () => media.state === "recording" && media.stop(),
        20_000,
      );
    });
  }
  async function speak(text: string) {
    await run(async () => {
      const result = await api<{ audio: string }>("voice/speak", "POST", {
        text,
        language,
        consent,
      });
      player.current?.pause();
      player.current = new Audio(`data:audio/wav;base64,${result.audio}`);
      await player.current.play();
    });
  }
  const xp = data?.xp ?? 0,
    active = data?.quests.filter((q) => q.status === "active") ?? [],
    completed = data?.quests.filter((q) => q.status === "completed") ?? [];
  const monthly =
    data?.savings
      .filter((s) => s.period === "monthly")
      .reduce((sum, s) => sum + s.amountPaise, 0) ?? 0;
  const oneOff =
    data?.savings
      .filter((s) => s.period === "one_off")
      .reduce((sum, s) => sum + s.amountPaise, 0) ?? 0;
  const eligible =
    data?.insights.filter(
      (i) =>
        !data.quests.some(
          (q) => q.insightId === i.id && q.status !== "abandoned",
        ),
    ) ?? [];
  function openQuest(q: Quest) {
    setQuest(q);
    setAction("reviewed");
    setAmount("");
    setConfirmed(false);
  }

  return {
    judgeLoginEnabled,
    appMode,
    view,
    setView,
    data,
    setData,
    error,
    setError,
    notice,
    setNotice,
    busy,
    setBusy,
    loading,
    setLoading,
    signedOut,
    setSignedOut,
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
    evidence,
    setEvidence,
    quest,
    setQuest,
    action,
    setAction,
    amount,
    setAmount,
    confirmed,
    setConfirmed,
    query,
    setQuery,
    mobile,
    setMobile,
    messages,
    setMessages,
    message,
    setMessage,
    consent,
    setConsent,
    language,
    setLanguage,
    recording,
    setRecording,
    recorder,
    timer,
    player,
    refresh,
    run,
    previewCsv,
    loadSample,
    accept,
    finishQuest,
    sendMessage,
    startRecording,
    speak,
    xp,
    active,
    completed,
    monthly,
    oneOff,
    eligible,
    openQuest,
  };
}
export type DashboardController = ReturnType<typeof useDashboard>;
