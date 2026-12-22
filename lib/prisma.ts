import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  __campusbitePrisma?: PrismaClient;
};

/**
 * Returns a shared PrismaClient instance when DATABASE_URL is configured,
 * or null when running in offline/no-database preview mode.
 */
export function getPrismaClient(): PrismaClient | null {
  if (!process.env.DATABASE_URL) {
    return null;
  }

  if (!globalForPrisma.__campusbitePrisma) {
    globalForPrisma.__campusbitePrisma = new PrismaClient({
      log: process.env.NODE_ENV === "development" ? ["error"] : [],
    });
  }

  return globalForPrisma.__campusbitePrisma;
}
