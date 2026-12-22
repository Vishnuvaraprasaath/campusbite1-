import {
  buildSeedDataset,
  SEED_DATA_VERSION,
  type SeedDataset,
} from "@/lib/seed-data";

const globalForMock = globalThis as unknown as {
  __campusbiteMockStore?: SeedDataset;
  __campusbiteMockStoreVersion?: string;
};

/**
 * Returns the live in-memory fallback store, automatically refreshing
 * whenever SEED_DATA_VERSION changes across Next.js dev hot-reloads.
 */
export function getMockStore(): SeedDataset {
  if (
    !globalForMock.__campusbiteMockStore ||
    globalForMock.__campusbiteMockStoreVersion !== SEED_DATA_VERSION
  ) {
    globalForMock.__campusbiteMockStore = buildSeedDataset(Date.now());
    globalForMock.__campusbiteMockStoreVersion = SEED_DATA_VERSION;
  }
  return globalForMock.__campusbiteMockStore;
}

/**
 * Resets the in-memory store (helpful for deterministic testing or reseeding).
 */
export function resetMockStore(nowMs: number = Date.now()): SeedDataset {
  globalForMock.__campusbiteMockStore = buildSeedDataset(nowMs);
  globalForMock.__campusbiteMockStoreVersion = SEED_DATA_VERSION;
  return globalForMock.__campusbiteMockStore;
}
