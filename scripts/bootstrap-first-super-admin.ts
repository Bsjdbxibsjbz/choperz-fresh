import "dotenv/config";
import { randomUUID } from "node:crypto";
import { createInterface } from "node:readline/promises";
import { stdin, stdout } from "node:process";
import { hashPassword } from "better-auth/crypto";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

async function main() {
  const connectionString = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL;
  if (!connectionString) throw new Error("Set DATABASE_URL_UNPOOLED or DATABASE_URL before running this script.");

  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
  const terminal = createInterface({ input: stdin, output: stdout });

  try {
    console.log("\nCHOPERZ FRESH — First Super Admin bootstrap\n");
    const name = (await terminal.question("Full name: " )).trim();
    const username = (await terminal.question("Username (3–24 characters): ")).trim().toLowerCase();
    const email = (await terminal.question("Contact email: ")).trim().toLowerCase();
    const phoneInput = (await terminal.question("Contact mobile (+91...): ")).trim();
    const password = await terminal.question("Password (8–128 characters): ");

    const phoneDigits = phoneInput.replace(/\D/g, "");
    const phoneNumber = phoneDigits.length === 10 ? `+91${phoneDigits}` : phoneInput;

    if (name.length < 2 || name.length > 100) throw new Error("Enter a valid full name.");
    if (!/^[a-z0-9_.-]{3,24}$/.test(username)) throw new Error("Username must be 3–24 characters: lowercase letters, numbers, dot, underscore or hyphen.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("Enter a valid contact email.");
    if (!/^\+[1-9]\d{7,14}$/.test(phoneNumber)) throw new Error("Enter a valid international mobile number.");
    if (password.length < 8 || password.length > 128) throw new Error("Password must be 8–128 characters.");

    const role = await prisma.role.findUnique({ where: { name: "SUPER_ADMIN" }, select: { id: true } });
    if (!role) throw new Error("SUPER_ADMIN role is missing. Do not run the full catalogue seed in production.");

    const existingSuperAdmin = await prisma.staffProfile.findFirst({
      where: { role: { name: "SUPER_ADMIN" } }, select: { id: true },
    });
    if (existingSuperAdmin) throw new Error("A Super Admin already exists. Bootstrap stopped without changes.");

    const duplicate = await prisma.user.findFirst({
      where: { OR: [{ username }, { email }, { phoneNumber }] }, select: { id: true },
    });
    if (duplicate) throw new Error("Username, email or mobile number is already registered.");

    const passwordHash = await hashPassword(password);
    const created = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          id: randomUUID(), name, username, displayUsername: username, email,
          emailVerified: false, phoneNumber, phoneNumberVerified: false, kind: "STAFF",
        },
        select: { id: true },
      });

      await tx.account.create({
        data: {
          id: randomUUID(), accountId: user.id, providerId: "credential",
          userId: user.id, password: passwordHash,
        },
      });

      const staff = await tx.staffProfile.create({
        data: { userId: user.id, roleId: role.id, outletId: null, isActive: true },
        select: { id: true },
      });

      await tx.auditLog.create({
        data: {
          actorId: null, action: "BOOTSTRAP_SUPER_ADMIN", entity: "StaffProfile",
          entityId: staff.id,
          after: { userId: user.id, username, role: "SUPER_ADMIN", isActive: true },
        },
      });
      return { userId: user.id, staffProfileId: staff.id };
    });

    console.log("\nSUCCESS — first Super Admin created.");
    console.log(`Username: ${username}`);
    console.log(`User ID: ${created.userId}`);
    console.log("The password was not printed. Save it in your password manager.");
  } finally {
    terminal.close();
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error("\nSuper Admin bootstrap failed:", error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
