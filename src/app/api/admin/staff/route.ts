import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { hashPassword } from "better-auth/crypto";
import { prisma } from "@/lib/prisma";
import { requireStaffPermissions } from "@/lib/authorization";

const createStaffSchema = z.object({
  name: z.string().trim().min(2).max(100),
  username: z.string().trim().toLowerCase().regex(/^[a-z0-9_.-]{3,24}$/),
  email: z.string().trim().email().max(254).transform((value) => value.toLowerCase()),
  password: z.string().min(8).max(128),
  phoneNumber: z.string().trim().regex(/^\+[1-9]\d{7,14}$/),
  roleName: z.enum(["INVENTORY_MANAGER", "OUTLET_MANAGER", "PRODUCT_MANAGER", "ORDER_MANAGER", "DRIVER", "CONTENT_MANAGER"]),
  outletId: z.string().trim().min(1).nullable().optional(),
}).strict();

export async function POST(request: Request) {
  const access = await requireStaffPermissions(["staff.manage", "roles.manage"]);
  if (!access.authorized) {
    return NextResponse.json({ error: access.message }, { status: access.status });
  }
  if (access.roleName !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Only the Super Admin can create staff accounts." }, { status: 403 });
  }

  let body: unknown;
  try { body = await request.json(); }
  catch { return NextResponse.json({ error: "Invalid JSON request body." }, { status: 400 }); }

  const parsed = createStaffSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid staff details.", details: parsed.error.flatten() }, { status: 400 });
  }

  const { name, username, email, password, phoneNumber, roleName } = parsed.data;
  const outletId = parsed.data.outletId ?? null;
  if (roleName === "OUTLET_MANAGER" && !outletId) {
    return NextResponse.json({ error: "An outlet is required for an Outlet Manager." }, { status: 400 });
  }
  if (roleName !== "OUTLET_MANAGER" && outletId) {
    return NextResponse.json({ error: "Only an Outlet Manager can receive an outlet assignment." }, { status: 400 });
  }

  try {
    const [role, existingUser] = await Promise.all([
      prisma.role.findUnique({ where: { name: roleName }, select: { id: true, name: true } }),
      prisma.user.findFirst({
        where: { OR: [{ username }, { email }, { phoneNumber }] },
        select: { id: true },
      }),
    ]);
    if (!role) return NextResponse.json({ error: "Requested staff role does not exist." }, { status: 400 });
    if (existingUser) return NextResponse.json({ error: "Username, email or mobile number is already registered." }, { status: 409 });

    if (outletId) {
      const outlet = await prisma.outlet.findFirst({ where: { id: outletId, isActive: true }, select: { id: true } });
      if (!outlet) return NextResponse.json({ error: "Outlet does not exist or is inactive." }, { status: 400 });
    }

    const passwordHash = await hashPassword(password);
    const result = await prisma.$transaction(async (tx) => {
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
        select: { id: true, name: true, username: true, email: true, phoneNumber: true, kind: true },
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

      const staffProfile = await tx.staffProfile.create({
        data: { userId: user.id, roleId: role.id, outletId, isActive: true },
        select: { id: true, isActive: true, outletId: true },
      });

      const driverProfile = roleName === "DRIVER"
        ? await tx.driverProfile.create({
            data: { staffProfileId: staffProfile.id, availability: "OFFLINE" },
            select: { id: true, availability: true },
          })
        : null;

      await tx.auditLog.create({
        data: {
          actorId: access.userId,
          action: "STAFF_CREATED",
          entity: "StaffProfile",
          entityId: staffProfile.id,
          after: { userId: user.id, username, roleName: role.name, outletId, isActive: true, driverProfileId: driverProfile?.id ?? null },
        },
      });

      return { ...user, staffProfileId: staffProfile.id, role: role.name, outletId: staffProfile.outletId, isActive: staffProfile.isActive, driverProfile };
    });

    return NextResponse.json({ message: "Staff account created. They can sign in with their username, mobile number or email and password.", staff: result }, { status: 201 });
  } catch (error) {
    console.error("Staff creation failed:", error);
    return NextResponse.json({ error: "Unable to create staff account." }, { status: 500 });
  }
}
