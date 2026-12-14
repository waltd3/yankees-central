import { Hono } from "hono";
import { z } from "zod";
import type { AppEnv } from "../env";
import { all, first, getSettings, slugify } from "../db";
import { RESOURCES, SETTINGS, type ResourceName, type GameWithSeat } from "../../shared/schema";
import { parseBulkGames } from "../../shared/bulk";
import { todayInNewYork } from "../../shared/dates";

export const adminRoutes = new Hono<AppEnv>();

function resource(name: string) {
  return (RESOURCES as Record<string, (typeof RESOURCES)[ResourceName]>)[name] ?? null;
}

function toDb(v: unknown): unknown {
  return typeof v === "boolean" ? (v ? 1 : 0) : v;
}

async function uniqueSlug(db: D1Database, base: string, exceptId?: number): Promise<string> {
  let slug = base;
  for (let i = 2; ; i++) {
    const hit = await first<{ id: number }>(db, "SELECT id FROM posts WHERE slug = ?", slug);
    if (!hit || hit.id === exceptId) return slug;
    slug = `${base}-${i}`;
  }
}

/** Fill in derived fields before saving. */
async function prepare(c: { env: AppEnv["Bindings"] }, name: string, data: Record<string, unknown>, id?: number) {
  if (name === "posts") {
    const base = (data.slug as string) || slugify(String(data.title ?? ""));
    data.slug = await uniqueSlug(c.env.DB, base, id);
  }
  return data;
}

adminRoutes.get("/me", (c) => c.json({ email: c.get("adminEmail") }));

adminRoutes.get("/summary", async (c) => {
  const today = todayInNewYork();
  const [games, unread, subscribers] = await Promise.all([
    all<{ status: string; n: number }>(c.env.DB, "SELECT status, COUNT(*) AS n FROM games WHERE date >= ? GROUP BY status", today),
    first<{ n: number }>(c.env.DB, "SELECT COUNT(*) AS n FROM messages WHERE read = 0"),
    first<{ n: number }>(c.env.DB, "SELECT COUNT(*) AS n FROM subscribers"),
  ]);
  const counts = Object.fromEntries(games.map((g) => [g.status, g.n]));
  const next = await all<GameWithSeat>(c.env.DB, "SELECT g.*, s.section, s.row, s.seat_numbers FROM games g JOIN seats s ON s.id = g.seat_id WHERE g.date >= ? AND g.status != 'hidden' ORDER BY g.date, g.time LIMIT 5", today);
  return c.json({ counts, unreadMessages: unread?.n ?? 0, subscribers: subscribers?.n ?? 0, nextGames: next });
});

// ---- Generic list / add / edit / delete for every resource ----

adminRoutes.get("/r/:res", async (c) => {
  const r = resource(c.req.param("res"));
  if (!r) return c.json({ error: "Unknown list" }, 404);
  return c.json(await all(c.env.DB, `SELECT * FROM ${r.table} ORDER BY ${r.order}`));
});

adminRoutes.post("/r/:res", async (c) => {
  const name = c.req.param("res");
  const r = resource(name);
  if (!r || "readOnly" in r) return c.json({ error: "Can't add to this list" }, 404);
  const parsed = r.schema.safeParse(await c.req.json().catch(() => ({})));
  if (!parsed.success) return c.json({ error: describe(parsed.error) }, 400);
  const data = await prepare(c, name, { ...parsed.data } as Record<string, unknown>);
  // New items go to the end of a hand-ordered list.
  if ("sort" in data && !data.sort) {
    const max = await first<{ n: number | null }>(c.env.DB, `SELECT MAX(sort) AS n FROM ${r.table}`);
    data.sort = (max?.n ?? -1) + 1;
  }
  const cols = Object.keys(data);
  const row = await c.env.DB.prepare(`INSERT INTO ${r.table} (${cols.join(", ")}) VALUES (${cols.map(() => "?").join(", ")}) RETURNING *`)
    .bind(...cols.map((k) => toDb(data[k])))
    .first();
  return c.json(row, 201);
});

adminRoutes.put("/r/:res/:id", async (c) => {
  const name = c.req.param("res");
  const r = resource(name);
  const id = Number(c.req.param("id"));
  if (!r || !Number.isInteger(id)) return c.json({ error: "Unknown item" }, 404);
  // Partial updates: only the fields sent are validated and saved.
  const schema = (r.schema as z.ZodObject<z.ZodRawShape>).partial();
  const body: Record<string, unknown> = await c.req.json<Record<string, unknown>>().catch(() => ({}));
  const parsed = schema.safeParse(body);
  if (!parsed.success) return c.json({ error: describe(parsed.error) }, 400);
  // .partial() keeps defaults; drop keys the caller didn't send.
  const data = Object.fromEntries(Object.entries(parsed.data).filter(([k]) => k in body)) as Record<string, unknown>;
  if (name === "posts" && ("slug" in data || "title" in data)) {
    const cur = await first<{ title: string; slug: string }>(c.env.DB, "SELECT title, slug FROM posts WHERE id = ?", id);
    data.slug = await uniqueSlug(c.env.DB, (data.slug as string) || cur?.slug || slugify(String(data.title ?? cur?.title ?? "")), id);
  }
  const cols = Object.keys(data);
  if (!cols.length) return c.json({ error: "Nothing to save" }, 400);
  const row = await c.env.DB.prepare(`UPDATE ${r.table} SET ${cols.map((k) => `${k} = ?`).join(", ")} WHERE id = ? RETURNING *`)
    .bind(...cols.map((k) => toDb(data[k])), id)
    .first();
  return row ? c.json(row) : c.json({ error: "Not found" }, 404);
});

