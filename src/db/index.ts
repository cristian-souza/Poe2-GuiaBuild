import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

const connectionString = process.env.DATABASE_URL;

const globalForDb = globalThis as unknown as {
  postgresClient: ReturnType<typeof postgres> | undefined;
};

export const isDatabaseConfigured = Boolean(
  connectionString &&
    !connectionString.includes("[SUA-SENHA]") &&
    !connectionString.includes("[SEU-PROJETO]")
);

export const db = isDatabaseConfigured
  ? (() => {
      const client =
        globalForDb.postgresClient ??
        postgres(connectionString!, {
          prepare: false, // Compatível com Supabase Transaction Pooler (PgBouncer) e Direct IPv6
          ssl:
            connectionString!.includes("supabase.co") ||
            connectionString!.includes("supabase.com")
              ? "require"
              : undefined,
          max: 10,
        });
      if (process.env.NODE_ENV !== "production") {
        globalForDb.postgresClient = client;
      }
      return drizzle(client, { schema });
    })()
  : null;
