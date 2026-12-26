import { emptyState, type State } from "@/modules/money/domain/types";
import type { Repository } from "./repository";
import { AppError } from "@/platform/errors";
const globalStore = globalThis as typeof globalThis & {
  bachatDemo?: Map<string, { state: State; touched: number }>;
};
const store = (globalStore.bachatDemo ??= new Map());
export function demoRepository(sessionId: string): Repository {
  const now = Date.now();
  for (const [key, value] of store)
    if (now - value.touched > 24 * 60 * 60 * 1000) store.delete(key);
  if (!store.has(sessionId)) {
    if (store.size >= 1000)
      throw new AppError(
        "DEMO_CAPACITY",
        "Demo is busy. Try again shortly.",
        503,
      );
    store.set(sessionId, { state: emptyState(), touched: now });
  }
  return {
    async read() {
      const entry = store.get(sessionId)!;
      entry.touched = Date.now();
      return structuredClone(entry.state);
    },
    async save(state, revision) {
      const entry = store.get(sessionId)!;
      if (entry.state.revision !== revision)
        throw new AppError(
          "CONFLICT",
          "Your data changed. Refresh and try again.",
          409,
        );
      store.set(sessionId, {
        state: structuredClone({ ...state, revision: revision + 1 }),
        touched: Date.now(),
      });
    },
    async clear() {
      store.set(sessionId, { state: emptyState(), touched: Date.now() });
    },
  };
}
