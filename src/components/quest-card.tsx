"use client";
import { Check, Search, Zap, ArrowRight } from "lucide-react";
import type { Quest } from "@/modules/money/domain/types";
export function QuestCard({
  quest,
  busy,
  onCheckIn,
}: {
  quest: Quest;
  busy: boolean;
  onCheckIn: (quest: Quest) => void;
}) {
  return (
    <article className="quest-card" key={quest.id}>
      <div
        className={`quest-symbol ${quest.status === "completed" ? "complete" : ""}`}
      >
        {quest.status === "completed" ? (
          <Check size={21} />
        ) : (
          <Search size={21} />
        )}
      </div>
      <div className="quest-body">
        <div className="eyebrow">
          {quest.status === "completed"
            ? "QUEST COMPLETE"
            : "YOUR NEXT SMALL WIN"}
        </div>
        <h3>{quest.title}</h3>
        <p>
          {quest.status === "completed"
            ? "One thoughtful money decision. That counts."
            : "Review, decide, and check in. Every useful step counts."}
        </p>
        <div className="quest-bottom">
          <span className="xp">
            <Zap size={13} /> 30 XP
          </span>
          {quest.status === "active" && (
            <button
              className="text-button"
              disabled={busy}
              onClick={() => onCheckIn(quest)}
            >
              Check in <ArrowRight size={15} />
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
