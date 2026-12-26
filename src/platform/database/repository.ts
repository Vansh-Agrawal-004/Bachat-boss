import type { State } from "@/modules/money/domain/types";
export interface Repository {
  read(): Promise<State>;
  /** Must compare expected revision atomically. No partial writes on conflict. */
  save(state: State, expectedRevision: number): Promise<void>;
  clear(): Promise<void>;
}
