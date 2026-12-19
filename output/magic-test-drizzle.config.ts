import { defineConfig } from "drizzle-kit";
export default defineConfig({
  schema: "./db/schema.ts",
  out: "./output/magic-test-migrations",
  dialect: "postgresql",
});
