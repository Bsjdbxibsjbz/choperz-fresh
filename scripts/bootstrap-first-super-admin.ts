import { randomUUID } from "node:crypto";
import { stdin, stdout } from "node:process";
import { hashPassword } from "better-auth/crypto";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

function hiddenInput(prompt: string): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!stdin.isTTY || typeof stdin.setRawMode !== "function") {
      reject(new Error("Run this script in the VS Code integrated terminal (interactive TTY required)."));
      return;
    }

    stdout.write(prompt);
    let value = "";
    const previousRawMode = stdin.isRaw;

    const cleanup = () => {
      stdin.off("data", onData);
      stdin.setRawMode(previousRawMode ?? false);
      stdout.write("\n");
    };

    const onData = (chunk: Buffer | string) => {
      const input = chunk.toString("utf8");
      for (const char of input) {
        if (char === "\u0003") {
          cleanup();
          reject(new Error("Setup cancelled."));
          return;
        }
        if (char === "\r" || char === "\n") {
          cleanup();
          resolve(value);
          return;
        }
        if (char === "\u007f" || char === "\b") {
          value = value.slice(0, -1);
        } else if (char >= " ") {
          value += char;
        }
      }
    };

    stdin.setRawMode(true);
    stdin.resume();
    stdin.on("data", onData);
  });
}

async function main() {
  console.log("\nCHOPERZ FRESH — Production Super Admin bootstrap\n");
  console.log("This script does not read your local .env file.");
  console.log("Use the DIRECT / UNPOOLED connection string from the Neon production branch.\n");

  const connectionString = await hiddenInput("Production Neon connection string (hidden): ");
  let databaseUrl: URL;
  try {
    databaseUrl = new URL(connectionString);
  } catch {
    throw new Error("The connection string is not a valid URL.");
  }

  if (
    databaseUrl.protocol !== "postgresql:" &&
    databaseUrl.protocol !== "postgres:"
  ) {
    throw new Error("Expected a PostgreSQL connection string.");
  }
  if (!databaseUrl.hostname.endsWith(".neon.tech")) {
    throw new Error("Refusing to connect: this is not a Neon hostname. No changes were made.");
  }
  if (databaseUrl.hostname.includes("-pooler")) {
    throw new Error("Use the direct/unpooled Neon connection string, not the pooled URL.");
  }

  const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString }),
  });

  try {
    const target = await prisma.$queryRaw<
      Array<{ database_name: string; database_user: string; server_version: string }>
    >`SELECT current_database() AS database_name, current_user AS database_user, version() AS server_version`;

    console.log("\nConnected to Neon:");
    console.log(`Database: ${target[0]?.database_name ?? "unknown"}`);
    console.log(`Database role: ${target[0]?.database_user ?? "unknown"}`);
    console.log("Connection string and password will not be printed.");

    const confirmation = await hiddenInput(
      "\nType PRODUCTION to confirm this is the Choperz Fresh production database: ",
    );
    if (confirmation !== "PRODUCTION") {
      throw new Error("Production confirmation did not match. No changes were made.");
    }

    const name = "FAISAL";
    const username = "faisal";
    const email = "choperzfreshmysore@gmail.com";
    const phoneNumber = "+919880036512";
    const password = await hiddenInput("Choose a NEW password (8–128 characters, hidden): ");
    const passwordConfirmation = await hiddenInput("Re-enter the new password (hidden): ");

    if (password.length < 12 || password.length > 128) {
      throw new Error("Use a password between 12 and 128 characters.");
    }
    if (password !== passwordConfirmation) {
      throw new Error("Passwords do not match. No changes were made.");
    }

    const role = await prisma.role.findUnique({
      where: { name: "SUPER_ADMIN" },
      select: { id: true },
    });
    if (!role) {
      throw new Error("SUPER_ADMIN role is missing. Do not run the full catalogue seed.");
    }

    const existingSuperAdmin = await prisma.staffProfile.findFirst({
      where: { role: { name: "SUPER_ADMIN" } },
      select: { id: true },
    });
    if (existingSuperAdmin) {
      throw new Error("A Super Admin already exists in this database. Bootstrap stopped without changes.");
    }

    const duplicate = await prisma.user.findFirst({
      where: { OR: [{ username }, { email }, { phoneNumber }] },
      select: { id: true },
    });
    if (duplicate) {
      throw new Error("Username, email or mobile number is already registered. No changes were made.");
    }

    const passwordHash = await hashPassword(password);
    const created = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          id: randomUUID(),
          name,
          username,
          displayUsername: username,
          email,
          emailVerified: false,
          phoneNumber,
          phoneNumberVerified: false,
          kind: "STAFF",
        },
        select: { id: true },
      });

      await tx.account.create({
        data: {
          id: randomUUID(),
          accountId: user.id,
          providerId: "credential",
          userId: user.id,
          password: passwordHash,
        },
      });

      const staff = await tx.staffProfile.create({
        data: {
          userId: user.id,
          roleId: role.id,
          outletId: null,
          isActive: true,
        },
        select: { id: true },
      });

      await tx.auditLog.create({
        data: {
          actorId: null,
          action: "BOOTSTRAP_SUPER_ADMIN",
          entity: "StaffProfile",
          entityId: staff.id,
          after: {
            userId: user.id,
            username,
            role: "SUPER_ADMIN",
            isActive: true,
          },
        },
      });

      return { userId: user.id, staffProfileId: staff.id };
    });

    console.log("\nSUCCESS — production Super Admin created.");
    console.log(`Username: ${username}`);
    console.log(`Email: ${email}`);
    console.log(`User ID: ${created.userId}`);
    console.log("Password was never echoed. Save it in your password manager.");
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(
    "\nProduction Super Admin bootstrap failed:",
    error instanceof Error ? error.message : "Unknown error",
  );
  process.exitCode = 1;
});
