import type { DefaultSession } from "next-auth";

declare module "next-auth" {
  interface User {
    username?: string | null;
    role?: string;
    isVerifiedCreator?: boolean;
  }

  interface Session {
    user: {
      id: string;
      username?: string | null;
      role?: string;
      isVerifiedCreator?: boolean;
    } & DefaultSession["user"];
  }
}
