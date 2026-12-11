import { BOOL_COLUMNS, SETTINGS, type Settings } from "../shared/schema";

/** D1 returns 0/1 for booleans; turn the known boolean columns back into true/false. */
export function fixRow<T>(row: Record<string, unknown>): T {
  const out: Record<string, unknown> = { ...row };
  for (const k of Object.keys(out)) if (BOOL_COLUMNS.has(k)) out[k] = Boolean(out[k]);
  delete out.ip_hash;
  return out as T;
}

export async function all<T>(db: D1Database, sql: string, ...params: unknown[]): Promise<T[]> {
  const { results } = await db.prepare(sql).bind(...params).all<Record<string, unknown>>();
  return results.map((r) => fixRow<T>(r));
}

export async function first<T>(db: D1Database, sql: string, ...params: unknown[]): Promise<T | null> {
  const row = await db.prepare(sql).bind(...params).first<Record<string, unknown>>();
  return row ? fixRow<T>(row) : null;
}

export async function getSettings(db: D1Database, onlyPublic = false): Promise<Settings> {
  const rows = await all<{ key: string; value: string }>(db, "SELECT key, value FROM settings");
  const allowed = new Set<string>(SETTINGS.filter((s) => !onlyPublic || s.public).map((s) => s.key));
  const out: Record<string, string> = {};
  for (const r of rows) if (allowed.has(r.key)) out[r.key] = r.value;
  return out as Settings;
}

export function slugify(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80) || "post";
}

export function excerpt(html: string, len = 220): string {
  const text = html.replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&#39;|&rsquo;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, " ").trim();
  return text.length > len ? text.slice(0, len).replace(/\s+\S*$/, "") + "…" : text;
}
