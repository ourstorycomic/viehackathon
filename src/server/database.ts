import { neon } from "@neondatabase/serverless";
import type { Attempt } from "@/lib/learning";

export function database() {
  const url =
    process.env.DATABASE_URL ||
    process.env.VIEHACKATHON_DATABASE_URL ||
    process.env.POSTGRES_URL ||
    process.env.VIEHACKATHON_POSTGRES_URL;
  return url
    ? neon(url, { fetchOptions: { signal: AbortSignal.timeout(10000) } })
    : null;
}

export async function listAttempts(owner: string): Promise<Attempt[] | null> {
  const sql = database();
  if (!sql) return null;
  const rows =
    await sql`SELECT payload FROM bond_attempts WHERE session_hash = ${owner} ORDER BY created_at DESC LIMIT 500`;
  return rows.map((row) => row.payload as Attempt);
}

export async function saveAttempt(
  owner: string,
  attempt: Attempt,
): Promise<Attempt | null> {
  const sql = database();
  if (!sql) return null;
  // A retry returns the original result, preserving its original timestamp.
  const rows =
    await sql`INSERT INTO bond_attempts (id, session_hash, mission_id, payload, created_at)
    VALUES (${attempt.id}, ${owner}, ${attempt.missionId}, ${JSON.stringify(attempt)}::jsonb, ${attempt.createdAt})
    ON CONFLICT (session_hash, id) DO UPDATE SET id = EXCLUDED.id RETURNING payload`;
  return rows[0].payload as Attempt;
}

export async function deleteAttempts(owner: string) {
  const sql = database();
  if (sql) await sql`DELETE FROM bond_attempts WHERE session_hash = ${owner}`;
}
