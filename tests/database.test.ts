import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import { beforeAll, afterAll, describe, expect, it } from "vitest";
import { emptyState } from "@/modules/money/domain/types";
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
const db = new PGlite();
const owner = "11111111-1111-4111-8111-111111111111",
  other = "22222222-2222-4222-8222-222222222222";
async function asUser(id: string) {
  await db.exec(
    `reset role;set role authenticated;select set_config('request.jwt.claim.sub','${id}',false);`,
  );
}
beforeAll(async () => {
  await db.exec(
    `create role anon;create role authenticated;create schema auth;create table auth.users(id uuid primary key);create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;grant usage on schema auth to authenticated;grant execute on function auth.uid() to authenticated;insert into auth.users values('${owner}'),('${other}');`,
  );
  await db.exec(
    readFileSync("supabase/migrations/202612260001_workspace.sql", "utf8"),
  );
}, 30000);
afterAll(async () => {
  await db.close();
});
describe("actual PostgreSQL migration and persistence", () => {
  it("persists an import and quest atomically using the real SQL RPC", async () => {
    await asUser(owner);
    const state = emptyState();
    const batch = previewImport(state, sampleCsv, sampleMapping);
    commitImport(
      state,
      batch.id,
      batch.rows.map((r) => r.rowNumber),
    );
    const quest = acceptQuest(state, discover(state.transactions)[0].id);
    checkIn(state, quest.id, {
      version: 1,
      action: "reviewed",
      confirmed: true,
    });
    await db.query("select public.save_workspace($1::jsonb,0)", [
      JSON.stringify(state),
    ]);
    const result = await db.query<{ state: typeof state }>(
      "select public.read_workspace() as state",
    );
    expect(result.rows[0].state.revision).toBe(1);
    expect(result.rows[0].state.transactions).toHaveLength(20);
    expect(result.rows[0].state.rewards).toHaveLength(1);
  });
  it("enforces cross-user row isolation and blocks direct writes", async () => {
    await asUser(other);
    expect(
      (await db.query("select * from public.transactions")).rows,
    ).toHaveLength(0);
    expect(
      (
        await db.query<{ state: unknown }>(
          "select public.read_workspace() as state",
        )
      ).rows[0].state,
    ).toBeNull();
    await expect(db.query("delete from public.transactions")).rejects.toThrow(
      /permission denied/,
    );
  });
  it("rejects stale writes with no partial transaction loss", async () => {
    await asUser(owner);
    await expect(
      db.query("select public.save_workspace($1::jsonb,0)", [
        JSON.stringify(emptyState()),
      ]),
    ).rejects.toThrow("CONFLICT");
    expect(
      (await db.query("select * from public.transactions")).rows,
    ).toHaveLength(20);
  });
  it("rejects cross-user relationship references and rolls back the replacement", async () => {
    await asUser(other);
    const otherState = emptyState();
    await db.query("select public.save_workspace($1::jsonb,0)", [
      JSON.stringify(otherState),
    ]);
    await asUser(owner);
    const result = await db.query<{ state: ReturnType<typeof emptyState> }>(
      "select public.read_workspace() as state",
    );
    const state = result.rows[0].state;
    state.transactions[0].accountId = otherState.accountId;
    await expect(
      db.query("select public.save_workspace($1::jsonb,1)", [
        JSON.stringify(state),
      ]),
    ).rejects.toThrow(/foreign key/);
    expect(
      (await db.query("select * from public.transactions")).rows,
    ).toHaveLength(20);
  });
  it("deletes only the current user workspace and cascades financial data", async () => {
    await asUser(owner);
    await db.query("select public.clear_workspace()");
    expect(
      (await db.query("select * from public.transactions")).rows,
    ).toHaveLength(0);
    await asUser(other);
    expect(
      (
        await db.query<{ state: unknown }>(
          "select public.read_workspace() as state",
        )
      ).rows[0].state,
    ).not.toBeNull();
  });
});
