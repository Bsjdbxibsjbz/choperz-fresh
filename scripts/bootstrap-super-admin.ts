import "dotenv/config";

import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { hashPassword } from "better-auth/crypto";
import { createInterface } from "node:readline/promises";
import { stdin, stdout } from "node:process";
import { randomUUID } from "node:crypto";

async function main() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("DATABASE_URL is missing from your .env file.");

  const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString }),
  });
  const terminal = createInterface({ input: stdin, output: stdout });

  try {
    console.log("\nCHOPERZ FRESH - Super Admin Password Setup\n");
    const username = (await terminal.question("Super Admin username: ")).trim().toLowerCase();
    const email = (await terminal.question("Super Admin email: ")).trim().toLowerCase();
    const password = await terminal.question("New password (minimum 8 characters): ");

    if (!/^[a-z0-9_.-]{3,24}$/.test(username)) {
      throw new Error("Username must be 3-24 characters: letters, numbers, dot, underscore or hyphen.");
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new Error("Enter a valid email address.");
    }
    if (password.length < 8 || password.length > 128) {
      throw new Error("Password must be between 8 and 128 characters.");
    }

    const superAdmin = await prisma.staffProfile.findFirst({
      where: { role: { name: "SUPER_ADMIN" } },
      select: { userId: true, user: { select: { id: true, email: true, username: true } } },
    });
    if (!superAdmin) {
      throw new Error("No existing Super Admin was found. This script will not create or replace one.");
    }

    const duplicate = await prisma.user.findFirst({
      where: {
        OR: [{ username }, { email }],
        NOT: { id: superAdmin.userId },
      },
      select: { id: true },
    });
    if (duplicate) throw new Error("That username or email is already used by another account.");

    const passwordHash = await hashPassword(password);

    await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: superAdmin.userId },
        data: {
          username,
          displayUsername: username,
          email,
        },
      });

      const credential = await tx.account.findFirst({
        where: { userId: superAdmin.userId, providerId: "credential" },
        select: { id: true },
      });

      if (credential) {
        await tx.account.update({
          where: { id: credential.id },
          data: { accountId: superAdmin.userId, password: passwordHash },
        });
      } else {
        await tx.account.create({
          data: {
            id: randomUUID(),
            accountId: superAdmin.userId,
            providerId: "credential",
            userId: superAdmin.userId,
            password: passwordHash,
          },
        });
      }
    });

    console.log("\nSUCCESS: Existing Super Admin credentials updated.");
    console.log("The original user ID, staff profile, role, permissions and related records were preserved.");
    console.log("Sign in at /admin/login using the new username, email or existing mobile number.");
  } finally {
    terminal.close();
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error("\nSuper Admin setup failed:", error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
