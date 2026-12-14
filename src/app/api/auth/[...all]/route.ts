import { NextResponse } from "next/server";
import { toNextJsHandler } from "better-auth/next-js";
import { auth } from "@/lib/auth";

const handlers = toNextJsHandler(auth);

export const GET = handlers.GET;

export async function POST(request: Request) {
  const pathname = new URL(request.url).pathname;
  if (pathname.endsWith("/sign-in/email")) {
    return NextResponse.json(
      { message: "Sign in with your username and password." },
      { status: 404 }
    );
  }
  return handlers.POST(request);
}
