# Deploy VieHackathon to Vercel with Neon PostgreSQL

This guide configures the real cloud notebook. A successful local build alone does not provision a database or deploy a site.

## Which environment file to use

`.env.example` is a public template and is not loaded by Next.js. `.env.local` is the ignored local configuration with real values. They should use the same variable names, but the template must not contain secrets. Vercel has its own environment settings; the ignored local file is not uploaded through Git.

`GROQ_API_KEY` enables live coaching. `GROQ_MODEL` selects the model. `DATABASE_URL` connects the optional Neon notebook. `NEXT_PUBLIC_SITE_URL` is an optional public URL for previews and can remain empty on Vercel. The daily exam and streak remain browser-based even when the lesson notebook uses Neon.

## 1. Connect the repository

Import this GitHub repository into your Vercel project, or keep the existing project connected. Use the Next.js framework preset, the repository root as the root directory, `npm run build` as the build command, and the default output settings. Choose Node.js 22 or a later supported runtime.

The existing project does not need a new hostname. Deployment should serve the landing page at `/`, the guided studio at `/learn`, and free exploration at `/lab`.

## 2. Create and connect Neon

Open **Vercel → your project → Storage → Create/Connect Database**, select the **Neon Postgres** Marketplace integration, and choose a region near the Vercel function region. Alternatively, start from the [Neon Marketplace page](https://vercel.com/marketplace/neon). Review the provider’s plan before creating resources. This application uses its own anonymous guest session, so Neon Auth and Realtime are not required.

Connect the database to the project and the intended environment scopes. The integration should supply `DATABASE_URL`; `POSTGRES_URL` is also accepted by VieHackathon as a fallback. Use the actual integration-provided connection string. The driver is the Neon serverless driver; an arbitrary Supabase URL is not a drop-in substitute for its HTTP transport.

See [Vercel’s PostgreSQL integration documentation](https://vercel.com/docs/postgres) and [Neon’s serverless driver documentation](https://neon.com/docs/serverless/serverless-driver).

## 3. Add the AI environment settings

Set these in **Vercel → Project → Settings → Environment Variables**:

| Variable       | Required for     | Value                                       |
| -------------- | ---------------- | ------------------------------------------- |
| `DATABASE_URL` | Cloud notebook   | Neon integration-provided PostgreSQL string |
| `GROQ_API_KEY` | Live AI coaching | Your private Groq key                       |
| `GROQ_MODEL`   | Model selection  | `openai/gpt-oss-20b`                        |

Set scopes deliberately: production values apply to production deployments; preview deployments can use a separate Neon branch. Keep credentials server-only. Do not prefix them with `NEXT_PUBLIC_`.

The default model was verified with the Groq models API. A different model must be available to the account and compatible with the request’s structured output and reasoning parameters.

`BOND_LOCAL_TEST=1` is for local production-mode testing over HTTP. Leave it unset on Vercel so guest cookies use `Secure`. `NEXT_DIST_DIR` is only needed to isolate local test build output.

## 4. Run the schema migration

Add the actual Neon connection as `DATABASE_URL` in the ignored `.env.local` file. If the local file already exists, preserve its API key and add or update only the database variable. Copy the template only for a fresh setup. Then run:

```bash
npm ci
npm run db:migrate
```

The migration runs transactionally and is repeatable. It creates `bond_attempts`, its owner/date index, and `bond_rate_limits`. No real learner entries are seeded.

Alternatively, run the contents of [`database/001_initial.sql`](../database/001_initial.sql) in that database’s Neon SQL editor. The application never creates its own tables during a page request or build.

Do not paste the connection string into an issue, commit, or public screenshot. The migration script deliberately reports success/failure without printing credentials.

## 5. Redeploy and verify

Environment changes need a deployment that picks them up. After migration and redeployment:

1. Open `/`. Confirm the public landing page loads.
2. Open `/learn`. Confirm the top bar says **Cloud connected**.
3. Complete **A blue precipitate**, including a written explanation and transfer check.
4. Open `/learn/notebook`, reload, and expand the entry. Its prediction and explanation should remain.
5. In Neon, inspect the table metadata or count your test rows. Do not expose learner text in screenshots.
6. Open a separate private browser session. It should not see the first session’s cloud entries.
7. Use a sample explanation to request AI coaching. The panel should say **Tutor feedback · AI-generated**. **Lesson reference** means live AI did not complete.
8. Export the sample notebook. Verify the JSON contains the expected mission and answers.

The status chip is based on an actual database query. A configured variable with a missing table will produce offline/device behavior, not a false cloud success.

## Data behavior

- The guest cookie contains a random 256-bit token. It is HTTP-only, same-site, secure on production HTTPS, and expires after 180 days.
- PostgreSQL stores a SHA-256 token hash with each entry, never the raw cookie.
- Primary key `(session_hash, id)` makes save retries idempotent. A retry returns the original saved evidence and timestamp.
- The server validates the request and recomputes prediction correctness, transfer correctness, and confidence alignment. Client-supplied scores and dates are discarded.
- Browser storage preserves a device copy if the cloud cannot be reached. Pending entries are retried on reconnect or **Retry sync**. After a new guest session is created, the server’s entries determine which local records are confirmed synced.
- Clearing the cookie can strand the previous cloud session. There is no login recovery or cross-device account system in this prototype.

## Operations

AI coaching is limited to 20 requests per guest session per hour and 80 per network-address hash per hour. The legacy analyst has a per-session limit. With Neon connected, counters are atomic across serverless instances; without Neon, limits are best-effort process-local counters.

Prune expired hourly counters periodically, using a scheduled job or a manual operation in your own database:

```sql
DELETE FROM bond_rate_limits
WHERE window_id < floor(extract(epoch FROM now()) / 3600) - 48;
```

Notebook entries remain until the learner deletes them or the operator removes them. The app does not claim an automatic retention period. For a real school rollout, add institution-approved retention, account recovery, teacher consent workflows, and learner testing before collecting classroom data.

## Troubleshooting

| Symptom                             | Check                                                                               |
| ----------------------------------- | ----------------------------------------------------------------------------------- |
| Saved on this device                | No database URL is configured in this deployment scope                              |
| Offline · device copy               | Database connection, schema, Neon status, or network access failed                  |
| Lesson reference                    | Key/model availability, provider quota, timeout, response validation, or rate limit |
| `model_not_found`                   | Query the account’s available models; do not assume an older model is still offered |
| Local migration fails               | Confirm `.env.local`, credentials, permissions, and the intended database           |
| Preview works, production does not  | Compare Vercel environment scopes and redeploy                                      |
| Notebook differs in another browser | Guest sessions are isolated by design                                               |

No live Neon provisioning or Vercel deployment is implied by these instructions; verify those steps in the connected accounts.
