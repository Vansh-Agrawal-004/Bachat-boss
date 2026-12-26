import { describe, it, expect } from "vitest";
import { parsePaise, summarize } from "@/modules/money/domain/money";
import { emptyState } from "@/modules/money/domain/types";
import { parseCsv } from "@/modules/imports/application/parse-csv";
import { sampleCsv, sampleMapping } from "@/modules/imports/application/sample";
import {
  previewImport,
  commitImport,
} from "@/modules/imports/application/import-service";
import { discover } from "@/modules/insights/domain/discover";
import {
  acceptQuest,
  checkIn,
} from "@/modules/quests/application/quest-service";
import { demoRepository } from "@/platform/database/demo";
function imported() {
  const state = emptyState();
  const batch = previewImport(state, sampleCsv, sampleMapping);
  commitImport(
    state,
    batch.id,
    batch.rows.map((r) => r.rowNumber),
  );
  return state;
}
describe("financial correctness", () => {
  it("parses exact paise and rejects floating precision and signed/invalid amounts", () => {
    expect(parsePaise("₹1,999.09")).toBe(199909);
    for (const v of ["1.999", "-2", "1e3", "NaN", "0"])
      expect(() => parsePaise(v)).toThrow();
  });
  it("excludes transfers and treats refunds as spending reductions", () => {
    const state = imported();
    const totals = summarize(state.transactions);
    expect(totals.count).toBe(20);
    expect(totals.incomePaise).toBe(13000000);
    expect(totals.spendingPaise).toBe(4271500);
    expect(totals.netCashFlowPaise).toBe(8728500);
  });
  it("rejects invalid dates and requires explicit date formats", () => {
    const csv = "date,description,amount,direction\n31/02/2026,Shop,12,debit";
    expect(
      parseCsv(
        csv,
        { ...sampleMapping, category: undefined, dateFormat: "DD/MM/YYYY" },
        new Set(),
      ).rows[0].errors,
    ).toHaveLength(1);
  });
  it("flags identical legitimate payments for review instead of dropping them", () => {
    const csv =
      "date,description,amount,direction\n2026-12-01,Cafe,100,debit\n2026-12-01,Cafe,100,debit";
    const result = parseCsv(
      csv,
      { ...sampleMapping, category: undefined },
      new Set(),
    );
    expect(result.rows).toHaveLength(2);
    expect(result.rows.map((r) => r.duplicate)).toEqual([false, true]);
  });
});
describe("essential spending", () => {
  it("does not turn rent into a subscription cancellation quest", () => {
    expect(
      discover(imported().transactions)
        .filter((i) => i.kind === "recurring")
        .every((i) => i.merchant !== "Rent"),
    ).toBe(true);
  });
});
describe("import and quest lifecycle", () => {
  it("is retry-safe and clears committed preview details", () => {
    const state = emptyState();
    const batch = previewImport(state, sampleCsv, sampleMapping);
    const selected = batch.rows.map((r) => r.rowNumber);
    commitImport(state, batch.id, selected);
    commitImport(state, batch.id, selected);
    expect(state.transactions).toHaveLength(20);
    expect(batch.rows).toHaveLength(0);
    expect(() => previewImport(state, sampleCsv, sampleMapping)).toThrow(
      "already imported",
    );
  });
  it("rejects invalid row selection without partial writes", () => {
    const state = emptyState();
    const batch = previewImport(state, sampleCsv, sampleMapping);
    expect(() => commitImport(state, batch.id, [2, 999])).toThrow();
    expect(state.transactions).toHaveLength(0);
  });
  it("links evidence, awards XP once and keeps reported recurring reductions separate", () => {
    const state = imported();
    const insight = discover(state.transactions).find(
      (i) => i.merchant === "Spotify",
    )!;
    expect(insight.transactionIds).toHaveLength(2);
    const quest = acceptQuest(state, insight.id);
    expect(acceptQuest(state, insight.id).id).toBe(quest.id);
    const request = {
      version: 1,
      action: "cancelled" as const,
      amountPaise: 11900,
      period: "monthly" as const,
      confirmed: true,
    };
    checkIn(state, quest.id, request);
    checkIn(state, quest.id, request);
    expect(state.rewards).toHaveLength(1);
    expect(state.rewards[0].xp).toBe(30);
    expect(state.savings).toMatchObject([
      { amountPaise: 11900, period: "monthly", basis: "user_reported" },
    ]);
  });
  it("awards review XP without savings and rejects stale transitions", () => {
    const state = imported();
    const quest = acceptQuest(state, discover(state.transactions)[0].id);
    expect(() =>
      checkIn(state, quest.id, {
        version: 99,
        action: "reviewed",
        confirmed: true,
      }),
    ).toThrow();
    checkIn(state, quest.id, {
      version: 1,
      action: "reviewed",
      confirmed: true,
    });
    expect(state.savings).toHaveLength(0);
    expect(state.rewards).toHaveLength(1);
  });
  it("rejects inappropriate actions and savings claims", () => {
    const state = imported();
    const quest = acceptQuest(state, discover(state.transactions)[0].id);
    expect(() =>
      checkIn(state, quest.id, {
        version: 1,
        action: "reviewed",
        amountPaise: 500,
        confirmed: true,
      }),
    ).toThrow();
    expect(() =>
      checkIn(state, quest.id, {
        version: 1,
        action: "cancelled",
        amountPaise: 500,
        period: "one_off",
        confirmed: true,
      }),
    ).toThrow();
  });
  it("isolates demo users and atomically rejects stale saves", async () => {
    const one = demoRepository(crypto.randomUUID()),
      two = demoRepository(crypto.randomUUID());
    const state = await one.read();
    state.rewards.push({
      id: crypto.randomUUID(),
      questId: "q",
      awardKey: "a",
      xp: 30,
      createdAt: new Date().toISOString(),
    });
    await one.save(state, 0);
    expect((await two.read()).rewards).toHaveLength(0);
    await expect(one.save(state, 0)).rejects.toThrow("changed");
    expect((await one.read()).rewards).toHaveLength(1);
  });
});
