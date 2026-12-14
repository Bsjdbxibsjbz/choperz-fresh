import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";

const schema = z.object({
  username: z.string().trim().toLowerCase().regex(/^[a-z0-9_.-]{3,24}$/),
  password: z.string().min(8).max(128),
  expectedKind: z.enum(["CUSTOMER", "STAFF"]),
});

export async function POST(request: Request) {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const parsed = schema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json({ error: "Enter a valid username and password." }, { status: 400 });
  }

  const { username, password, expectedKind } = parsed.data;

  try {
    const user = await prisma.user.findUnique({
      where: { username },
      select: { id: true, kind: true },
    });

    if (!user || user.kind !== expectedKind) {
      return NextResponse.json({ error: "Invalid username or password." }, { status: 401 });
    }

    if (expectedKind === "STAFF") {
      const staff = await prisma.staffProfile.findUnique({
        where: { userId: user.id },
        select: { isActive: true },
      });
      if (!staff?.isActive) {
        return NextResponse.json({ error: "This staff account is inactive. Contact the Super Admin." }, { status: 403 });
      }
    }

    return await auth.api.signInUsername({
      body: { username, password, rememberMe: true },
      headers: request.headers,
      asResponse: true,
    });
  } catch (error) {
    console.error("Username sign-in failed:", error);
    return NextResponse.json({ error: "Invalid username or password." }, { status: 401 });
  }
}
