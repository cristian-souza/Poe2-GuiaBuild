import { defineConfig } from "drizzle-kit";

// Carrega .env.local (padrão do Next.js) e .env antes de ler DATABASE_URL
for (const envFile of [".env.local", ".env"]) {
  try {
    process.loadEnvFile?.(envFile);
  } catch {
    // Arquivo opcional
  }
}

export default defineConfig({
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: {
    url: process.env.DATABASE_URL ?? "",
  },
});
