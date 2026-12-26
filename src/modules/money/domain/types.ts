export type Direction = "debit" | "credit";
export const categories = [
  "Food & dining",
  "Shopping",
  "Transport",
  "Subscriptions",
  "Bills",
  "Health",
  "Income",
  "Transfer",
  "Refund",
  "Other",
] as const;
export type Category = (typeof categories)[number];
export interface Transaction {
  id: string;
  accountId: string;
  importId: string;
  rowNumber: number;
  date: string;
  description: string;
  amountPaise: number;
  direction: Direction;
  category: Category;
  fingerprint: string;
}
export interface ImportRow {
  rowNumber: number;
  transaction?: Omit<Transaction, "id" | "accountId" | "importId">;
  errors: string[];
  duplicate: boolean;
}
export interface ImportBatch {
  id: string;
  accountId: string;
  fingerprint: string;
  status: "preview" | "committed";
  createdAt: string;
  expiresAt: string;
  rows: ImportRow[];
}
export interface Insight {
  id: string;
  title: string;
  description: string;
  amountPaise: number;
  transactionIds: string[];
  ruleVersion: string;
  merchant: string;
  kind: "recurring" | "spending";
}
export interface Quest {
  evidence: Insight;
  id: string;
  insightId: string;
  title: string;
  templateVersion: string;
  status: "active" | "completed" | "abandoned";
  version: number;
  createdAt: string;
  completedAt?: string;
}
export interface CheckIn {
  id: string;
  questId: string;
  action: "reviewed" | "cancelled" | "skipped";
  createdAt: string;
}
export interface SavingEntry {
  id: string;
  questId: string;
  checkInId: string;
  amountPaise: number;
  basis: "user_reported";
  period: "one_off" | "monthly";
  createdAt: string;
}
export interface RewardEntry {
  id: string;
  questId: string;
  awardKey: string;
  xp: number;
  createdAt: string;
}
export interface AuditEvent {
  id: string;
  action: string;
  entityId: string;
  requestId: string;
  createdAt: string;
}
export interface AiRun {
  id: string;
  model: string;
  promptVersion: string;
  inputVersion: string;
  outcome: string;
  durationMs: number;
  createdAt: string;
}
export interface State {
  revision: number;
  accountId: string;
  transactions: Transaction[];
  imports: ImportBatch[];
  quests: Quest[];
  checkIns: CheckIn[];
  savings: SavingEntry[];
  rewards: RewardEntry[];
  audit: AuditEvent[];
  aiRuns: AiRun[];
}
export const emptyState = (): State => ({
  revision: 0,
  accountId: crypto.randomUUID(),
  transactions: [],
  imports: [],
  quests: [],
  checkIns: [],
  savings: [],
  rewards: [],
  audit: [],
  aiRuns: [],
});
