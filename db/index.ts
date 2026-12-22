import "server-only";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { sql } from "drizzle-orm";
import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import { after } from "next/server";
import postgres from "postgres";
import { cache } from "react";
import * as schema from "./schema";

export type Db = PostgresJsDatabase<typeof schema>;
export type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];

/**
 * On Cloudflare, connect through Hyperdrive, which encrypts and pools the
 * connection to Supabase. Its query cache must stay off: results depend on who
 * is signed in. Elsewhere (local dev, tests, scripts) use DATABASE_URL.
 */
function databaseUrl(): { url: string; onCloudflare: boolean } {
  let hyperdrive: { connectionString: string } | undefined;
  try {
    hyperdrive = (getCloudflareContext().env as { HYPERDRIVE?: typeof hyperdrive }).HYPERDRIVE;
  } catch {
    // Not running on Cloudflare.
  }
  const url = hyperdrive?.connectionString ?? process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  return { url, onCloudflare: hyperdrive !== undefined };
}

/**
 * Hyperdrive needs prepared statements: without them it keeps the connection
 * reserved after each query and the shared pool runs dry. Drizzle turns them off
 * for every unnamed query, so turn them back on here, inside transactions too.
 */
function prepareEverything(client: postgres.Sql) {
  const patch = (target: { unsafe: postgres.Sql["unsafe"] }) => {
    const unsafe = target.unsafe;
    target.unsafe = ((query, args, options) =>
      unsafe(query, args, { ...options, prepare: true })) as postgres.Sql["unsafe"];
  };
  patch(client);
  const begin = client.begin as (fn: (tx: postgres.TransactionSql) => unknown) => Promise<unknown>;
  client.begin = ((fn: (tx: postgres.TransactionSql) => unknown) =>
    begin((tx) => {
      patch(tx);
      return fn(tx);
    })) as postgres.Sql["begin"];
}

/**
 * One database client per request. Cloudflare Workers cannot reuse sockets
 * across requests, so we never hold a module-level connection.
 */
export const getDb = cache((): Db => {
  const { url, onCloudflare } = databaseUrl();
  // Short idle timeout so per-request clients release their connection quickly
  // (Workers can't share sockets between requests; Node would otherwise leak them).
  // `prepare: false` because DATABASE_URL may point at a transaction pooler.
  const client = postgres(url, { prepare: onCloudflare, max: 1, idle_timeout: 2, connect_timeout: 10 });
  if (onCloudflare) prepareEverything(client);
  // Workers stop timers once the response is sent, so the idle timeout never fires there
  // and the connection stays taken. Close it explicitly.
  if (onCloudflare) after(() => client.end({ timeout: 5 }));
  return drizzle(client, { schema });
});

/**
 * Run queries as a signed-in user so Postgres row-level security applies.
 * Sets the same JWT claims and role that Supabase's PostgREST would set, so
 * `auth.uid()` in policies resolves to `userId`.
 */
export async function withUser<T>(
  userId: string,
  fn: (tx: Tx) => Promise<T>,
): Promise<T> {
  const db = getDb();
  const claims = JSON.stringify({ sub: userId, role: "authenticated" });
  return db.transaction(async (tx) => {
    await tx.execute(
      sql`select set_config('request.jwt.claims', ${claims}, true)`,
    );
    await tx.execute(sql`set local role authenticated`);
    return fn(tx);
  });
}
