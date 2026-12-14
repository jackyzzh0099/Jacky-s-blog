import { getCloudflareContext } from "@opennextjs/cloudflare";
import type { D1PreparedStatement } from "@cloudflare/workers-types";

export function cloudflareEnv() {
  return getCloudflareContext().env;
}

type SqlParams = unknown[] | Record<string, unknown>;

export function prepare(sql: string, params: SqlParams = []): D1PreparedStatement {
  const database = cloudflareEnv().DB;
  if (Array.isArray(params)) return database.prepare(sql).bind(...params);

  const values: unknown[] = [];
  const positionalSql = sql.replace(/@([a-z_][a-z0-9_]*)/gi, (_, name: string) => {
    values.push(params[name]);
    return "?";
  });
  return database.prepare(positionalSql).bind(...values);
}

export async function all<T>(sql: string, params?: SqlParams): Promise<T[]> {
  const { results } = await prepare(sql, params).all<T>();
  return results;
}

export async function one<T>(sql: string, params?: SqlParams): Promise<T | null> {
  return prepare(sql, params).first<T>();
}

export function run(sql: string, params?: SqlParams) {
  return prepare(sql, params).run();
}

export async function batch(statements: D1PreparedStatement[]): Promise<void> {
  if (statements.length) await cloudflareEnv().DB.batch(statements);
}
