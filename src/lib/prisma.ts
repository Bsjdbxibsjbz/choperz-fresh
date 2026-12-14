import "server-only";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function getDatabaseConnectionString() {
  const connectionString = process.env.DATABASE_URL;

  if (!connectionString) {
    throw new Error("DATABASE_URL is required to connect to Neon.");
  }

  // pg-connection-string currently treats "require" as certificate-verified,
  // but warns that this alias will change in a future major release.
  // Make the existing secure behavior explicit without logging or exposing
  // credentials, and preserve all other Neon connection parameters.
  const url = new URL(connectionString);
  url.searchParams.set("sslmode", "verify-full");
  return url.toString();
}

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    adapter: new PrismaPg({
      connectionString: getDatabaseConnectionString(),
    }),
  });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
