import type {
  Insight,
  Quest,
  SavingEntry,
  Transaction,
} from "@/modules/money/domain/types";
export type View =
  "Overview" | "My money" | "Quest board" | "Money coach" | "Settings";
export interface Overview {
  mode: string;
  revision: number;
  summary: {
    incomePaise: number;
    spendingPaise: number;
    netCashFlowPaise: number;
    byCategory: Record<string, number>;
    count: number;
    from: string | null;
    to: string | null;
  };
  transactions: Transaction[];
  insights: Insight[];
  quests: Quest[];
  savings: SavingEntry[];
  xp: number;
  aiConnected: boolean;
}
export interface Chat {
  role: "user" | "coach";
  content: string;
  source?: string;
}
