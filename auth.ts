import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import { PrismaAdapter } from "@auth/prisma-adapter";
import { prisma } from "@/lib/db";
import { verifyPassword } from "@/lib/auth/password";
import { loginSchema } from "@/lib/validation/auth";
import type { Role } from "@prisma/client";
import { randomUUID } from "node:crypto";
import { guestEmail } from "@/lib/auth/guest";
import { getServerLocale } from "@/lib/i18n/get-locale";

const googleConfigured = Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: PrismaAdapter(prisma),
  session: { strategy: "jwt" },
  // Self-hosted (VPS/Docker) target per Master Prompt §17, not Vercel, so the
  // trusted-host origin must come from the incoming request's Host header
  // rather than a single fixed AUTH_URL. Nginx must forward Host correctly.
  trustHost: true,
  pages: {
    signIn: "/login",
  },
  providers: [
    // Akun tamu otomatis (tanpa login) — dipanggil dari app/api/tamu/route.ts.
    Credentials({
      id: "guest",
      name: "Guest",
      credentials: {},
      authorize: async () => {
        const id = randomUUID();
        // Same rows the old sign-up created: dashboard notifications and
        // onboarding read profile/preference and stay empty without them.
        const locale = await getServerLocale();
        const user = await prisma.user.create({
          data: {
            email: guestEmail(id),
            name: "Tamu",
            role: "STUDENT",
            profile: { create: {} },
            preference: { create: { interfaceLanguage: locale === "en" ? "EN" : "ID" } },
          },
        });
        return { id: user.id, name: user.name, email: user.email, role: user.role };
      },
    }),
    Credentials({
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      authorize: async (credentials) => {
        const parsed = loginSchema.safeParse(credentials);
        if (!parsed.success) return null;

        const user = await prisma.user.findUnique({ where: { email: parsed.data.email } });
        if (!user?.passwordHash) return null;

        const valid = await verifyPassword(parsed.data.password, user.passwordHash);
        if (!valid) return null;

        return { id: user.id, name: user.name, email: user.email, role: user.role };
      },
    }),
    ...(googleConfigured
      ? [
          Google({
            clientId: process.env.GOOGLE_CLIENT_ID,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET,
          }),
        ]
      : []),
  ],
  callbacks: {
    jwt: async ({ token, user }) => {
      if (user) {
        token.id = user.id as string;
        token.role = (user as { role?: Role }).role ?? "STUDENT";
        token.mintedAtMs = Date.now();
        return token;
      }

      // Revocation check (Fase 17 — closes the D-036/D-042 sign-out race
      // instead of just narrowing it). `proxy.ts` invokes this jwt callback
      // on every navigation, re-signing the cookie with a fresh `iat`
      // (jose's `encode()` always calls `.setIssuedAt()`). A cookie's `iat`
      // therefore reflects when THIS specific cookie value was minted, which
      // never changes afterward — so comparing it against a DB timestamp set
      // at sign-out time reliably identifies any cookie minted before that
      // sign-out, including ones already in flight (e.g. sidebar prefetches)
      // when it happened. Returning `null` makes Auth.js clear the cookie
      // instead of refreshing it, so a resurrecting response is no longer
      // possible even if it lands after the sign-out response.
      //
      // `iat` only has whole-second precision while `sessionInvalidatedAt` has
      // milliseconds, so a sign-in in the same second as a sign-out would be
      // revoked immediately. `mintedAtMs` records when this cookie value was
      // minted with ms precision (set on sign-in and on every re-sign below);
      // `iat` is only the fallback for cookies minted before it existed.
      if (typeof token.id === "string" && typeof token.iat === "number") {
        const dbUser = await prisma.user.findUnique({
          where: { id: token.id },
          select: { sessionInvalidatedAt: true },
        });
        const mintedAt =
          typeof token.mintedAtMs === "number" ? token.mintedAtMs : token.iat * 1000;
        if (
          !dbUser ||
          (dbUser.sessionInvalidatedAt && mintedAt < dbUser.sessionInvalidatedAt.getTime())
        ) {
          return null;
        }
      }
      token.mintedAtMs = Date.now();
      return token;
    },
    session: async ({ session, token }) => {
      if (session.user) {
        session.user.id = token.id as string;
        session.user.role = (token.role as Role) ?? "STUDENT";
      }
      return session;
    },
  },
});
