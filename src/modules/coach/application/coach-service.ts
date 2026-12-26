import type { State } from "@/modules/money/domain/types";
import { summarize } from "@/modules/money/domain/money";
import { discover } from "@/modules/insights/domain/discover";
import { chatModel, generateReply } from "@/integrations/sarvam/client";
export async function coach(
  state: State,
  message: string,
  language: "en" | "hi",
) {
  const summary = summarize(state.transactions);
  const insights = discover(state.transactions);
  const started = Date.now();
  let reply: string;
  let outcome = "success";
  try {
    reply = await generateReply(
      {
        count: summary.count,
        coverage: { from: summary.from, to: summary.to },
        incomePaise: summary.incomePaise,
        spendingPaise: summary.spendingPaise,
        categories: summary.byCategory,
        eligibleQuestTypes: [...new Set(insights.map((i) => i.kind))],
        activeQuests: state.quests.filter((q) => q.status === "active").length,
      },
      message,
      language,
    );
  } catch {
    outcome = process.env.SARVAM_API_KEY
      ? "fallback_provider_error"
      : "fallback_not_configured";
    reply =
      language === "hi"
        ? "एक छोटा कदम चुनें: किसी बार-बार होने वाले भुगतान की समीक्षा करें या इस हफ़्ते एक बाहर का खाना छोड़ने की कोशिश करें। खर्च ज़रूरी भी हो सकते हैं—फ़ैसला आपका है। Quest board से शुरू करें।"
        : insights.length
          ? "Start with one small win: review a recurring payment, or try a single takeaway timeout. A recurring charge may still be useful—choose what works for you. Your quest board shows the evidence, and a review earns XP even if you keep the service."
          : "Import a supported CSV to find your first money discovery. Then choose one manageable quest. A review earns XP without claiming that you saved money.";
  }
  state.aiRuns.push({
    id: crypto.randomUUID(),
    model: chatModel(),
    promptVersion: "coach.v1",
    inputVersion: `workspace:${state.revision}`,
    outcome,
    durationMs: Date.now() - started,
    createdAt: new Date().toISOString(),
  });
  return {
    reply,
    source: outcome === "success" ? "sarvam" : "fallback",
    model: outcome === "success" ? chatModel() : null,
  };
}
