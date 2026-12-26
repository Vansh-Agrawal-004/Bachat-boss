"use client";

import {
  emptyState,
  type ImportBatch,
  type State,
} from "@/modules/money/domain/types";
import { summarize } from "@/modules/money/domain/money";
import { discover } from "@/modules/insights/domain/discover";
import { commitImport } from "@/modules/imports/application/commit-import";
import { sampleCsv, sampleMapping } from "@/modules/imports/application/sample";
import {
  acceptQuest,
  checkIn,
} from "@/modules/quests/application/quest-service";

const storageKey = "bachat-boss:playground:v1";

/** Browser-only synthetic sandbox. Never sends financial state or messages to a server. */
export async function playgroundApi<T>(
  path: string,
  method: string,
  input?: unknown,
): Promise<T> {
  if (path === "config") return { mode: "demo", aiConnected: false } as T;
  const stored = sessionStorage.getItem(storageKey);
  let state: State;
  try {
    state = stored ? (JSON.parse(stored) as State) : emptyState();
  } catch {
    throw new Error(
      "Sample progress could not be read. Close this tab and open the playground again.",
    );
  }
  let result: unknown;
  const parts = path.split("/");
  if (path === "overview" && method === "GET") {
    return {
      mode: "playground",
      revision: state.revision,
      summary: summarize(state.transactions),
      transactions: state.transactions,
      insights: discover(state.transactions),
      quests: state.quests,
      savings: state.savings,
      rewards: state.rewards,
      xp: state.rewards.reduce((total, reward) => total + reward.xp, 0),
      aiConnected: false,
    } as T;
  }
  if (path === "account/export" && method === "GET") return state as T;
  if (path === "account/data" && method === "DELETE") {
    sessionStorage.removeItem(storageKey);
    return { deleted: true } as T;
  }
  if (path === "imports/preview" && method === "POST") {
    const data = input as { csv: string; mapping: typeof sampleMapping };
    if (
      data.csv !== sampleCsv ||
      JSON.stringify(data.mapping) !== JSON.stringify(sampleMapping)
    )
      throw new Error(
        "The playground accepts the included sample only. Sign in to import your own CSV.",
      );
    if (state.imports.some((batch) => batch.status === "committed"))
      throw new Error(
        "This sample is already imported. Clear sample progress in Settings to start again.",
      );
    const response = await fetch("/api/demo-sample");
    if (!response.ok)
      throw new Error("Could not load the sample. Please try again.");
    const batch: ImportBatch = await response.json();
    batch.id = crypto.randomUUID();
    batch.accountId = state.accountId;
    batch.createdAt = new Date().toISOString();
    batch.expiresAt = new Date(Date.now() + 3600_000).toISOString();
    state.imports = [batch];
    result = batch;
  } else if (
    parts[0] === "imports" &&
    parts[2] === "commit" &&
    method === "POST"
  ) {
    result = commitImport(
      state,
      parts[1],
      (input as { includedRows: number[] }).includedRows,
    );
  } else if (path === "quests" && method === "POST") {
    result = acceptQuest(state, (input as { insightId: string }).insightId);
  } else if (
    parts[0] === "quests" &&
    parts[2] === "check-ins" &&
    method === "POST"
  ) {
    result = checkIn(state, parts[1], input as Parameters<typeof checkIn>[2]);
  } else if (
    parts[0] === "transactions" &&
    parts[2] === "category" &&
    method === "PATCH"
  ) {
    const data = input as {
      revision: number;
      category: State["transactions"][number]["category"];
    };
    if (data.revision !== state.revision)
      throw new Error("Sample progress changed. Refresh and try again.");
    const transaction = state.transactions.find((t) => t.id === parts[1]);
    if (!transaction) throw new Error("Sample transaction not found.");
    if (data.category === "Refund" && transaction.direction !== "credit")
      throw new Error("A refund must be a credit.");
    transaction.category = data.category;
    result = transaction;
  } else if (path === "coach/messages" && method === "POST") {
    const data = input as { consent: boolean; language: "en" | "hi" };
    if (!data.consent)
      throw new Error("Please confirm the playground guidance notice.");
    return {
      reply:
        data.language === "hi"
          ? "इस नमूने में एक सदस्यता की समीक्षा करें या एक बार बाहर से खाना मँगाने के बजाय घर पर खाना बनाएँ। समीक्षा पर XP मिलता है; बचत तभी दर्ज करें जब आपने सच में कदम उठाया हो। यह पहले से लिखी गई सलाह है। लाइव Sarvam के लिए साइन इन करें।"
          : "Try reviewing one sample subscription, or choose one meal to cook at home. A review earns XP without claiming savings. Record a saving only after taking an action. This is built-in sample guidance; sign in to use the live Sarvam coach.",
      source: "fallback",
      model: null,
    } as T;
  } else throw new Error("This feature is available in the signed-in app.");
  state.revision += 1;
  sessionStorage.setItem(storageKey, JSON.stringify(state));
  return result as T;
}
