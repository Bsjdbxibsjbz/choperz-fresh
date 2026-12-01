import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";

const schema = z.object({
  identifier: z.string().trim().min(3).max(254),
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
    return NextResponse.json({ error: "Enter a valid login and password." }, { status: 400 });
  }

  const { identifier, password, expectedKind } = parsed.data;
  const normalized = identifier.trim().toLowerCase();
  const digits = identifier.replace(/\D/g, "");
  const phoneCandidates = digits.length === 10
    ? [`+91${digits}`]
    : digits.length >= 11 && digits.length <= 15
      ? [`+${digits}`]
      : [];

  try {
    const user = await prisma.user.findFirst({
      where: {
        OR: [
          { email: normalized },
          { username: normalized },
          ...(phoneCandidates.length ? [{ phoneNumber: { in: phoneCandidates } }] : []),
        ],
      },
      select: { id: true, email: true, kind: true },
    });

    if (!user || user.kind !== expectedKind) {
      return NextResponse.json({ error: "Invalid login details." }, { status: 401 });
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

    const response = await auth.api.signInEmail({
      body: { email: user.email, password, rememberMe: true },
      headers: request.headers,
      asResponse: true,
    });

    return response;
  } catch (error) {
    console.error("Identifier sign-in failed:", error);
    return NextResponse.json({ error: "Invalid login details." }, { status: 401 });
  }
}