adminRoutes.delete("/r/:res/:id", async (c) => {
  const r = resource(c.req.param("res"));
  const id = Number(c.req.param("id"));
  if (!r || !Number.isInteger(id)) return c.json({ error: "Unknown item" }, 404);
  if (r.table === "seats") {
    const used = await first<{ n: number }>(c.env.DB, "SELECT COUNT(*) AS n FROM games WHERE seat_id = ?", id);
    if (used?.n) return c.json({ error: `These seats are used by ${used.n} game(s). Move or delete those games first.` }, 409);
  }
  await c.env.DB.prepare(`DELETE FROM ${r.table} WHERE id = ?`).bind(id).run();
  return c.json({ ok: true });
});

/** Save a new order for a list (ids top to bottom). */
adminRoutes.post("/r/:res/reorder", async (c) => {
  const r = resource(c.req.param("res"));
  const ids = z.array(z.number().int()).safeParse(await c.req.json().catch(() => null));
  if (!r || !ids.success || !r.order.includes("sort")) return c.json({ error: "Can't reorder" }, 400);
  await c.env.DB.batch(ids.data.map((id, i) => c.env.DB.prepare(`UPDATE ${r.table} SET sort = ? WHERE id = ?`).bind(i, id)));
  return c.json({ ok: true });
});

// ---- Games: add many at once ----

const bulkSchema = z.object({
  text: z.string().max(50_000),
  seat_id: z.number().int().positive(),
  quantities: z.string().regex(/^\d+(,\d+)*$/).default("2"),
  year: z.number().int().min(2000).max(2100),
  dryRun: z.boolean().default(true),
});

adminRoutes.post("/games/bulk", async (c) => {
  const p = bulkSchema.safeParse(await c.req.json().catch(() => ({})));
  if (!p.success) return c.json({ error: describe(p.error) }, 400);
  const { games, errors } = parseBulkGames(p.data.text, p.data.year);
  const existing = new Set(
    (await all<{ date: string; seat_id: number }>(c.env.DB, "SELECT date, seat_id FROM games WHERE seat_id = ?", p.data.seat_id)).map((g) => g.date),
  );
  const rows = games.map((g) => ({ ...g, quantities: g.quantities ?? p.data.quantities, seat_id: p.data.seat_id, duplicate: existing.has(g.date) }));
  if (p.data.dryRun || errors.length) return c.json({ rows, errors, added: 0 });
  const toAdd = rows.filter((g) => !g.duplicate);
  if (toAdd.length) {
    await c.env.DB.batch(
      toAdd.map((g) =>
        c.env.DB.prepare("INSERT INTO games (date, time, opponent, seat_id, price_per_ticket, quantities, status) VALUES (?, ?, ?, ?, ?, ?, 'available')")
          .bind(g.date, g.time, g.opponent, g.seat_id, g.price_per_ticket, g.quantities),
      ),
    );
  }
  return c.json({ rows, errors, added: toAdd.length });
});

// ---- Settings ----

adminRoutes.get("/settings", async (c) => c.json(await getSettings(c.env.DB)));

adminRoutes.put("/settings", async (c) => {
  const keys = new Set<string>(SETTINGS.map((s) => s.key));
  const body = z.record(z.string(), z.string().max(100_000)).safeParse(await c.req.json().catch(() => null));
  if (!body.success) return c.json({ error: "Bad settings" }, 400);
  const entries = Object.entries(body.data).filter(([k]) => keys.has(k));
  if (entries.length) {
    await c.env.DB.batch(
      entries.map(([k, v]) => c.env.DB.prepare("INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value").bind(k, v.trim())),
    );
  }
  return c.json(await getSettings(c.env.DB));
});

// ---- Photo upload (to R2, served at /media/...) ----

const IMAGE_TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/gif": "gif" };

adminRoutes.post("/upload", async (c) => {
  const form = await c.req.formData().catch(() => null);
  const file = form?.get("file");
  if (!file || typeof file === "string") return c.json({ error: "Choose a photo" }, 400);
  const ext = IMAGE_TYPES[file.type];
  if (!ext) return c.json({ error: "Photos must be JPG, PNG, WebP or GIF" }, 400);
  if (file.size > 10 * 1024 * 1024) return c.json({ error: "Photo is too big (10 MB max)" }, 400);
  const key = `uploads/${new Date().toISOString().slice(0, 10)}/${crypto.randomUUID()}.${ext}`;
  await c.env.MEDIA.put(key, file.stream(), { httpMetadata: { contentType: file.type } });
  return c.json({ url: `/media/${key}` }, 201);
});

function describe(err: z.ZodError): string {
  const i = err.issues[0];
  return i ? `${i.path.join(".") || "Form"}: ${i.message}` : "Please check the form";
}
