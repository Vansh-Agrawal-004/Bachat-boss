import type { State } from "@/modules/money/domain/types";
import { discover } from "@/modules/insights/domain/discover";
import { AppError } from "@/platform/errors";
export function acceptQuest(state: State, insightId: string) {
  const insight = discover(state.transactions).find((i) => i.id === insightId);
  if (!insight)
    throw new AppError(
      "INSIGHT_NOT_FOUND",
      "This discovery is no longer available.",
      404,
    );
  const existing = state.quests.find(
    (q) => q.insightId === insightId && q.status !== "abandoned",
  );
  if (existing) return existing;
  const quest = {
    id: crypto.randomUUID(),
    insightId,
    evidence: structuredClone(insight),
    title:
      insight.kind === "recurring"
        ? `Subscription sleuth: ${insight.merchant}`
        : "Takeaway timeout",
    templateVersion:
      insight.kind === "recurring"
        ? "subscription-review.v1"
        : "spending-pause.v1",
    status: "active" as const,
    version: 1,
    createdAt: new Date().toISOString(),
  };
  state.quests.push(quest);
  return quest;
}
export function checkIn(
  state: State,
  questId: string,
  input: {
    version: number;
    action: "reviewed" | "cancelled" | "skipped";
    amountPaise?: number;
    period?: "one_off" | "monthly";
    confirmed: boolean;
  },
) {
  const quest = state.quests.find((q) => q.id === questId);
  if (!quest) throw new AppError("QUEST_NOT_FOUND", "Quest not found.", 404);
  if (quest.status === "completed") return quest;
  if (quest.status !== "active" || quest.version !== input.version)
    throw new AppError(
      "CONFLICT",
      "This quest changed. Refresh and try again.",
      409,
    );
  if (!input.confirmed)
    throw new AppError(
      "CONFIRMATION_REQUIRED",
      "Confirm the action before saving.",
    );
  const recurring = quest.templateVersion === "subscription-review.v1";
  if (
    (recurring && input.action === "skipped") ||
    (!recurring && input.action === "cancelled")
  )
    throw new AppError(
      "INVALID_ACTION",
      "Choose an action supported by this quest.",
    );
  if (input.action === "reviewed" && input.amountPaise)
    throw new AppError(
      "INVALID_SAVING",
      "A review awards XP without claiming savings.",
    );
  if (input.amountPaise && input.period !== (recurring ? "monthly" : "one_off"))
    throw new AppError(
      "INVALID_PERIOD",
      "The savings period must match this quest.",
    );
  const createdAt = new Date().toISOString();
  const entry = {
    id: crypto.randomUUID(),
    questId,
    action: input.action,
    createdAt,
  };
  state.checkIns.push(entry);
  const awardKey = `quest:${questId}:complete`;
  if (!state.rewards.some((r) => r.awardKey === awardKey))
    state.rewards.push({
      id: crypto.randomUUID(),
      questId,
      awardKey,
      xp: 30,
      createdAt,
    });
  if (input.amountPaise && input.amountPaise > 0)
    state.savings.push({
      id: crypto.randomUUID(),
      questId,
      checkInId: entry.id,
      amountPaise: input.amountPaise,
      basis: "user_reported",
      period: input.period!,
      createdAt,
    });
  quest.status = "completed";
  quest.version += 1;
  quest.completedAt = createdAt;
  return quest;
}
