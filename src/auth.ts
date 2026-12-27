import NextAuth, { CredentialsSignin } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Discord from "next-auth/providers/discord";
import Google from "next-auth/providers/google";
import { DrizzleAdapter } from "@auth/drizzle-adapter";
import { and, eq, isNull } from "drizzle-orm";
import { db } from "@/db";
import { accounts, sessions, users, verificationTokens } from "@/db/schema";
import { verifyPassword } from "@/lib/password";
import {
  isEmailVerificationEnabled,
  shouldMarkOAuthEmailVerified,
} from "@/lib/email-verification";

export class EmailNotVerifiedError extends CredentialsSignin {
  code = "email_not_verified";
}

const providers = [
  Credentials({
    id: "credentials",
    name: "E-mail e Senha",
    credentials: {
      email: { label: "E-mail", type: "email" },
      password: { label: "Senha", type: "password" },
    },
    async authorize(credentials) {
      if (!db) return null;

      const email =
        typeof credentials?.email === "string"
          ? credentials.email.trim().toLowerCase()
          : "";
      const password =
        typeof credentials?.password === "string" ? credentials.password : "";

      if (!email || !password) return null;

      const [user] = await db
        .select()
        .from(users)
        .where(eq(users.email, email))
        .limit(1);

      if (!user || !user.passwordHash) return null;

      const valid = await verifyPassword(password, user.passwordHash);
      if (!valid) return null;

      if (isEmailVerificationEnabled() && !user.emailVerified) {
        throw new EmailNotVerifiedError();
      }

      return {
        id: user.id,
        name: user.name,
        email: user.email,
        image: user.image,
        username: user.username,
        role: user.role,
        isVerifiedCreator: user.isVerifiedCreator,
        isEmailVerified: Boolean(user.emailVerified),
      };
    },
  }),
];

if (process.env.AUTH_DISCORD_ID && process.env.AUTH_DISCORD_SECRET) {
  providers.push(
    Discord({
      clientId: process.env.AUTH_DISCORD_ID,
      clientSecret: process.env.AUTH_DISCORD_SECRET,
    }) as never
  );
}

if (process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET) {
  providers.push(
    Google({
      clientId: process.env.AUTH_GOOGLE_ID,
      clientSecret: process.env.AUTH_GOOGLE_SECRET,
    }) as never
  );
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: db
    ? DrizzleAdapter(db, {
        usersTable: users,
        accountsTable: accounts,
        sessionsTable: sessions,
        verificationTokensTable: verificationTokens,
      })
    : undefined,
  providers,
  trustHost: true,
  // Credentials no Auth.js v5 exige estratégia JWT
  session: {
    strategy: "jwt",
  },
  events: {
    async signIn({ user, account, profile }) {
      if (
        db &&
        user?.id &&
        shouldMarkOAuthEmailVerified(
          account?.provider,
          profile as Record<string, unknown> | undefined
        )
      ) {
        await db
          .update(users)
          .set({ emailVerified: new Date() })
          .where(and(eq(users.id, user.id), isNull(users.emailVerified)))
          .catch(() => {});
      }
    },
  },
  callbacks: {
    async jwt({ token, user, account, profile, trigger, session }) {
      if (user) {
        token.sub = user.id;
        token.name = user.name;
        token.email = user.email;
        // Evita inflar o cookie JWT caso a imagem salva seja uma Data URL em base64
        token.picture =
          typeof user.image === "string" && !user.image.startsWith("data:")
            ? user.image
            : null;
        token.username = user.username ?? null;
        token.role = user.role ?? "user";
        token.isVerifiedCreator = Boolean(user.isVerifiedCreator);
        token.isEmailVerified = Boolean(
          user.isEmailVerified ??
            shouldMarkOAuthEmailVerified(
              account?.provider,
              profile as Record<string, unknown> | undefined
            )
        );
      }

      if (trigger === "update" && session?.user) {
        if (typeof session.user.name === "string") {
          token.name = session.user.name;
        }
        if (typeof session.user.username === "string") {
          token.username = session.user.username;
        }
      }

      return token;
    },
    session({ session, token }) {
      if (session.user) {
        session.user.id = (token.sub as string) ?? session.user.id;
        session.user.name = (token.name as string | null) ?? session.user.name;
        session.user.email = (token.email as string) ?? session.user.email;
        session.user.image =
          (token.picture as string | null) ?? session.user.image;
        session.user.username = (token.username as string | null) ?? null;
        session.user.role = (token.role as string) ?? "user";
        session.user.isVerifiedCreator = Boolean(token.isVerifiedCreator);
        session.user.isEmailVerified = Boolean(token.isEmailVerified);
      }
      return session;
    },
  },
  secret:
    process.env.AUTH_SECRET ||
    (process.env.NODE_ENV !== "production"
      ? "dev-only-secret-change-in-production"
      : undefined),
  pages: {
    signIn: "/entrar",
  },
});
