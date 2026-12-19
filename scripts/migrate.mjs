import { loadEnvConfig } from "@next/env";
import { neon } from "@neondatabase/serverless";
import { readFile } from "node:fs/promises";
loadEnvConfig(process.cwd());
const connection =
  process.env.DATABASE_URL ||
  process.env.VIEHACKATHON_DATABASE_URL ||
  process.env.POSTGRES_URL ||
  process.env.VIEHACKATHON_POSTGRES_URL;
if (!connection) {
  console.error(
    "Set DATABASE_URL in .env.local or your deployment environment first.",
  );
  process.exitCode = 1;
} else {
  try {
    const sql = neon(connection);
    const migration = await readFile(
      new URL("../database/001_initial.sql", import.meta.url),
      "utf8",
    );
    const statements = migration
      .replace(/^--.*$/gm, "")
      .split(";")
      .map((s) => s.trim())
      .filter(Boolean);
    await sql.transaction(statements.map((statement) => sql.query(statement)));
    await sql`SELECT count(*) FROM bond_attempts`;
    console.log(
      "VieHackathon database migration and connection check succeeded.",
    );
  } catch {
    console.error(
      "Database migration failed. Check your Neon connection and database permissions. Credentials are never printed.",
    );
    process.exitCode = 1;
  }
}
