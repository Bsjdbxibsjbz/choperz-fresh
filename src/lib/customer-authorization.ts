import "server-only";

import { headers } from "next/headers";

import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function requireCustomer() {
  // A valid Better Auth session is required for every customer API.
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    return {
      authorized: false,
      status: 401,
      message: "Please sign in to continue.",
    } as const;
  }

  // Confirm that the signed-in account is a customer with a contact number.
  // Phone verification is intentionally not required: authentication is now
  // password-based, and the phone number is retained as contact information.
  const user = await prisma.user.findUnique({
    where: {
      id: session.user.id,
    },
    select: {
      id: true,
      kind: true,
      phoneNumber: true,
    },
  });

  if (!user || user.kind !== "CUSTOMER" || !user.phoneNumber) {
    return {
      authorized: false,
      status: 403,
      message: "A customer account with a contact number is required.",
    } as const;
  }

  return {
    authorized: true,
    userId: user.id,
    phoneNumber: user.phoneNumber,
  } as const;
}
