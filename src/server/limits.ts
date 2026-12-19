import { database } from "./database";

const buckets = new Map<string, { count: number; reset: number }>();
/** Postgres makes the production limit atomic across serverless instances. */
export async function allowRequest(key: string, limit = 20, seconds = 3600) {
  const window = Math.floor(Date.now() / (seconds * 1000));
  const sql = database();
  if (sql) {
    const rows =
      await sql`INSERT INTO bond_rate_limits (bucket, window_id, hits)
      VALUES (${key}, ${window}, 1)
      ON CONFLICT (bucket, window_id) DO UPDATE SET hits = bond_rate_limits.hits + 1
      WHERE bond_rate_limits.hits < ${limit} RETURNING hits`;
    return rows.length > 0;
  }
  if (buckets.size > 2000) {
    for (const [id, bucket] of buckets)
      if (bucket.reset <= Date.now()) buckets.delete(id);
  }
  const bucket = buckets.get(key);
  if (!bucket || bucket.reset <= Date.now()) {
    buckets.set(key, { count: 1, reset: (window + 1) * seconds * 1000 });
    return true;
  }
  if (bucket.count >= limit) return false;
  bucket.count++;
  return true;
}
