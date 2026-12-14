import "server-only";

import { betterAuth } from "better-auth";
import { username } from "better-auth/plugins";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { prisma } from "./prisma";

const defaultDevelopmentOrigins = [
  "http://localhost:3000",
  "http://127.0.0.1:3000",
];

function isPrivateDevelopmentIPv4(hostname: string) {
  const octets = hostname.split(".").map(Number);
  if (
    octets.length !== 4 ||
    octets.some((part) => !Number.isInteger(part) || part < 0 || part > 255)
  ) {
    return false;
  }

  const [first, second] = octets;

  return (
    first === 10 ||
    (first === 192 && second === 168) ||
    (first === 172 && second >= 16 && second <= 31)
  );
}

const productionOrigins = (process.env.BETTER_AUTH_TRUSTED_ORIGINS ?? process.env.BETTER_AUTH_URL ?? "")
  .split(",")
  .map((origin) => origin.trim().replace(/\/$/, ""))
  .filter(Boolean);

export const auth = betterAuth({
  baseURL: process.env.BETTER_AUTH_URL,
  trustedOrigins:
    process.env.NODE_ENV === "development"
      ? async (request) => {
          if (!request) return defaultDevelopmentOrigins;

          const origin = request.headers.get("origin");
          if (!origin) return defaultDevelopmentOrigins;

          try {
            const parsedOrigin = new URL(origin);
            const isLocalhost =
              parsedOrigin.hostname === "localhost" ||
              parsedOrigin.hostname === "127.0.0.1";
            const isPrivateLan =
              isPrivateDevelopmentIPv4(parsedOrigin.hostname);

            if (
              parsedOrigin.protocol === "http:" &&
              parsedOrigin.port === "3000" &&
              (isLocalhost || isPrivateLan)
            ) {
              return [...defaultDevelopmentOrigins, parsedOrigin.origin];
            }
          } catch {
            // Invalid Origin headers are not added to the allowlist.
          }

          return defaultDevelopmentOrigins;
        }
      : productionOrigins,

  database: prismaAdapter(prisma, {
    provider: "postgresql",
  }),

  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    maxPasswordLength: 128,
  },

  user: {
    additionalFields: {
      kind: {
        type: ["CUSTOMER", "STAFF"],
        required: false,
        defaultValue: "CUSTOMER",
        input: false,
      },
      phoneNumber: {
        type: "string",
        required: false,
        input: true,
      },
      phoneNumberVerified: {
        type: "boolean",
        required: false,
        defaultValue: false,
        input: false,
      },
    },
  },

  plugins: [
    username({
      minUsernameLength: 3,
      maxUsernameLength: 24,
      usernameValidator: (value) =>
        /^[a-zA-Z0-9_.-]{3,24}$/.test(value),
      immutableUsername: true,
    }),
  ],
});
