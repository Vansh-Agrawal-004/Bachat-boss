import type { SupabaseClient } from "@supabase/supabase-js";
import type { Repository } from "./repository";
import { emptyState, type State } from "@/modules/money/domain/types";
import { AppError } from "@/platform/errors";
export function supabaseRepository(client: SupabaseClient): Repository {
  return {
    async read() {
      const { data, error } = await client.rpc("read_workspace");
      if (error)
        throw new AppError(
          "STORAGE_UNAVAILABLE",
          "Could not load your workspace.",
          503,
        );
      return data ? (data as State) : emptyState();
    },
    async save(state, expectedRevision) {
      const { error } = await client.rpc("save_workspace", {
        state,
        expected_revision: expectedRevision,
      });
      if (error?.message.includes("CONFLICT"))
        throw new AppError(
          "CONFLICT",
          "Your data changed. Refresh and retry.",
          409,
        );
      if (error)
        throw new AppError(
          "STORAGE_UNAVAILABLE",
          "Your changes could not be saved.",
          503,
        );
    },
    async clear() {
      const { error } = await client.rpc("clear_workspace");
      if (error)
        throw new AppError(
          "STORAGE_UNAVAILABLE",
          "Could not delete workspace data.",
          503,
        );
    },
  };
}
